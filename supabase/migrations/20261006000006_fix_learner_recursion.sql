-- Fix infinite recursion for learners

-- 1. Create a SECURITY DEFINER function to check if teacher is assigned to a learner without triggering RLS on enrollments
CREATE OR REPLACE FUNCTION public.is_teacher_assigned_to_learner(p_learner_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.teacher_assignments ta
    JOIN public.enrollments e ON ta.enrollment_id = e.id
    WHERE e.learner_id = p_learner_id 
    AND ta.teacher_id = auth.uid() 
    AND ta.status = 'ACTIVE'
  );
END;
$$;

-- 2. Drop the recursive learners policy
DROP POLICY IF EXISTS "Teachers can view assigned learners" ON public.learners;

-- 3. Recreate it using the new function
CREATE POLICY "Teachers can view assigned learners" 
ON public.learners FOR SELECT 
USING (public.is_teacher_assigned_to_learner(id));
