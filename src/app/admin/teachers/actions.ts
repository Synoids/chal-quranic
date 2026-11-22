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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error(error);
    return { success: false, error: error.message };
  }
}

export async function updateTeacherAction(formData: FormData) {
  const id = formData.get("id") as string;
  const full_name = (formData.get("full_name") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim() || null;

  if (!id || !full_name) {
    return { success: false, error: "Nama lengkap wajib diisi." };
  }

  try {
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({
        full_name,
        phone,
        updated_at: new Date().toISOString()
      })
      .eq("id", id);

    if (profileError) throw profileError;

    // Also update auth user metadata
    await supabaseAdmin.auth.admin.updateUserById(id, {
      user_metadata: { full_name, phone }
    });

    revalidatePath("/admin/teachers");
    return { success: true };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error(error);
    return { success: false, error: error.message };
  }
}

export async function deleteTeacherAction(targetId: string, transferToId?: string) {
  if (!targetId) {
    return { success: false, error: "ID akun tidak valid." };
  }

  try {
    // If transferToId is provided, transfer all teacher_assignments and teaching_sessions to the target account first
    if (transferToId && transferToId !== targetId) {
      await supabaseAdmin
        .from("teacher_assignments")
        .update({ teacher_id: transferToId })
        .eq("teacher_id", targetId);

      await supabaseAdmin
        .from("teaching_sessions")
        .update({ teacher_id: transferToId })
        .eq("teacher_id", targetId);
    }

    // Delete auth user (cascades to profiles)
    const { error: delAuthErr } = await supabaseAdmin.auth.admin.deleteUser(targetId);
    if (delAuthErr) {
      // Fallback: delete from profiles directly if auth user doesn't exist
      const { error: delProfErr } = await supabaseAdmin.from("profiles").delete().eq("id", targetId);
      if (delProfErr) throw delProfErr;
    }

    revalidatePath("/admin/teachers");
    return { success: true };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error(error);
    return { success: false, error: error.message };
  }
}
