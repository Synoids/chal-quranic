-- Admin RLS Policies for registrations table

-- 1. Admins can SELECT all registrations
CREATE POLICY "Admins can view all registrations" 
ON public.registrations 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
  )
);

-- 2. Admins can UPDATE all registrations
CREATE POLICY "Admins can update all registrations" 
ON public.registrations 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
  )
);
