-- Fix RLS Recursion Error by using a SECURITY DEFINER function

-- 1. Create a SECURITY DEFINER function to check teacher assignment without triggering RLS loops
CREATE OR REPLACE FUNCTION public.is_teacher_assigned(p_enrollment_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.teacher_assignments 
    WHERE enrollment_id = p_enrollment_id 
    AND teacher_id = auth.uid() 
    AND status = 'ACTIVE'
  );
END;
$$;

-- 2. Drop the old recursive policies
DROP POLICY IF EXISTS "Teachers can view assigned enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Teachers can view assigned learners" ON public.learners;
DROP POLICY IF EXISTS "Teachers can view schedules of their enrollments" ON public.schedules;
DROP POLICY IF EXISTS "Teachers can insert own teaching sessions" ON public.teaching_sessions;

-- 3. Recreate them using the function
CREATE POLICY "Teachers can view assigned enrollments" 
ON public.enrollments FOR SELECT 
USING (public.is_teacher_assigned(id));

CREATE POLICY "Teachers can view assigned learners" 
ON public.learners FOR SELECT 
USING (
  id IN (
    SELECT learner_id FROM public.enrollments 
    WHERE public.is_teacher_assigned(public.enrollments.id)
  )
);

CREATE POLICY "Teachers can view schedules of their enrollments" 
ON public.schedules FOR SELECT 
USING (public.is_teacher_assigned(enrollment_id));

CREATE POLICY "Teachers can insert own teaching sessions" 
ON public.teaching_sessions FOR INSERT 
WITH CHECK (
  auth.uid() = teacher_id AND
  public.is_teacher_assigned(enrollment_id)
);
