import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { AiPanel } from "@/components/ui/ai-panel";
import { cn } from "@/lib/utils";
import { compareTaxRegimes } from "@/utils/taxCalculator";
import { formatCurrency } from "@/utils/financialUtils";
import { getTaxOptimizationAdvice } from "@/services/AIService";
import { useAiResult } from "@/hooks/useAiResult";

const DEDUCTIONS = [
  { key: "section80C", label: "Section 80C", hint: "PPF, EPF, ELSS, life cover, home loan principal", max: 150000, step: 5000 },
  { key: "section80D", label: "Section 80D", hint: "Health insurance for you and your parents", max: 75000, step: 2500 },
  { key: "section80CCD1B", label: "Section 80CCD(1B)", hint: "Extra NPS contribution", max: 50000, step: 5000 },
  { key: "homeLoanInterest", label: "Section 24(b)", hint: "Interest on a home loan you live in", max: 200000, step: 10000 },
  { key: "hra", label: "HRA exemption", hint: "Rent allowance you can claim", max: 300000, step: 10000 },
];

const n = (v) => Number(v) || 0;
const cap = (v, max) => Math.min(max, Math.max(0, Math.round(n(v))));

function initialDeductions(finances) {
  const inv = finances?.investments || {};
  return {
    section80C: cap(n(inv.ppf) + n(inv.epf) + (n(inv.mutual_funds) ? 50000 : 0) || 150000, 150000),
    section80D: 25000,
    section80CCD1B: n(inv.nps) ? cap(inv.nps, 50000) : 50000,
    homeLoanInterest: n(finances?.loans?.home) ? 200000 : 0,
    hra: cap(n(finances?.fixedExpenses?.rent) * 12 * 0.4 || 120000, 300000),
  };
}

function Row({ label, value, strong }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3 py-2", strong ? "pt-3" : "border-b border-line")}>
      <dt className={cn("text-[13px]", strong ? "font-medium text-ink" : "text-ink-3")}>{label}</dt>
      <dd className={cn("tabular-nums", strong ? "text-lg font-semibold text-ink" : "text-sm font-medium text-ink-2")}>{value}</dd>
    </div>
  );
}

function RegimeCard({ title, regime, deductionsLabel, deductionsValue, best }) {
  return (
    <Card className={cn("p-5", best && "border-accent ring-1 ring-accent")}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
        {best && <Badge tone="info">Lower tax</Badge>}
      </div>
      <dl>
        <Row label={deductionsLabel} value={formatCurrency(deductionsValue)} />
        <Row label="Taxable income" value={formatCurrency(regime.taxableIncome)} />
        <Row label="Effective rate" value={`${regime.effectiveRate}%`} />
        <Row label="Tax to pay" value={formatCurrency(regime.totalTax)} strong />
      </dl>
    </Card>
  );
}

/** Old versus new regime for a salary, with deductions the user can adjust. */
export default function TaxRegimeOptimizer({ finances, className }) {
  const monthly = n(finances?.income?.salary) || n(finances?.income?.business);
  const [grossIncome, setGrossIncome] = useState(() => String(monthly * 12 || 1800000));
  const [deductions, setDeductions] = useState(() => initialDeductions(finances));

  const comparison = useMemo(() => compareTaxRegimes(n(grossIncome), deductions), [grossIncome, deductions]);
  const newBetter = comparison.diff > 0;
  const oldBetter = comparison.diff < 0;
  const verdict = newBetter ? "The new regime" : oldBetter ? "The old regime" : "Both regimes";

  const hash = useMemo(() => JSON.stringify([comparison.grossIncome, deductions]), [comparison.grossIncome, deductions]);
  const run = useCallback(() => getTaxOptimizationAdvice(finances, comparison), [finances, comparison]);
  const ai = useAiResult({ category: "tax_advice", hash, run });

  return (
    <div className={cn("grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]", className)}>
      <Card className="lg:sticky lg:top-20">
        <CardHeader title="Your income and deductions" description="Deductions only count under the old regime." />
        <CardBody className="space-y-5">
          <Field label="Yearly gross income" hint={`About ${formatCurrency(n(grossIncome) / 12)} a month`}>
            <Input prefix="₹" type="number" inputMode="numeric" min={0} step={10000} value={grossIncome} onChange={(e) => setGrossIncome(e.target.value)} />
          </Field>
          <div className="space-y-4 border-t border-line pt-4">
            {DEDUCTIONS.map((d) => {
              const id = `tax-${d.key}`;
              return (
                <div key={d.key}>
                  <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor={id} className="text-[13px] font-medium text-ink-2">
                      {d.label}
                    </label>
                    <span className="text-[13px] tabular-nums text-ink">
                      {formatCurrency(deductions[d.key])}
                      <span className="text-ink-3"> / {formatCurrency(d.max)}</span>
                    </span>
                  </div>
                  <input
                    id={id}
                    type="range"
                    min={0}
                    max={d.max}
                    step={d.step}
                    value={deductions[d.key]}
                    onChange={(e) => setDeductions((prev) => ({ ...prev, [d.key]: Number(e.target.value) }))}
                    className="mt-2 h-5 w-full cursor-pointer accent-accent"
                    aria-describedby={`${id}-hint`}
                  />
                  <p id={`${id}-hint`} className="text-xs text-ink-3">
                    {d.hint}
                  </p>
                </div>
              );
            })}
          </div>
        </CardBody>
        <CardFooter>Uses the FY 2025-26 slabs, the 4% cess, the section 87A rebate and marginal relief.</CardFooter>
      </Card>

      <div className="min-w-0 space-y-4">
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-pos-soft text-pos">
              <CheckCircle2 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold text-ink">
                {verdict} {newBetter || oldBetter ? "costs you less" : "cost the same"}
              </h3>
              <p className="text-[13px] text-ink-3">
                {newBetter || oldBetter
                  ? "Based on this income and the deductions you set."
                  : "Pick the one with less paperwork for you."}
              </p>
            </div>
          </div>
          {comparison.savings > 0 && (
            <div className="sm:text-right">
              <p className="text-[13px] text-ink-3">You save</p>
              <p className="text-2xl font-semibold tabular-nums text-pos">{formatCurrency(comparison.savings)}</p>
            </div>
          )}
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <RegimeCard
            title="New regime"
            regime={comparison.newRegime}
            deductionsLabel="Standard deduction"
            deductionsValue={comparison.newRegime.standardDeduction}
            best={newBetter}
          />
          <RegimeCard
            title="Old regime"
            regime={comparison.oldRegime}
            deductionsLabel="Total deductions"
            deductionsValue={comparison.oldRegime.totalDeductions}
            best={oldBetter}
          />
        </div>

        <AiPanel
          title="Ways to lower your tax"
          meta={ai.meta}
          loading={ai.loading}
          error={ai.error}
          content={ai.content}
          onRefresh={ai.content ? () => ai.generate(true) : undefined}
          onRetry={() => ai.generate(true)}
          empty={
            <div className="flex flex-col items-start gap-3 py-1">
              <p className="text-sm text-ink-2">
                Get an explanation of this result, the deductions you could still use and the deadlines that matter.
              </p>
              <Button variant="ai" onClick={() => ai.generate(false)}>
                <Sparkles aria-hidden="true" />
                Explain my tax
              </Button>
            </div>
          }
        />
      </div>
    </div>
  );
}
