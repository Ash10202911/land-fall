import { ShieldCheck } from "lucide-react";
import { getT } from "@/lib/i18n/server";

/**
 * Shown at the top of every page while a company is waiting to be verified, so nobody is surprised
 * when they cannot award yet. Everything else (posting, comparing, quoting) works in the meantime.
 */
export async function VerificationNotice({ trustLevel, status }: { trustLevel: string; status: string }) {
  if (trustLevel === "verified" || status !== "active") return null;
  const t = await getT();
  return (
    <section
      role="status"
      aria-labelledby="verification-heading"
      className="mb-4 flex items-start gap-3 rounded-2xl border border-[#f0e1cb] bg-[#fff6ea] p-3 text-sm sm:p-4"
    >
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#c2620f]" aria-hidden />
      <div className="min-w-0">
        <p id="verification-heading" className="font-semibold text-foreground">
          {t("We're checking your company")}
        </p>
        <p className="text-muted-foreground">
          {t(
            "Usually within one business day. You can post jobs, compare quotes and send quotes now. Once you're verified you can award jobs, and we'll email you to say so.",
          )}
        </p>
      </div>
    </section>
  );
}
