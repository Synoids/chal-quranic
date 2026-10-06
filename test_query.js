require('dotenv').config({path: '.env.local'});
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
async function run() {
  const { data, error } = await supabase
    .from('teacher_assignments')
    .select(`
      enrollment_id,
      status,
      enrollments (
        id,
        learning_mode,
        address,
        learners ( full_name ),
        programs ( name )
      )
    `)
    .limit(1);
  console.log('Error:', error);
  console.log('Data:', JSON.stringify(data, null, 2));
}
run();
