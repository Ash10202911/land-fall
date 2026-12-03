import Link from "next/link";
import { LogOut } from "lucide-react";
import { Badge, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/auth";
import { ProfileForm } from "./profile-form";
import { PasswordForm } from "@/app/reset-password/password-form";
import { signOut } from "./actions";
import { getT } from "@/lib/i18n/server";
import { BRAND } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const t = await getT();
  const me = await requireMember();
  const { company } = me;
  const supabase = await createClient();
  const { data: site } = await supabase.from("company_sites").select("website").eq("company_id", company.id).maybeSingle();
  const website = site?.website as string | undefined;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold">{t("Profile")}</h1>

      <Card className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold">{company.name}</h2>
          {company.trust_level === "verified" ? (
            <Badge tone="verified">{t("Verified")}</Badge>
          ) : (
            <Badge tone="warning">{t("Unverified")}</Badge>
          )}
          {company.status === "suspended" ? <Badge tone="danger">{t("Suspended")}</Badge> : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {company.country} · {company.role === "agent" ? t("Freight agent") : t("Freight forwarder")}
        </p>
        {website ? <p className="text-sm text-muted-foreground">{website}</p> : null}
        {company.trust_level !== "verified" ? (
          <p className="text-sm">
            {t("We check every new company by hand, using the website you gave us, usually within one business day. We'll email you when you're verified. Questions? Email")}{" "}
            <a href={`mailto:${BRAND.supportEmail}`} className="font-medium text-accent underline">
              {BRAND.supportEmail}
            </a>
            .
          </p>
        ) : null}
        <p className="text-sm text-muted-foreground">{t("Signed in as {email}", { email: me.email })}</p>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">{t("Your contact details")}</h2>
        <ProfileForm fullName={me.full_name} phone={me.phone ?? ""} />
      </Card>

      <Card>
        <h2 className="font-semibold">{t("Password")}</h2>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">
          {t("Set a password to sign in with your email, without waiting for a link.")}
        </p>
        <PasswordForm label={t("New password")} />
      </Card>

      {me.is_admin ? (
        <Link href="/admin" className="block text-sm font-medium text-accent underline">
          {t("Open admin")}
        </Link>
      ) : null}

      <form action={signOut}>
        <Button type="submit" variant="outline">
          <LogOut className="h-4 w-4" aria-hidden />
          {t("Sign out")}
        </Button>
      </form>
    </div>
  );
}
