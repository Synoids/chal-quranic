-- Create Enums
CREATE TYPE public.learner_relationship AS ENUM ('SELF', 'CHILD', 'OTHER');
CREATE TYPE public.learning_mode AS ENUM ('ONLINE', 'OFFLINE');
CREATE TYPE public.enrollment_status AS ENUM ('PENDING', 'ACTIVE', 'REJECTED', 'CANCELLED');

-- Create Programs Table
CREATE TABLE public.programs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Learners Table
CREATE TABLE public.learners (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    relationship public.learner_relationship NOT NULL,
    full_name TEXT NOT NULL,
    dob DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Enrollments Table
CREATE TABLE public.enrollments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    learner_id UUID NOT NULL REFERENCES public.learners(id) ON DELETE CASCADE,
    program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    learning_mode public.learning_mode NOT NULL,
    current_ability TEXT,
    day_preference TEXT,
    time_preference TEXT,
    optional_notes TEXT,
    address TEXT, -- For Offline mode
    status public.enrollment_status DEFAULT 'PENDING'::public.enrollment_status NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

-- Programs RLS: Anyone can read, only Admin can write (simplified for MVP: we just allow read for everyone)
CREATE POLICY "Anyone can view programs" 
ON public.programs 
FOR SELECT 
USING (true);

-- Learners RLS
CREATE POLICY "Users can view own learners" 
ON public.learners 
FOR SELECT 
USING (auth.uid() = profile_id);

CREATE POLICY "Users can create own learners" 
ON public.learners 
FOR INSERT 
WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "Users can update own learners" 
ON public.learners 
FOR UPDATE 
USING (auth.uid() = profile_id)
WITH CHECK (auth.uid() = profile_id);

-- Enrollments RLS
CREATE POLICY "Users can view own enrollments" 
ON public.enrollments 
FOR SELECT 
USING (
  learner_id IN (
    SELECT id FROM public.learners WHERE profile_id = auth.uid()
  )
);

CREATE POLICY "Users can create own enrollments" 
ON public.enrollments 
FOR INSERT 
WITH CHECK (
  learner_id IN (
    SELECT id FROM public.learners WHERE profile_id = auth.uid()
  )
);

-- Insert Seed Data for Programs
INSERT INTO public.programs (name, description) VALUES
('Program Tahsin (Perbaikan Bacaan)', 'Fokus memperbaiki makhraj dan tajwid untuk membaca Al-Qur''an dengan tartil.'),
('Program Tahfidz (Hafalan)', 'Program menghafal Al-Qur''an dengan metode yang menyenangkan dan sistematis.'),
('Program Iqra Dasar', 'Pengenalan huruf hijaiyah dan cara membaca dasar untuk anak-anak dan pemula.');
