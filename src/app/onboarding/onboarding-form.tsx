"use client";

import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { completeOnboarding } from "./actions";
import type { FormState } from "@/lib/validation/auth";
import { useT } from "@/components/i18n-provider";

export function OnboardingForm({ defaultCompanyName = "" }: { defaultCompanyName?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(completeOnboarding, {});
  const e = state.errors ?? {};
  // Submit by hand rather than with <form action>: React clears a form after its action runs, so one
  // missing field (say the mobile) would wipe everything else the person had typed.
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    startTransition(() => action(data));
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label={t("Your name")} htmlFor="fullName" error={e.fullName}>
        <Input id="fullName" name="fullName" autoComplete="name" aria-invalid={Boolean(e.fullName)} required />
      </Field>
      <Field
        label={t("Mobile")}
        htmlFor="mobile"
        error={e.mobile}
        hint={t("With the country code, for example +61 412 345 678. Only shared with the other company after an award.")}
      >
        <Input
          id="mobile"
          name="mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+61 412 345 678"
          aria-invalid={Boolean(e.mobile)}
          required
        />
      </Field>
      <Field label={t("Company name")} htmlFor="companyName" error={e.companyName}>
        <Input
          id="companyName"
          name="companyName"
          defaultValue={defaultCompanyName}
          autoComplete="organization"
          aria-invalid={Boolean(e.companyName)}
          required
        />
      </Field>
      <Field label={t("Country")} htmlFor="country" error={e.country}>
        <Input
          id="country"
          name="country"
          autoComplete="country-name"
          aria-invalid={Boolean(e.country)}
          required
        />
      </Field>
      <Field label={t("Company website")} htmlFor="website" error={e.website} hint={t("So we can check who you are before you are verified. For example acme.com")}>
        <Input
          id="website"
          name="website"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          placeholder="acme.com"
          aria-invalid={Boolean(e.website)}
          required
        />
      </Field>
      <Field label={t("Your company is a")} htmlFor="role" error={e.role}>
        <Select id="role" name="role" defaultValue="" aria-invalid={Boolean(e.role)} required>
          <option value="" disabled>
            {t("Choose one")}
          </option>
          <option value="agent">{t("Freight agent or shipper")}</option>
          <option value="forwarder">{t("Freight forwarder")}</option>
        </Select>
      </Field>
      {state.message ? (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="full" disabled={pending}>
        {pending ? t("Saving…") : t("Continue")}
      </Button>
    </form>
  );
}
