-- Allow Parents (Users) to view teacher_assignments for their enrollments
CREATE POLICY "Users can view own enrollment assignments" 
ON public.teacher_assignments 
FOR SELECT 
USING (
  enrollment_id IN (
    SELECT id FROM public.enrollments WHERE learner_id IN (
      SELECT id FROM public.learners WHERE profile_id = auth.uid()
    )
  )
);

-- Allow Parents (Users) to view schedules for their enrollments
CREATE POLICY "Users can view own enrollment schedules" 
ON public.schedules 
FOR SELECT 
USING (
  enrollment_id IN (
    SELECT id FROM public.enrollments WHERE learner_id IN (
      SELECT id FROM public.learners WHERE profile_id = auth.uid()
    )
  )
);

-- Allow Parents (Users) to view teaching_sessions for their enrollments
CREATE POLICY "Users can view own enrollment teaching sessions" 
ON public.teaching_sessions 
FOR SELECT 
USING (
  enrollment_id IN (
    SELECT id FROM public.enrollments WHERE learner_id IN (
      SELECT id FROM public.learners WHERE profile_id = auth.uid()
    )
  )
);
