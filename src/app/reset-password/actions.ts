"use server";

import { createClient } from "@/lib/supabase/server";
import { fieldErrors, newPasswordSchema, type FormState } from "@/lib/validation/auth";

/** Sets a new password for the person who is signed in (after a reset link, or from their Profile). */
export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { message: "Your sign-in has expired. Request a new reset link and try again." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[auth] password update failed", { status: error.status, code: error.code });
    if (error.code === "same_password") return { errors: { password: "Choose a password you have not used before" } };
    if (error.code === "weak_password") return { errors: { password: "Choose a stronger password" } };
    return { message: "We could not save your password. Please try again." };
  }
  return { ok: true, message: "Password saved." };
}
