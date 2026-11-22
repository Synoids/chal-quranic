-- =============================================================================
-- Migration: Group Visits & Individual Academic History Architecture (Phase 1)
-- =============================================================================
-- Purpose:
-- 1. Support grouping multiple learners/enrollments into a shared visit group
--    (class_groups) while preserving individual learner, enrollment, attendance,
--    material, and progress records.
-- 2. Differentiate between:
--    - registrations.submission_group_id (public form submission reference only)
--    - enrollments.class_group_id        (learners who study together as a group)
--    - schedules.schedule_group_id       (shared routine schedule slot)
--    - teaching_sessions.visit_group_id  (a single actual teaching visit occurrence)
-- 3. Provide atomic, security-hardened RPC functions for saving group/individual
--    visit journals and synchronizing visit payment & payroll status.
-- 4. Maintain 100% backward compatibility with existing production data.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Create class_groups Table
-- -----------------------------------------------------------------------------
-- Address Rule:
-- - class_groups.address & address_gmaps_link serve as the primary shared visit
--   location when learning together in a group.
-- - enrollments.address & address_gmaps_link remain intact for individual
--   records or fallback if a student leaves the group.
-- - Effective visit address resolution: COALESCE(class_groups.address, enrollments.address)
CREATE TABLE IF NOT EXISTS public.class_groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    learning_mode public.learning_mode DEFAULT 'OFFLINE'::public.learning_mode NOT NULL,
    address TEXT,
    address_gmaps_link TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.class_groups ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 2. Add Nullable Columns to Existing Tables (Safe for Production Data)
-- -----------------------------------------------------------------------------

