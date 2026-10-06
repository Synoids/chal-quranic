-- Migration: Add duration to teaching sessions

ALTER TABLE public.teaching_sessions 
ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 60;
