-- Allow anyone to view teacher profiles so parents can see their assigned teacher's name
CREATE POLICY "Anyone can view teacher profiles" 
ON public.profiles 
FOR SELECT 
USING (role = 'TEACHER');
