"use server";

import { createClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/env";
import { fieldErrors, signInSchema, type FormState } from "@/lib/validation/auth";

export async function requestMagicLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const origin = appUrl();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: `${origin}/auth/callback`, shouldCreateUser: true },
  });
  if (error) {
    // Only the status and code are logged (never the email address), so a failure can be diagnosed from the logs.
    console.error("[auth] sign-in link failed", { status: error.status, code: error.code });
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return { message: "Too many sign-in emails have been sent just now. Please wait a few minutes and try again." };
    }
    return { message: "We could not send the link. Please try again in a minute." };
  }
  return { ok: true, message: "Check your email for a sign-in link." };
}
