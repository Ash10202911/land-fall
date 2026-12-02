"use client";

import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useT } from "@/components/i18n-provider";
import type { FormState } from "@/lib/validation/auth";
import { updatePassword } from "./actions";

/** Choose a password: used after a reset link and on the Profile page. */
export function PasswordForm({ label }: { label?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(updatePassword, {});
  const e = state.errors ?? {};
  return (
    <form
      onSubmit={(ev) => {
        // No automatic reset: a mismatch should not clear what was typed.
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => action(data));
      }}
      noValidate
      className="space-y-4"
    >
      <Field label={label ?? t("New password")} htmlFor="password" error={e.password} hint={t("At least 8 characters.")}>
        <Input id="password" name="password" type="password" autoComplete="new-password" aria-invalid={Boolean(e.password)} required />
      </Field>
      <Field label={t("Type it again")} htmlFor="confirm" error={e.confirm}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" aria-invalid={Boolean(e.confirm)} required />
      </Field>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm font-semibold text-success" : "text-sm text-destructive"}>
          {t(state.message)}
        </p>
      ) : null}
      <Button type="submit" size="full" disabled={pending}>
        {pending ? t("Saving…") : t("Save password")}
      </Button>
    </form>
  );
}
