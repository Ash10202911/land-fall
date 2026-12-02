"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/env";
import {
  fieldErrors,
  passwordSignInSchema,
  signInSchema,
  signUpSchema,
  type FormState,
} from "@/lib/validation/auth";

const isRateLimited = (error: { status?: number; code?: string }) =>
  error.status === 429 || error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit";

/**
 * Starts a new company's account: company name, email and password. Country, website and type come next, on the
 * setup page, once the email is confirmed. The company name rides along so that page can fill it in.
 */
export async function createAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse({
    companyName: formData.get("companyName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appUrl()}/auth/callback?next=/onboarding`,
      data: { company_name: parsed.data.companyName },
    },
  });
  if (error) {
    // Status and code only: never the email address or the password.
    console.error("[auth] sign-up failed", { status: error.status, code: error.code });
    if (error.code === "user_already_exists") {
      return { message: "That email already has an account. Sign in instead, or reset your password." };
    }
    if (error.code === "weak_password") return { errors: { password: "Choose a stronger password" } };
    if (isRateLimited(error)) return { message: "Too many emails have been sent just now. Please wait a few minutes and try again." };
    return { message: "We could not create your account. Please try again in a minute." };
  }
  // With email confirmation off there is a session already; with it on, they confirm first.
  if (data.session) redirect("/onboarding");
  return { ok: true, message: "Check your email and confirm your address. Then you can finish setting up your company." };
}

/** Email and password sign-in. The message never says which of the two was wrong. */
export async function signInWithPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = passwordSignInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { message: "Please confirm your email first. Check your inbox for the link we sent." };
    }
    if (isRateLimited(error)) return { message: "Too many attempts. Please wait a few minutes and try again." };
    return { message: "That email and password do not match." };
  }
  redirect("/jobs");
}

/** Emails a link to choose a new password. The answer is the same whether or not the address has an account. */
export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl()}/auth/callback?next=/reset-password`,
  });
  if (error) {
    console.error("[auth] password reset failed", { status: error.status, code: error.code });
    if (isRateLimited(error)) return { message: "Too many emails have been sent just now. Please wait a few minutes and try again." };
  }
  return { ok: true, message: "If that email has an account, we have sent a link to choose a new password." };
}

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
    if (isRateLimited(error)) {
      return { message: "Too many sign-in emails have been sent just now. Please wait a few minutes and try again." };
    }
    return { message: "We could not send the link. Please try again in a minute." };
  }
  return { ok: true, message: "Check your email for a sign-in link." };
}
