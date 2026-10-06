-- Migration for Module 3.2: Allow Admins to view all profiles
-- This is necessary so the Admin can query the list of Teachers from the profiles table.

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_admin());