-- 2a. enrollments.class_group_id
ALTER TABLE public.enrollments
ADD COLUMN IF NOT EXISTS class_group_id UUID REFERENCES public.class_groups(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_enrollments_class_group_id
ON public.enrollments(class_group_id)
WHERE class_group_id IS NOT NULL;

-- 2b. schedules.schedule_group_id
-- Links routine schedules across multiple enrollments that share the exact same
-- day, time, location, and assigned teacher.
ALTER TABLE public.schedules
ADD COLUMN IF NOT EXISTS schedule_group_id UUID;

CREATE INDEX IF NOT EXISTS idx_schedules_schedule_group_id
ON public.schedules(schedule_group_id)
WHERE schedule_group_id IS NOT NULL;

-- 2c. teaching_sessions.visit_group_id, payroll_status, and receipt_url
-- - visit_group_id: identifies a single actual teaching visit across 1 or more students.
-- - payroll_status: allows Admin to explicitly manage payroll eligibility
--   ('COUNTED', 'NEEDS_REVIEW', 'EXCLUDED') especially when all students in a
--   visit are absent/excused/sick, without making automatic business assumptions.
-- - receipt_url: ensures payment proof URL is safely stored in teaching_sessions.
ALTER TABLE public.teaching_sessions
ADD COLUMN IF NOT EXISTS visit_group_id UUID,
ADD COLUMN IF NOT EXISTS payroll_status TEXT DEFAULT 'COUNTED' NOT NULL
    CONSTRAINT teaching_sessions_payroll_status_check
    CHECK (payroll_status IN ('COUNTED', 'NEEDS_REVIEW', 'EXCLUDED')),
ADD COLUMN IF NOT EXISTS receipt_url TEXT;

CREATE INDEX IF NOT EXISTS idx_teaching_sessions_visit_group_id
ON public.teaching_sessions(visit_group_id)
WHERE visit_group_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 3. Helper Functions for Non-Recursive RLS on class_groups
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_teacher_assigned_to_class_group(p_class_group_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_class_group_id IS NULL OR auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.teacher_assignments ta ON ta.enrollment_id = e.id
    WHERE e.class_group_id = p_class_group_id
      AND ta.teacher_id = auth.uid()
      AND ta.status = 'ACTIVE'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class_group(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_teacher_assigned_to_class_group(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_user_in_class_group(p_class_group_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_class_group_id IS NULL OR auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.learners l ON l.id = e.learner_id
    WHERE e.class_group_id = p_class_group_id
      AND l.profile_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_user_in_class_group(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_user_in_class_group(UUID) TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. RLS Policies for class_groups
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Admins can select class_groups" ON public.class_groups;
CREATE POLICY "Admins can select class_groups"
ON public.class_groups FOR SELECT
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert class_groups" ON public.class_groups;
CREATE POLICY "Admins can insert class_groups"
ON public.class_groups FOR INSERT
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update class_groups" ON public.class_groups;
CREATE POLICY "Admins can update class_groups"
ON public.class_groups FOR UPDATE
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete class_groups" ON public.class_groups;
CREATE POLICY "Admins can delete class_groups"
ON public.class_groups FOR DELETE
USING (public.is_admin());

DROP POLICY IF EXISTS "Teachers can view assigned class_groups" ON public.class_groups;
CREATE POLICY "Teachers can view assigned class_groups"
ON public.class_groups FOR SELECT
USING (public.is_teacher_assigned_to_class_group(id));

DROP POLICY IF EXISTS "Users can view own class_groups" ON public.class_groups;
CREATE POLICY "Users can view own class_groups"
ON public.class_groups FOR SELECT
USING (public.is_user_in_class_group(id));

-- -----------------------------------------------------------------------------
-- 5. Security-Hardened Atomic RPC: save_visit_journal
-- -----------------------------------------------------------------------------
-- Saves or updates a teaching visit (for 1 or multiple students) atomically.
-- Parameters:
--   p_session_date     : Date of the visit
--   p_duration_minutes : Total visit duration in minutes (counted once per visit)
--   p_records          : JSONB array of per-student records:
--                        [
--                          {
--                            "enrollment_id": "uuid",
--                            "attendance": "PRESENT" | "ABSENT" | "EXCUSED" | "SICK",
--                            "topic": "text",
--                            "student_progress": "text",
--                            "teacher_notes": "text"
--                          }
--                        ]
--   p_visit_group_id   : Optional UUID (NULL for new visit, existing UUID when editing)
--   p_schedule_id      : Optional UUID of the schedule slot
--   p_teacher_id       : Optional UUID (only used if called by ADMIN on behalf of a teacher)
CREATE OR REPLACE FUNCTION public.save_visit_journal(
    p_session_date DATE,
    p_duration_minutes INTEGER,
    p_records JSONB,
    p_visit_group_id UUID DEFAULT NULL,
    p_schedule_id UUID DEFAULT NULL,
    p_teacher_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_caller_id UUID := auth.uid();
    v_is_admin BOOLEAN := public.is_admin();
    v_caller_role public.app_role;
    v_effective_teacher_id UUID;
    v_target_visit_group_id UUID;
    v_existing_payment_status TEXT := 'UNPAID';
    v_existing_payment_method TEXT := NULL;
    v_existing_payment_date TIMESTAMP WITH TIME ZONE := NULL;
    v_existing_receipt_url TEXT := NULL;
    v_existing_payroll_status TEXT := NULL;
    v_computed_payroll_status TEXT;
    v_present_count INTEGER := 0;
    v_expected_class_group_id UUID := NULL;
    v_first_iteration BOOLEAN := TRUE;
    v_rec JSONB;
    v_enrollment_id UUID;
    v_enroll_status public.enrollment_status;
    v_enroll_class_group_id UUID;
    v_attendance public.attendance_status;
    v_topic TEXT;
    v_student_progress TEXT;
    v_teacher_notes TEXT;
    v_seen_enrollments UUID[] := ARRAY[]::UUID[];
BEGIN
    -- 1. Authentication Check
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Authentication required.';
    END IF;

    SELECT role INTO v_caller_role
    FROM public.profiles
    WHERE id = v_caller_id;

    IF NOT v_is_admin AND v_caller_role IS DISTINCT FROM 'TEACHER'::public.app_role THEN
        RAISE EXCEPTION 'Forbidden: Only teachers or admins can save visit journals.';
    END IF;

    -- 2. Basic Input Validation
    IF p_session_date IS NULL THEN
        RAISE EXCEPTION 'Validation error: session_date is required.';
    END IF;

    IF p_duration_minutes IS NULL OR p_duration_minutes <= 0 OR p_duration_minutes > 720 THEN
        RAISE EXCEPTION 'Validation error: duration_minutes must be between 1 and 720.';
    END IF;

    IF p_records IS NULL OR jsonb_typeof(p_records) != 'array' OR jsonb_array_length(p_records) = 0 THEN
        RAISE EXCEPTION 'Validation error: p_records must be a non-empty JSON array.';
    END IF;

    -- 3. Resolve Effective Teacher ID
    IF v_is_admin THEN
        v_effective_teacher_id := COALESCE(p_teacher_id, v_caller_id);
    ELSE
        -- A teacher can never spoof another teacher's ID
        IF p_teacher_id IS NOT NULL AND p_teacher_id != v_caller_id THEN
            RAISE EXCEPTION 'Forbidden: Teachers can only record sessions for themselves.';
        END IF;
        v_effective_teacher_id := v_caller_id;
    END IF;

    -- 4. Validate Each Student Record & Authorization
    FOR v_rec IN SELECT * FROM jsonb_array_elements(p_records)
    LOOP
        v_enrollment_id := (v_rec->>'enrollment_id')::UUID;
        IF v_enrollment_id IS NULL THEN
            RAISE EXCEPTION 'Validation error: enrollment_id is required for every student record.';
        END IF;

        -- Prevent duplicate enrollment_id in the same payload
        IF v_enrollment_id = ANY(v_seen_enrollments) THEN
            RAISE EXCEPTION 'Validation error: Duplicate enrollment_id (%) in payload.', v_enrollment_id;
        END IF;
        v_seen_enrollments := array_append(v_seen_enrollments, v_enrollment_id);

        -- Check enrollment existence & status
        SELECT status, class_group_id
        INTO v_enroll_status, v_enroll_class_group_id
        FROM public.enrollments
        WHERE id = v_enrollment_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Validation error: Enrollment % does not exist.', v_enrollment_id;
        END IF;

        IF v_enroll_status != 'ACTIVE'::public.enrollment_status AND NOT v_is_admin THEN
            RAISE EXCEPTION 'Validation error: Enrollment % is not ACTIVE.', v_enrollment_id;
        END IF;

        -- If multiple students are submitted in one visit, they must belong to the same class_group_id
        IF v_first_iteration THEN
            v_expected_class_group_id := v_enroll_class_group_id;
            v_first_iteration := FALSE;
        ELSE
            IF v_expected_class_group_id IS NULL OR v_enroll_class_group_id IS DISTINCT FROM v_expected_class_group_id THEN
                RAISE EXCEPTION 'Validation error: Multi-student visit requires all enrollments to share the same class_group_id.';
            END IF;
        END IF;

        -- Verify teacher assignment for this enrollment
        IF NOT v_is_admin THEN
            IF NOT EXISTS (
                SELECT 1
                FROM public.teacher_assignments ta
                WHERE ta.enrollment_id = v_enrollment_id
                  AND ta.teacher_id = v_effective_teacher_id
                  AND ta.status = 'ACTIVE'
            ) THEN
                RAISE EXCEPTION 'Forbidden: Teacher is not actively assigned to enrollment %.', v_enrollment_id;
            END IF;
        ELSE
            -- If Admin did not explicitly pass p_teacher_id, infer from active assignment if available
            IF p_teacher_id IS NULL AND v_effective_teacher_id = v_caller_id THEN
                SELECT ta.teacher_id INTO v_effective_teacher_id
                FROM public.teacher_assignments ta
                WHERE ta.enrollment_id = v_enrollment_id
                  AND ta.status = 'ACTIVE'
                LIMIT 1;
                v_effective_teacher_id := COALESCE(v_effective_teacher_id, v_caller_id);
            END IF;
        END IF;

        -- Validate attendance enum value
        v_attendance := COALESCE((v_rec->>'attendance')::public.attendance_status, 'PRESENT'::public.attendance_status);
        IF v_attendance = 'PRESENT'::public.attendance_status THEN
            v_present_count := v_present_count + 1;
        END IF;
    END LOOP;

    -- 5. Handle Existing Visit (Update Mode) vs New Visit (Insert Mode)
    IF p_visit_group_id IS NOT NULL THEN
        v_target_visit_group_id := p_visit_group_id;

        -- Verify ownership if editing an existing visit_group_id (or legacy single session id)
        IF NOT v_is_admin THEN
            IF EXISTS (
                SELECT 1
                FROM public.teaching_sessions ts
                WHERE (ts.visit_group_id = p_visit_group_id OR ts.id = p_visit_group_id)
                  AND ts.teacher_id != v_effective_teacher_id
            ) THEN
                RAISE EXCEPTION 'Forbidden: Cannot modify a visit journal belonging to another teacher.';
            END IF;
        END IF;

        -- Preserve existing payment & payroll metadata if already set
        SELECT
            ts.payment_status,
            ts.payment_method,
            ts.payment_date,
            ts.receipt_url,
            ts.payroll_status
        INTO
            v_existing_payment_status,
            v_existing_payment_method,
            v_existing_payment_date,
            v_existing_receipt_url,
            v_existing_payroll_status
        FROM public.teaching_sessions ts
        WHERE ts.visit_group_id = p_visit_group_id OR ts.id = p_visit_group_id
        LIMIT 1;

        v_existing_payment_status := COALESCE(v_existing_payment_status, 'UNPAID');
    ELSE
        v_target_visit_group_id := gen_random_uuid();
    END IF;

    -- 6. Determine Payroll Status Rule:
    -- - If at least 1 student is PRESENT -> 'COUNTED' (unless Admin already explicitly set 'EXCLUDED').
    -- - If ALL students in the visit are not present (ABSENT/SICK/EXCUSED) -> flag as 'NEEDS_REVIEW'
    --   (unless Admin already reviewed and set it), so the system does not assume a business rule on its own.
    IF v_present_count > 0 THEN
        IF v_existing_payroll_status = 'EXCLUDED' AND v_is_admin THEN
            v_computed_payroll_status := 'EXCLUDED';
        ELSE
            v_computed_payroll_status := 'COUNTED';
        END IF;
    ELSE
        v_computed_payroll_status := COALESCE(v_existing_payroll_status, 'NEEDS_REVIEW');
    END IF;

    -- 7. Upsert Individual Session Rows Atomically under v_target_visit_group_id
    FOR v_rec IN SELECT * FROM jsonb_array_elements(p_records)
    LOOP
        v_enrollment_id := (v_rec->>'enrollment_id')::UUID;
        v_attendance := COALESCE((v_rec->>'attendance')::public.attendance_status, 'PRESENT'::public.attendance_status);
        v_topic := NULLIF(BTRIM(v_rec->>'topic'), '');
        v_student_progress := NULLIF(BTRIM(v_rec->>'student_progress'), '');
        v_teacher_notes := NULLIF(BTRIM(v_rec->>'teacher_notes'), '');

        IF p_visit_group_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.teaching_sessions ts
            WHERE (ts.visit_group_id = p_visit_group_id OR ts.id = p_visit_group_id)
              AND ts.enrollment_id = v_enrollment_id
        ) THEN
            UPDATE public.teaching_sessions
            SET
                visit_group_id = v_target_visit_group_id,
                session_date = p_session_date,
                duration_minutes = p_duration_minutes,
                attendance = v_attendance,
                topic = v_topic,
                student_progress = v_student_progress,
                teacher_notes = v_teacher_notes,
                payment_status = v_existing_payment_status,
                payment_method = v_existing_payment_method,
                payment_date = v_existing_payment_date,
                receipt_url = v_existing_receipt_url,
                payroll_status = v_computed_payroll_status,
                updated_at = timezone('utc'::text, now())
            WHERE (visit_group_id = p_visit_group_id OR id = p_visit_group_id)
              AND enrollment_id = v_enrollment_id;
        ELSE
            INSERT INTO public.teaching_sessions (
                enrollment_id,
                schedule_id,
                teacher_id,
                visit_group_id,
                session_date,
                duration_minutes,
                attendance,
                topic,
                student_progress,
                teacher_notes,
                payment_status,
                payment_method,
                payment_date,
                receipt_url,
                payroll_status
            ) VALUES (
                v_enrollment_id,
                p_schedule_id,
                v_effective_teacher_id,
                v_target_visit_group_id,
                p_session_date,
                p_duration_minutes,
                v_attendance,
                v_topic,
                v_student_progress,
                v_teacher_notes,
                v_existing_payment_status,
                v_existing_payment_method,
                v_existing_payment_date,
                v_existing_receipt_url,
                v_computed_payroll_status
            );
        END IF;
    END LOOP;

    RETURN v_target_visit_group_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_visit_journal(DATE, INTEGER, JSONB, UUID, UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_visit_journal(DATE, INTEGER, JSONB, UUID, UUID, UUID) TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. Security-Hardened Atomic RPC: update_visit_status_admin
-- -----------------------------------------------------------------------------
-- Ensures payment status and/or payroll status are updated consistently across
-- all teaching_sessions rows belonging to the same visit (visit_group_id),
-- or a single legacy row if visit_group_id is NULL.
CREATE OR REPLACE FUNCTION public.update_visit_status_admin(
    p_target_id UUID,
    p_payment_status TEXT DEFAULT NULL,
    p_payment_method TEXT DEFAULT NULL,
    p_receipt_url TEXT DEFAULT NULL,
    p_payroll_status TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Forbidden: Only admins can update visit payment or payroll status.';
    END IF;

    IF p_payment_status IS NOT NULL AND p_payment_status NOT IN ('UNPAID', 'PAID') THEN
        RAISE EXCEPTION 'Validation error: Invalid payment_status (%).', p_payment_status;
    END IF;

    IF p_payroll_status IS NOT NULL AND p_payroll_status NOT IN ('COUNTED', 'NEEDS_REVIEW', 'EXCLUDED') THEN
        RAISE EXCEPTION 'Validation error: Invalid payroll_status (%).', p_payroll_status;
    END IF;

    UPDATE public.teaching_sessions
    SET
        payment_status = COALESCE(p_payment_status, payment_status),
        payment_method = CASE
            WHEN p_payment_status = 'PAID' THEN COALESCE(p_payment_method, payment_method)
            WHEN p_payment_status = 'UNPAID' THEN NULL
            ELSE payment_method
        END,
        payment_date = CASE
            WHEN p_payment_status = 'PAID' THEN COALESCE(payment_date, timezone('utc'::text, now()))
            WHEN p_payment_status = 'UNPAID' THEN NULL
            ELSE payment_date
        END,
        receipt_url = CASE
            WHEN p_payment_status = 'PAID' THEN COALESCE(NULLIF(BTRIM(p_receipt_url), ''), receipt_url)
            WHEN p_payment_status = 'UNPAID' THEN NULL
            ELSE receipt_url
        END,
        payroll_status = COALESCE(p_payroll_status, payroll_status),
        updated_at = timezone('utc'::text, now())
    WHERE visit_group_id = p_target_id
       OR id = p_target_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_visit_status_admin(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_visit_status_admin(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;

COMMIT;
