-- Allow Admins to DELETE registrations
CREATE POLICY "Admins can delete registrations" 
ON public.registrations 
FOR DELETE 
USING (public.is_admin());
