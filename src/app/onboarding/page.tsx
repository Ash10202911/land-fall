import { redirect } from "next/navigation";
import { getMe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./onboarding-form";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Set up your company" };

export default async function OnboardingPage() {
  const t = await getT();
  const me = await getMe();
  if (!me) redirect("/sign-in");
  if (me.company) redirect("/jobs");

  // The company name given at sign-up is only a starting point: the form still validates whatever is sent.
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const fromSignUp = data.user?.user_metadata?.company_name;
  const defaultCompanyName = typeof fromSignUp === "string" ? fromSignUp.trim().slice(0, 120) : "";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="text-2xl font-semibold tracking-tight text-primary">CargoTribe</p>
      <h1 className="mt-6 text-xl font-semibold">{t("Tell us about your company")}</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        {t("A few quick details. An admin can verify your company later so you can award jobs.")}
      </p>
      <div className="rounded-2xl border border-border bg-card p-5">
        <OnboardingForm defaultCompanyName={defaultCompanyName} />
      </div>
    </main>
  );
}
