"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { CURRENCIES, formatMoney, parseMoneyToMinor, totalsByCurrency } from "@/lib/domain";
import type { FormState } from "@/lib/validation/auth";
import { submitQuote, updateQuote } from "./quote-actions";
import { useT } from "@/components/i18n-provider";
import { QUOTE_CATEGORIES, QUOTE_CATEGORY_LABELS, type QuoteCategory } from "@/lib/compare";

/** `source` is set on lines filled in from a rate card; it is for display only and is never saved. */
export type LineDraft = { chargeName: string; amount: string; currency: string; gstIncluded: boolean; category: QuoteCategory; source?: string };

const blankLine = (): LineDraft => ({ chargeName: "", amount: "", currency: "AUD", gstIncluded: true, category: "other" });

export function QuoteForm({
  jobId,
  quoteId,
  initialLines,
  initialValidUntil,
  initialNotes,
  minDate,
  standardCharges = [],
}: {
  jobId: string;
  quoteId?: string;
  initialLines?: LineDraft[];
  initialValidUntil: string;
  initialNotes?: string;
  minDate: string;
  standardCharges?: { name: string; category: QuoteCategory }[];
}) {
  const t = useT();
  const bound = quoteId
    ? (prev: FormState, fd: FormData) => updateQuote(jobId, quoteId, prev, fd)
    : (prev: FormState, fd: FormData) => submitQuote(jobId, prev, fd);
  const [state, action, pending] = useActionState<FormState, FormData>(bound, {});
  const [lines, setLines] = useState<LineDraft[]>(initialLines?.length ? initialLines : [blankLine()]);
  const e = state.errors ?? {};

  const totals = useMemo(
    () =>
      totalsByCurrency(
        lines.flatMap((l) => {
          const minor = parseMoneyToMinor(l.amount);
          return minor === null ? [] : [{ amount_minor: minor, currency: l.currency }];
        }),
      ),
    [lines],
  );

  function update(i: number, patch: Partial<LineDraft>) {
    setLines((prev) =>
      prev.map((l, idx) => {
        if (idx !== i) return l;
        // Changing a line that came from a rate card marks it, so the forwarder can see what they touched.
        const touched = l.source && !l.source.endsWith("(edited)") && ("chargeName" in patch || "amount" in patch);
        return { ...l, ...patch, ...(touched ? { source: `${l.source} (edited)` } : {}) };
      }),
    );
  }

  // A tapped charge fills the first empty line, otherwise adds one. The forwarder still types the amount.
  function addStandard(name: string, category: QuoteCategory) {
    setLines((prev) => {
      const empty = prev.findIndex((l) => !l.chargeName.trim() && !l.amount.trim());
      const line = { ...blankLine(), currency: prev[prev.length - 1]?.currency ?? "AUD", chargeName: name, category };
      if (empty >= 0) return prev.map((l, i) => (i === empty ? line : l));
      return prev.length < 20 ? [...prev, line] : prev;
    });
  }
  const unused = standardCharges.filter((c) => !lines.some((l) => l.category === c.category && l.chargeName === c.name));

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        data.set("lines", JSON.stringify(lines));
        startTransition(() => action(data));
      }}
    >
      {standardCharges.length > 0 ? (
        <details className="rounded-xl border border-border p-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">{t("Add standard charges for this job")}</summary>
          <div className="mt-2 space-y-3">
            {QUOTE_CATEGORIES.filter((c) => unused.some((u) => u.category === c)).map((c) => (
              <div key={c} role="group" aria-label={t(QUOTE_CATEGORY_LABELS[c])}>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t(QUOTE_CATEGORY_LABELS[c])}</p>
                <div className="flex flex-wrap gap-1.5">
                  {unused.filter((u) => u.category === c).map((u) => (
                    <button
                      key={u.name}
                      type="button"
                      disabled={lines.length >= 20}
                      onClick={() => addStandard(u.name, u.category)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-input bg-card px-3 text-left text-sm hover:border-sea disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      {t(u.name)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      ) : null}
      <ul className="space-y-3">
        {lines.map((line, i) => (
          <li key={i} className="space-y-3 rounded-xl border border-border p-3">
            {line.source ? (
              <p className="inline-flex items-center rounded-md bg-sea-soft px-2 py-1 text-xs font-semibold text-sea-ink" data-testid="line-source">
                {line.source}
              </p>
            ) : null}
            <Field label={t("Charge {n}", { n: i + 1 })} htmlFor={`charge-${i}`} error={e[`lines.${i}.chargeName`]}>
              <Input
                id={`charge-${i}`}
                value={line.chargeName}
                placeholder={t("For example, Destination terminal handling")}
                onChange={(ev) => update(i, { chargeName: ev.target.value })}
                aria-invalid={Boolean(e[`lines.${i}.chargeName`])}
              />
            </Field>
            <div className="grid grid-cols-[1fr_6.5rem] gap-3">
              <Field label={t("Amount")} htmlFor={`amount-${i}`} error={e[`lines.${i}.amount`]}>
                <Input
                  id={`amount-${i}`}
                  inputMode="decimal"
                  value={line.amount}
                  placeholder="0.00"
                  onChange={(ev) => update(i, { amount: ev.target.value })}
                  aria-invalid={Boolean(e[`lines.${i}.amount`])}
                />
              </Field>
              <Field label={t("Currency")} htmlFor={`currency-${i}`} error={e[`lines.${i}.currency`]}>
                <Select
                  id={`currency-${i}`}
                  value={line.currency}
                  onChange={(ev) => update(i, { currency: ev.target.value })}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label={t("Covers")} htmlFor={`category-${i}`}>
              <Select
                id={`category-${i}`}
                value={line.category}
                onChange={(ev) => update(i, { category: ev.target.value as QuoteCategory })}
              >
                {QUOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(QUOTE_CATEGORY_LABELS[c])}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-center justify-between">
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={line.gstIncluded}
                  onChange={(ev) => update(i, { gstIncluded: ev.target.checked })}
                  className="h-5 w-5 accent-[var(--accent)]"
                />
                {t("GST included")}
              </label>
              {lines.length > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setLines((prev) => prev.filter((_, idx) => idx !== i))}
                  aria-label={t("Remove charge {n}", { n: i + 1 })}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  {t("Remove")}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {e.lines ? (
        <p role="alert" className="text-sm text-destructive">
          {e.lines}
        </p>
      ) : null}
      {lines.length < 20 ? (
        <Button type="button" variant="outline" onClick={() => setLines((prev) => [...prev, blankLine()])}>
          <Plus className="h-4 w-4" aria-hidden />
          {t("Add charge")}
        </Button>
      ) : null}

      <div className="rounded-xl bg-muted p-3 text-sm" aria-live="polite">
        <p className="font-medium">{t("Total")}</p>
        {totals.length === 0 ? (
          <p className="text-muted-foreground">{t("Add an amount to see the total.")}</p>
        ) : (
          <ul>
            {totals.map((tot) => (
              <li key={tot.currency}>{formatMoney(tot.minor, tot.currency)}</li>
            ))}
          </ul>
        )}
        <p className="mt-1 text-xs text-muted-foreground">{t("Totals are shown per currency. No conversion.")}</p>
      </div>

      <Field label={t("Quote valid until")} htmlFor="validUntil" error={e.validUntil}>
        <Input
          id="validUntil"
          name="validUntil"
          type="date"
          min={minDate}
          defaultValue={initialValidUntil}
          aria-invalid={Boolean(e.validUntil)}
        />
      </Field>
      <Field label={t("Notes (optional)")} htmlFor="notes" error={e.notes}>
        <Textarea id="notes" name="notes" defaultValue={initialNotes ?? ""} aria-invalid={Boolean(e.notes)} />
      </Field>

      {state.message ? (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant="accent" size="full" disabled={pending}>
        {pending ? t("Saving…") : quoteId ? t("Save changes") : t("Send sealed quote")}
      </Button>
    </form>
  );
}
