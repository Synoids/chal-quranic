-- Migration: Add Google Maps Link

-- 1. Add to registrations
ALTER TABLE public.registrations
ADD COLUMN address_gmaps_link TEXT;

-- 2. Add to enrollments
ALTER TABLE public.enrollments
ADD COLUMN address_gmaps_link TEXT;
