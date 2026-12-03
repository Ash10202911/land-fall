"use server";

import { redirect } from "next/navigation";
import { notifyNewCompany } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, onboardingSchema, type FormState } from "@/lib/validation/auth";

export async function completeOnboarding(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = onboardingSchema.safeParse({
    companyName: formData.get("companyName"),
    country: formData.get("country"),
    role: formData.get("role"),
    website: formData.get("website"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("onboard", {
    p_company_name: parsed.data.companyName,
    p_country: parsed.data.country,
    p_role: parsed.data.role,
    p_website: parsed.data.website,
  });
  if (error) {
    if (error.code === "23505") redirect("/jobs"); // already onboarded
    return { message: "We could not create your company. Please try again." };
  }
  // Tell the CargoTribe team, so the new company is checked and verified quickly. Never fails the sign-up.
  const { data: claims } = await supabase.auth.getClaims();
  await notifyNewCompany({
    company: {
      name: parsed.data.companyName,
      country: parsed.data.country,
      role: parsed.data.role,
      website: parsed.data.website,
    },
    ownerEmail: typeof claims?.claims?.email === "string" ? claims.claims.email : null,
  });
  redirect("/jobs");
}
