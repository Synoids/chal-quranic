"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function createTeacherAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const full_name = formData.get("full_name") as string;
  const phone = formData.get("phone") as string;

  try {
    // 1. Create user in auth.users
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, phone }
    });

    if (authError) throw authError;

    // 2. The trigger creates the profile with role 'USER'
    // Now we update the profile to role 'TEACHER' and set phone
    const userId = authData.user.id;
    
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({ role: "TEACHER", phone, full_name })
      .eq("id", userId);

    if (profileError) throw profileError;

    revalidatePath("/admin/teachers");
    return { success: true };
  } catch (error: any) {
    console.error(error);
    return { success: false, error: error.message };
  }
}
