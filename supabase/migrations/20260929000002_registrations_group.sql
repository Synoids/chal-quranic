-- Add submission_group_id and birth_date to registrations table
ALTER TABLE public.registrations
ADD COLUMN submission_group_id UUID NOT NULL DEFAULT gen_random_uuid(),
ADD COLUMN birth_date DATE;
