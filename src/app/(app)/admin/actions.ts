"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { notifyCompanyVerified } from "@/lib/notifications";

const schema = z.object({
  companyId: z.uuid(),
  trustLevel: z.enum(["basic", "verified"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
});

/** Changes a company's trust level or status. The database also requires is_admin (SEC-6). */
export async function updateCompany(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = schema.safeParse({
    companyId: formData.get("companyId"),
    trustLevel: formData.get("trustLevel") ?? undefined,
    status: formData.get("status") ?? undefined,
  });
  if (!parsed.success) return;

  const patch: { trust_level?: string; status?: string } = {};
  if (parsed.data.trustLevel) patch.trust_level = parsed.data.trustLevel;
  if (parsed.data.status) patch.status = parsed.data.status;
  if (Object.keys(patch).length === 0) return;

  const supabase = await createClient();
  const { data: before } = await supabase.from("companies").select("trust_level").eq("id", parsed.data.companyId).single();
  const { error } = await supabase.from("companies").update(patch).eq("id", parsed.data.companyId);
  // Only a real change from Basic to Verified emails the company, so clicking twice sends nothing twice.
  if (!error && patch.trust_level === "verified" && before?.trust_level !== "verified") {
    await notifyCompanyVerified(parsed.data.companyId);
  }
  revalidatePath("/admin");
}
