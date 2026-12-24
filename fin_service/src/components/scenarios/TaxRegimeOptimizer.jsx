import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/tabs";
import { AiPanel } from "@/components/ui/ai-panel";
import { cn } from "@/lib/utils";
import { compareTaxRegimes } from "@/utils/taxCalculator";
import { formatCurrency } from "@/utils/financialUtils";
import { getTaxOptimizationAdvice } from "@/services/AIService";
import { useAiResult } from "@/hooks/useAiResult";
import ScenarioLayout, { ViewSwitch } from "./ScenarioLayout";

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

/** Old and new regime side by side, one row per step of the calculation. The lower-tax column is highlighted. */
function ComparisonTable({ comparison, newBetter, oldBetter }) {
  const { newRegime, oldRegime } = comparison;
  const rows = [
    { label: "Deductions", values: [newRegime.standardDeduction, oldRegime.totalDeductions] },
    { label: "Taxable income", values: [newRegime.taxableIncome, oldRegime.taxableIncome] },
    { label: "Tax before cess", values: [newRegime.baseTax, oldRegime.baseTax] },
    { label: "Cess at 4%", values: [newRegime.cess, oldRegime.cess] },
  ];
  const best = [newBetter, oldBetter];
  const cell = (i, extra) => cn("px-2 text-right tabular-nums sm:whitespace-nowrap sm:px-3", best[i] && "bg-accent-soft/60", extra);

  return (
    <div className="min-w-0 overflow-x-auto">
    <table className="w-full border-separate border-spacing-0 text-sm">
      <thead>
        <tr>
          <th scope="col" className="pb-2 text-left text-xs font-normal text-ink-3">
            <span className="sr-only">Step</span>
          </th>
          {["New regime", "Old regime"].map((title, i) => (
            <th key={title} scope="col" className={cell(i, "rounded-t-md pb-2 pt-2.5 align-bottom")}>
              <span className="flex flex-col items-end gap-1">
                {best[i] && <Badge tone="info">Lower tax</Badge>}
                <span className="text-[13px] font-semibold text-ink">{title}</span>
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row" className="border-t border-line py-2.5 pr-2 text-left sm:whitespace-nowrap sm:pr-3 text-[13px] font-normal text-ink-3">
              {row.label}
            </th>
            {row.values.map((value, i) => (
              <td key={i} className={cell(i, "border-t border-line py-2.5 font-medium text-ink-2")}>
                {formatCurrency(value)}
              </td>
            ))}
          </tr>
        ))}
        <tr>
          <th scope="row" className="border-t border-line-strong py-3 pr-3 text-left text-[13px] font-medium text-ink">
            Tax to pay
          </th>
          {[newRegime, oldRegime].map((regime, i) => (
            <td key={i} className={cell(i, "rounded-b-md border-t border-line-strong py-3")}>
              <span className="block text-lg font-semibold text-ink">{formatCurrency(regime.totalTax)}</span>
              <span className="block text-xs text-ink-3 sm:whitespace-nowrap">{regime.effectiveRate}% of income</span>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
    </div>
  );
}

/** The slabs one regime's taxable income falls into. */
function SlabList({ regime }) {
  if (!regime.slabBreakdown?.length) return <p className="py-2 text-[13px] text-ink-3">No tax after the section 87A rebate.</p>;
  return (
    <ul className="divide-y divide-line">
      {regime.slabBreakdown.map((slab) => (
        <li key={slab.range} className="grid grid-cols-[minmax(0,1fr)_48px_96px] items-baseline gap-3 py-2 text-[13px] tabular-nums">
          <span className="truncate text-ink-2">{slab.range.replace(" - ", " to ")}</span>
          <span className="text-right text-ink-3">{slab.rate}</span>
          <span className="text-right font-medium text-ink">{formatCurrency(slab.tax)}</span>
        </li>
      ))}
    </ul>
  );
}

function DeductionSlider({ item, value, onChange }) {
  const id = `tax-${item.key}`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-2">
          {item.label}
        </label>
        <span className="text-[13px] tabular-nums text-ink">
          {formatCurrency(value)}
          <span className="text-ink-3"> / {formatCurrency(item.max)}</span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={item.max}
        step={item.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-5 w-full cursor-pointer accent-accent"
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="-mt-0.5 text-xs text-ink-3">
        {item.hint}
      </p>
    </div>
  );
}

/** Old versus new regime for a salary, with deductions the user can adjust. */
export default function TaxRegimeOptimizer({ finances }) {
  const monthly = n(finances?.income?.salary) || n(finances?.income?.business);
  const [grossIncome, setGrossIncome] = useState(() => String(monthly * 12 || 1800000));
  const [deductions, setDeductions] = useState(() => initialDeductions(finances));
  const [view, setView] = useState("main");
  const [slabPick, setSlabRegime] = useState(null);

  const comparison = useMemo(() => compareTaxRegimes(n(grossIncome), deductions), [grossIncome, deductions]);
  const newBetter = comparison.diff > 0;
  const oldBetter = comparison.diff < 0;

  const hash = useMemo(() => JSON.stringify([comparison.grossIncome, deductions]), [comparison.grossIncome, deductions]);
  const run = useCallback((options) => getTaxOptimizationAdvice(finances, comparison, options), [finances, comparison]);
  const ai = useAiResult({ category: "tax_advice", hash, run });

  const { newRegime, oldRegime } = comparison;
  // The slab list follows the cheaper regime until the user picks one.
  const slabRegime = slabPick || (oldBetter ? "old" : "new");
  const verdict = newBetter ? "The new regime costs you less" : oldBetter ? "The old regime costs you less" : "Both regimes cost the same";
  const [lower, higher] = oldBetter ? [oldRegime, newRegime] : [newRegime, oldRegime];
  const summary = (
    <Card className="flex shrink-0 flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-pos-soft text-pos">
          <CheckCircle2 className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-6 text-ink">{verdict}</h2>
          <p className="text-[13px] text-ink-3">
            {newBetter || oldBetter
              ? `${formatCurrency(lower.totalTax)} against ${formatCurrency(higher.totalTax)}, with the deductions you set.`
              : "Pick the one with less paperwork for you."}
          </p>
        </div>
      </div>
      {comparison.savings > 0 && (
        <div className="shrink-0 sm:text-right">
          <p className="text-[13px] text-ink-3">You save a year</p>
          <p className="text-2xl font-semibold leading-8 tabular-nums text-pos">{formatCurrency(comparison.savings)}</p>
        </div>
      )}
    </Card>
  );

  const inputs = (
    <Card fill>
      <CardHeader title="Income and deductions" className="pt-4" />
      <CardBody scroll className="relative space-y-3 pt-3">
        <Field label="Yearly gross income" hint={`About ${formatCurrency(n(grossIncome) / 12)} a month`}>
          <Input
            prefix="₹"
            type="number"
            inputMode="numeric"
            min={0}
            step={10000}
            value={grossIncome}
            onChange={(e) => setGrossIncome(e.target.value)}
          />
        </Field>
        <div className="space-y-2.5 border-t border-line pt-3.5">
          <h3 className="text-xs font-medium text-ink-3">Old regime deductions</h3>
          {DEDUCTIONS.map((d) => (
            <DeductionSlider
              key={d.key}
              item={d}
              value={deductions[d.key]}
              onChange={(value) => setDeductions((prev) => ({ ...prev, [d.key]: value }))}
            />
          ))}
        </div>
      </CardBody>
    </Card>
  );

  const main = (
    <Card fill className="fit:flex-1">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <ViewSwitch value={view} onChange={setView} mainLabel="Comparison" />
        <h2 className="text-[15px] font-semibold leading-6 text-ink max-[1399px]:fit:hidden">How each regime adds up</h2>
      </div>
      <CardBody scroll className="relative @container pt-2">
        <div className="grid gap-x-8 gap-y-5 @xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <ComparisonTable comparison={comparison} newBetter={newBetter} oldBetter={oldBetter} />
          <section className="min-w-0">
            <div className="flex items-center justify-between gap-3 pb-1">
              <h3 className="text-[13px] font-medium text-ink-2">Tax by slab</h3>
              <Segmented
                size="sm"
                value={slabRegime}
                onChange={setSlabRegime}
                options={[
                  { value: "new", label: "New" },
                  { value: "old", label: "Old" },
                ]}
                aria-label="Regime for the slab breakdown"
              />
            </div>
            <SlabList regime={slabRegime === "old" ? oldRegime : newRegime} />
          </section>
        </div>
      </CardBody>
      <CardFooter className="shrink-0 justify-start">
        Uses the FY 2025-26 slabs, the 4% cess, the section 87A rebate and marginal relief.
      </CardFooter>
    </Card>
  );

  const renderAi = (placement) => (
    <AiPanel
      fill
      sectioned
      className="fit:flex-1"
      title="Ways to lower your tax"
      meta={ai.meta}
      loading={ai.loading}
      error={ai.error}
      content={ai.content}
      partial={ai.partial}
      actions={placement === "inline" && <ViewSwitch value={view} onChange={setView} mainLabel="Comparison" />}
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
  );

  return (
    <ScenarioLayout view={view} inputs={inputs} summary={summary} main={main} renderAi={renderAi} />
  );
}
