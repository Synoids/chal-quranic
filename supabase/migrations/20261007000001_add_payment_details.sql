-- Add payment details to teaching sessions
ALTER TABLE public.teaching_sessions 
ADD COLUMN payment_method TEXT,
ADD COLUMN payment_date TIMESTAMP WITH TIME ZONE;
