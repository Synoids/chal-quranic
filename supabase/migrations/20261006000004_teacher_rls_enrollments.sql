-- Migration for Module 3.2: Allow Teachers to view assigned enrollments and learners

-- 1. Teachers can view enrollments they are assigned to
CREATE POLICY "Teachers can view assigned enrollments" 
ON public.enrollments FOR SELECT 
USING (
  id IN (
    SELECT enrollment_id FROM public.teacher_assignments 
    WHERE teacher_id = auth.uid() AND status = 'ACTIVE'
  )
);

-- 2. Teachers can view learners associated with their assigned enrollments
CREATE POLICY "Teachers can view assigned learners" 
ON public.learners FOR SELECT 
USING (
  id IN (
    SELECT learner_id FROM public.enrollments 
    WHERE id IN (
      SELECT enrollment_id FROM public.teacher_assignments 
      WHERE teacher_id = auth.uid() AND status = 'ACTIVE'
    )
  )
);
