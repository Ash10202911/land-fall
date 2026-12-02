"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { createAccount, requestMagicLink, requestPasswordReset, signInWithPassword } from "./actions";
import type { FormState } from "@/lib/validation/auth";
import { useT } from "@/components/i18n-provider";

export type AuthMode = "join" | "signin" | "reset" | "link";

const inputClass =
  "block min-h-12 w-full rounded-2xl border border-[#e3d8c6] bg-white px-4 text-base text-[#0b2f57] placeholder:text-[#8a9bb0] focus:border-[#0c5a9c] focus:outline-none focus:ring-4 focus:ring-[#3cb9fc]/25 aria-[invalid=true]:border-[#b42318]";
const buttonClass =
  "inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#0c5a9c] px-6 text-base font-bold text-white transition-colors hover:bg-[#0b3a6e] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#3cb9fc] disabled:opacity-70";
const linkButton =
  "min-h-11 text-[15px] font-semibold text-[#0b3a6e] underline decoration-[#ffb454] decoration-2 underline-offset-4 hover:text-[#0c5a9c]";

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
  error,
  hint,
  password = false,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  password?: boolean;
}) {
  const t = useT();
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-[#0b2f57]">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={password ? (shown ? "text" : "password") : type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          required
          className={`${inputClass} ${password ? "pr-12" : ""}`}
        />
        {password ? (
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? t("Hide password") : t("Show password")}
            aria-pressed={shown}
            className="absolute right-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-[#5a6f86] hover:bg-[#f3ebdd]"
          >
            {shown ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
          </button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" id={`${id}-error`} className="mt-1.5 text-sm text-[#b42318]">
          {t(error)}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-[#5a6f86]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Submits without React's automatic form reset. With a plain `action`, React clears every field after the action
 * returns, so a mistyped password would also wipe the email and company name.
 */
function submitWith(action: (data: FormData) => void) {
  return (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    startTransition(() => action(data));
  };
}

function Notice({ state }: { state: FormState }) {
  const t = useT();
  if (!state.message) return null;
  return state.ok ? (
    <p role="status" className="rounded-2xl bg-[#e9f6ff] p-4 text-[15px] font-semibold text-[#0b2f57]">
      {t(state.message)}
    </p>
  ) : (
    <p role="alert" className="text-sm text-[#b42318]">
      {t(state.message)}
    </p>
  );
}

function Join() {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(createAccount, {});
  const e = state.errors ?? {};
  if (state.ok) return <Notice state={state} />;
  return (
    <form onSubmit={submitWith(action)} noValidate className="space-y-4">
      <Field label={t("Company name")} name="companyName" autoComplete="organization" error={e.companyName} />
      <Field label={t("Work email")} name="email" type="email" autoComplete="email" placeholder="you@company.com" error={e.email} />
      <Field
        label={t("Password")}
        name="password"
        autoComplete="new-password"
        password
        error={e.password}
        hint={t("At least 8 characters.")}
      />
      <Notice state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? t("Joining…") : t("Join the tribe")}
      </button>
      <p className="text-sm text-[#5a6f86]">{t("Next we ask for your country and website, so we can verify your company.")}</p>
    </form>
  );
}

function SignIn({ go }: { go: (mode: AuthMode) => void }) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(signInWithPassword, {});
  const e = state.errors ?? {};
  return (
    <form onSubmit={submitWith(action)} noValidate className="space-y-4">
      <Field label={t("Email")} name="email" type="email" autoComplete="email" placeholder="you@company.com" error={e.email} />
      <Field label={t("Password")} name="password" autoComplete="current-password" password error={e.password} />
      <Notice state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? t("Signing in…") : t("Sign in")}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <button type="button" onClick={() => go("reset")} className={linkButton}>
          {t("Forgot password?")}
        </button>
        <button type="button" onClick={() => go("link")} className={linkButton}>
          {t("Email me a sign-in link instead")}
        </button>
      </div>
    </form>
  );
}

function EmailOnly({
  action,
  intro,
  cta,
  pendingLabel,
  back,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  intro: string;
  cta: string;
  pendingLabel: string;
  back: () => void;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const e = state.errors ?? {};
  return (
    <div className="space-y-4">
      <p className="text-[15px] text-[#4a6785]">{intro}</p>
      {state.ok ? (
        <Notice state={state} />
      ) : (
        <form onSubmit={submitWith(formAction)} noValidate className="space-y-4">
          <Field label={t("Email")} name="email" type="email" autoComplete="email" placeholder="you@company.com" error={e.email} />
          <Notice state={state} />
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? pendingLabel : cta}
          </button>
        </form>
      )}
      <button type="button" onClick={back} className={linkButton}>
        {t("Back to sign in")}
      </button>
    </div>
  );
}

/** The landing page's way in: create an account, or sign in with email and password. A link by email stays as the backup. */
export function AuthCard({ defaultMode = "join", error }: { defaultMode?: AuthMode; error?: boolean }) {
  const t = useT();
  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const tab = (value: "join" | "signin", label: string) => {
    const on = mode === value;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={on}
        onClick={() => setMode(value)}
        className={`min-h-11 flex-1 rounded-xl px-4 text-[15px] font-bold transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#3cb9fc] ${
          on ? "bg-[#0b3a6e] text-white shadow-sm" : "text-[#4a6785] hover:bg-[#f3ebdd]"
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="rounded-[1.75rem] bg-white p-5 shadow-[0_24px_60px_-28px_rgba(90,60,20,0.5)] ring-1 ring-[#eadfce] sm:p-7">
      {mode === "join" || mode === "signin" ? (
        <div role="tablist" aria-label={t("Create an account or sign in")} className="mb-5 flex gap-1 rounded-2xl bg-[#f7f0e4] p-1">
          {tab("join", t("Join the tribe"))}
          {tab("signin", t("Sign in"))}
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="mb-4 text-sm text-[#b42318]">
          {t("That sign-in link did not work or has expired. Request a new one below.")}
        </p>
      ) : null}
      {mode === "join" ? <Join /> : null}
      {mode === "signin" ? <SignIn go={setMode} /> : null}
      {mode === "reset" ? (
        <EmailOnly
          action={requestPasswordReset}
          intro={t("Enter your email and we will send a link to choose a new password.")}
          cta={t("Send reset link")}
          pendingLabel={t("Sending…")}
          back={() => setMode("signin")}
        />
      ) : null}
      {mode === "link" ? (
        <EmailOnly
          action={requestMagicLink}
          intro={t("No password needed. We email you a link that signs you in once.")}
          cta={t("Email me a sign-in link")}
          pendingLabel={t("Sending…")}
          back={() => setMode("signin")}
        />
      ) : null}
    </div>
  );
}
