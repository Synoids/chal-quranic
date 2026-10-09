"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function createStudentAccountAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const full_name = formData.get("full_name") as string;
  const phone = formData.get("phone") as string;
  const learner_id = formData.get("learner_id") as string;

  try {
    // 1. Create user in auth.users
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, phone }
    });

    if (authError) throw authError;

    // 2. Profile is auto-created via trigger with role='USER'. Let's update phone just in case.
    const userId = authData.user.id;
    
    await supabaseAdmin
      .from("profiles")
      .update({ phone, full_name })
      .eq("id", userId);

    // 3. Link the learner to this profile
    const { error: learnerError } = await supabaseAdmin
      .from("learners")
      .update({ profile_id: userId })
      .eq("id", learner_id);

    if (learnerError) throw learnerError;

    revalidatePath(`/admin/students/${learner_id}`);
    return { success: true };
  } catch (error: unknown) {
    console.error(error);
    return { success: false, error: (error as Error).message };
  }
}

export async function getParentAccountAction(profileId: string) {
  try {
    const { data: user, error } = await supabaseAdmin.auth.admin.getUserById(profileId);
    if (error) throw error;
    return { success: true, email: user.user.email, phone: user.user.user_metadata?.phone };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
}

export async function resetParentPasswordAction(profileId: string, newPassword: string) {
  try {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(profileId, {
      password: newPassword
    });
    if (error) throw error;
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
}