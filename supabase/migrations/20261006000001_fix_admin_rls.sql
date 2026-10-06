-- 1. Create a Security Definer function to reliably check Admin status
-- SECURITY DEFINER allows the function to bypass RLS when checking the profiles table.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = auth.uid() AND role = 'ADMIN'
  );
$$;

-- 2. Drop the old problematic FOR ALL policies
DROP POLICY IF EXISTS "Admins can manage all learners" ON public.learners;
DROP POLICY IF EXISTS "Admins can manage all enrollments" ON public.enrollments;

-- 3. Create robust explicit Admin policies for learners using the new function
CREATE POLICY "Admins can select learners" ON public.learners FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert learners" ON public.learners FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update learners" ON public.learners FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete learners" ON public.learners FOR DELETE USING (public.is_admin());

-- 4. Create robust explicit Admin policies for enrollments using the new function
CREATE POLICY "Admins can select enrollments" ON public.enrollments FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert enrollments" ON public.enrollments FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update enrollments" ON public.enrollments FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete enrollments" ON public.enrollments FOR DELETE USING (public.is_admin());
