import Link from "next/link";
import { redirect } from "next/navigation";
import { getMe } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Choose a new password" };

/** Where a reset link lands: the link has already signed the person in, so they only need to choose a password. */
export default async function ResetPasswordPage() {
  const t = await getT();
  const me = await getMe();
  if (!me) redirect("/sign-in");

  return (
    <main id="main" className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="text-2xl font-semibold tracking-tight text-primary">CargoTribe</p>
      <h1 className="mt-6 text-xl font-semibold">{t("Choose a new password")}</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">{t("Use it to sign in next time, with your email.")}</p>
      <div className="rounded-2xl border border-border bg-card p-5">
        <PasswordForm />
      </div>
      <Link href="/jobs" className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
        {t("Continue to CargoTribe")}
      </Link>
    </main>
  );
}
