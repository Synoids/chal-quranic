-- Create Registrations Table for Public Applications
CREATE TABLE public.registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    contact_name TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL,
    learner_name TEXT NOT NULL,
    relationship public.learner_relationship NOT NULL,
    program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    learning_mode public.learning_mode NOT NULL,
    current_ability TEXT,
    day_preference TEXT,
    time_preference TEXT,
    address TEXT, -- Null if ONLINE, required by app logic if OFFLINE
    optional_notes TEXT,
    status public.enrollment_status DEFAULT 'PENDING'::public.enrollment_status NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

-- Registration RLS:
-- 1. Anonymous/Public users can INSERT registrations
-- 2. Anonymous/Public users CANNOT SELECT, UPDATE, or DELETE registrations
-- 3. (Future) Admin will be able to SELECT, UPDATE, DELETE

CREATE POLICY "Anyone can submit a registration" 
ON public.registrations 
FOR INSERT 
WITH CHECK (true);

-- We don't create a SELECT policy for public. 
-- Thus, unauthenticated users cannot read the registrations table.
