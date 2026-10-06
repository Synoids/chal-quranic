-- Migration for Module 3.1: Operational Conversion

-- 1. Make learners.profile_id nullable so we can create learners before accounts exist
ALTER TABLE public.learners 
ALTER COLUMN profile_id DROP NOT NULL;

-- 2. Add registration_id to enrollments for traceability and idempotency
ALTER TABLE public.enrollments 
ADD COLUMN registration_id UUID UNIQUE REFERENCES public.registrations(id);

-- 3. Remove registration preferences from enrollments
ALTER TABLE public.enrollments 
DROP COLUMN day_preference,
DROP COLUMN time_preference;

-- 4. Add Admin RLS Policies for learners and enrollments

-- Admin can manage all learners
CREATE POLICY "Admins can manage all learners" 
ON public.learners 
FOR ALL 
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

-- Admin can manage all enrollments
CREATE POLICY "Admins can manage all enrollments" 
ON public.enrollments 
FOR ALL 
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
