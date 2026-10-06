-- Migration for Module 3.2: Operational Learning (Teacher Assignment & Scheduling)

-- 1. Create ENUMs
CREATE TYPE public.assignment_status AS ENUM ('ACTIVE', 'COMPLETED', 'TRANSFERRED');
CREATE TYPE public.day_of_week AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');
CREATE TYPE public.attendance_status AS ENUM ('PRESENT', 'ABSENT', 'EXCUSED', 'SICK');

-- 2. Create teacher_assignments
CREATE TABLE public.teacher_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status public.assignment_status DEFAULT 'ACTIVE'::public.assignment_status NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create schedules (Jadwal Rutin)
CREATE TABLE public.schedules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
    day_of_week public.day_of_week NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create teaching_sessions (Sesi Aktual & Kehadiran/Progress)
CREATE TABLE public.teaching_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
    schedule_id UUID REFERENCES public.schedules(id) ON DELETE SET NULL, -- Nullable untuk kelas pengganti/tambahan
    teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    session_date DATE NOT NULL,
    attendance public.attendance_status NOT NULL,
    topic TEXT,
    teacher_notes TEXT,
    student_progress TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Enable RLS
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teaching_sessions ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies for ADMIN (Super safe via is_admin() function)
CREATE POLICY "Admins can select teacher_assignments" ON public.teacher_assignments FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert teacher_assignments" ON public.teacher_assignments FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update teacher_assignments" ON public.teacher_assignments FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete teacher_assignments" ON public.teacher_assignments FOR DELETE USING (public.is_admin());

CREATE POLICY "Admins can select schedules" ON public.schedules FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert schedules" ON public.schedules FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update schedules" ON public.schedules FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete schedules" ON public.schedules FOR DELETE USING (public.is_admin());

CREATE POLICY "Admins can select teaching_sessions" ON public.teaching_sessions FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert teaching_sessions" ON public.teaching_sessions FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update teaching_sessions" ON public.teaching_sessions FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete teaching_sessions" ON public.teaching_sessions FOR DELETE USING (public.is_admin());

-- 7. RLS Policies for TEACHERS

-- Teachers can only view their own assignments
CREATE POLICY "Teachers can view own assignments" 
ON public.teacher_assignments FOR SELECT 
USING (auth.uid() = teacher_id);

-- Teachers can view schedules for enrollments they are actively teaching
CREATE POLICY "Teachers can view schedules of their enrollments" 
ON public.schedules FOR SELECT 
USING (
  enrollment_id IN (
    SELECT enrollment_id FROM public.teacher_assignments WHERE teacher_id = auth.uid() AND status = 'ACTIVE'
  )
);

-- Teachers can view and manage their own teaching sessions
CREATE POLICY "Teachers can select own teaching sessions" 
ON public.teaching_sessions FOR SELECT 
USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers can insert own teaching sessions" 
ON public.teaching_sessions FOR INSERT 
WITH CHECK (
  auth.uid() = teacher_id AND
  enrollment_id IN (
    SELECT enrollment_id FROM public.teacher_assignments WHERE teacher_id = auth.uid() AND status = 'ACTIVE'
  )
);

CREATE POLICY "Teachers can update own teaching sessions" 
ON public.teaching_sessions FOR UPDATE 
USING (auth.uid() = teacher_id) 
WITH CHECK (auth.uid() = teacher_id);
