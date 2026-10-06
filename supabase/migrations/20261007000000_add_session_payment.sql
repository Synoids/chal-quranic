-- Add payment tracking to teaching sessions
ALTER TABLE public.teaching_sessions 
ADD COLUMN payment_status TEXT DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PAID'));
