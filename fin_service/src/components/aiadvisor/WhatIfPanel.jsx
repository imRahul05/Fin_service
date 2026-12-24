import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/tabs";
import { AiPanel } from "@/components/ui/ai-panel";
import { simulateScenario } from "@/services/AIService";
import { computeScenarioHash } from "@/utils/aiCache";
import { aggregateFinancials, calculateEMI, calculateFutureValue, formatCurrency } from "@/utils/financialUtils";
import { NumberField, ToolCard } from "./ToolCard";
import { useAiRequest } from "@/hooks/useAiRequest";

const TYPES = [
  { value: "career", label: "Salary" },
  { value: "investment", label: "Investment" },
  { value: "purchase", label: "Purchase" },
];

const STRATEGIES = [
  { value: "fd", label: "Fixed deposit", rate: 5.5 },
  { value: "sip", label: "Mutual fund SIP", rate: 12 },
  { value: "elss", label: "ELSS fund", rate: 14 },
  { value: "nps", label: "NPS", rate: 10 },
  { value: "stocks", label: "Direct stocks", rate: 15 },
  { value: "gold", label: "Gold", rate: 8 },
  { value: "realestate", label: "Real estate", rate: 9 },
];
const rateOf = (value) => STRATEGIES.find((s) => s.value === value)?.rate ?? 0;

const PURCHASES = [
  { value: "property", label: "Property" },
  { value: "vehicle", label: "Vehicle" },
  { value: "education", label: "Education" },
  { value: "luxury", label: "Something else" },
];

const clampYears = (n) => Math.min(30, Math.max(1, Math.round(n) || 1));

function Quick({ items }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map(([label, value, tone]) => (
        <div key={label} className="rounded-md bg-surface-2 px-3.5 py-3">
          <dt className="text-xs text-ink-3">{label}</dt>
          <dd className={`mt-0.5 text-[15px] font-semibold tabular-nums ${tone || "text-ink"}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function StrategySelect({ label, value, onChange }) {
  return (
    <Field label={label}>
      {(aria) => (
        <Select {...aria} value={value} onChange={(e) => onChange(e.target.value)}>
          {STRATEGIES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label} (about {s.rate}% a year)
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

/** Career, investment and purchase scenarios, each with quick maths before the AI view. */
export default function WhatIfPanel({ finances, userId }) {
  const totals = useMemo(() => aggregateFinancials(finances), [finances]);
  const [type, setType] = useState("career");
  const [career, setCareer] = useState(() => ({
    currentSalary: totals.totalIncome,
    newSalary: Math.round(totals.totalIncome * 1.2),
    yearsToSimulate: 10,
    annualGrowthRate: 5,
  }));
  const [investment, setInvestment] = useState(() => ({
    currentStrategy: "fd",
    newStrategy: "sip",
    monthlySavings: Math.max(0, Math.round(totals.monthlySavings)),
    yearsToSimulate: 10,
  }));
  const [purchase, setPurchase] = useState({
    itemType: "property",
    itemCost: 0,
    downPayment: 0,
    loanTermYears: 20,
    interestRate: 7.5,
  });
  const { run, ...result } = useAiRequest("scenario");

  const set = (setter) => (key) => (value) => setter((prev) => ({ ...prev, [key]: value }));
  const setCareerKey = set(setCareer);
  const setInvestmentKey = set(setInvestment);
  const setPurchaseKey = set(setPurchase);

  const loanAmount = Math.max(0, purchase.itemCost - purchase.downPayment);
  const purchaseError = purchase.downPayment > purchase.itemCost ? "Down payment can't be more than the cost." : "";
  const canRun = type === "purchase" ? purchase.itemCost > 0 && !purchaseError : type === "career" ? career.newSalary > 0 : investment.monthlySavings > 0;

  let quick = [];
  if (type === "career") {
    const diff = career.newSalary - career.currentSalary;
    quick = [
      ["Change each month", `${diff >= 0 ? "+" : "−"}${formatCurrency(Math.abs(diff))}`, diff >= 0 ? "text-pos" : "text-neg"],
      ["Change over a year", `${diff >= 0 ? "+" : "−"}${formatCurrency(Math.abs(diff * 12))}`, diff >= 0 ? "text-pos" : "text-neg"],
    ];
  } else if (type === "investment") {
    const years = clampYears(investment.yearsToSimulate);
    quick = [
      [`Current choice after ${years} years`, formatCurrency(calculateFutureValue(0, investment.monthlySavings, rateOf(investment.currentStrategy), years))],
      [`New choice after ${years} years`, formatCurrency(calculateFutureValue(0, investment.monthlySavings, rateOf(investment.newStrategy), years))],
    ];
  } else if (loanAmount > 0 && purchase.interestRate > 0) {
    quick = [
      ["Loan amount", formatCurrency(loanAmount)],
      ["Monthly EMI", formatCurrency(calculateEMI(loanAmount, purchase.interestRate, clampYears(purchase.loanTermYears) * 12)), "text-neg"],
    ];
  }

  const simulate = (forceRefresh = false) => {
    const currentData = {
      income: totals.totalIncome,
      expenses: { fixed: totals.totalFixedExpenses, variable: totals.totalVariableExpenses },
      investments: finances?.investments || {},
      loans: finances?.loans || {},
    };
    const scenario =
      type === "career"
        ? { type: "career_change", params: { ...career, yearsToSimulate: clampYears(career.yearsToSimulate) } }
        : type === "investment"
          ? { type: "investment_strategy", params: { ...investment, yearsToSimulate: clampYears(investment.yearsToSimulate) } }
          : { type: "major_purchase", params: { ...purchase, loanTermYears: clampYears(purchase.loanTermYears) } };
    run({
      request: () => simulateScenario(currentData, scenario, { userId, forceRefresh }),
      hash: computeScenarioHash(currentData, scenario),
      userId,
    });
  };

  return (
    <div className="space-y-4">
      <ToolCard
        title="What if"
        description="Try a salary change, an investment switch or a big purchase before you make it. Quick numbers update as you type; the AI adds the wider view."
        footerNote="Returns are long-run averages, not promises."
        action={
          <Button variant="primary" onClick={() => simulate(false)} loading={result.loading} disabled={!canRun}>
            Run scenario
          </Button>
        }
      >
        <div className="space-y-5">
          <Segmented aria-label="Scenario" value={type} onChange={setType} options={TYPES} />

          {type === "career" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField label="Current monthly income" prefix="₹" value={career.currentSalary} onChange={setCareerKey("currentSalary")} />
              <NumberField label="New monthly income" prefix="₹" value={career.newSalary} onChange={setCareerKey("newSalary")} />
              <NumberField label="Years to look ahead" min={1} max={30} value={career.yearsToSimulate} onChange={setCareerKey("yearsToSimulate")} />
              <NumberField label="Yearly raise" suffix="%" min={0} max={30} value={career.annualGrowthRate} onChange={setCareerKey("annualGrowthRate")} />
            </div>
          )}

          {type === "investment" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <StrategySelect label="Where it goes now" value={investment.currentStrategy} onChange={setInvestmentKey("currentStrategy")} />
              <StrategySelect label="Where it could go" value={investment.newStrategy} onChange={setInvestmentKey("newStrategy")} />
              <NumberField label="Amount each month" prefix="₹" value={investment.monthlySavings} onChange={setInvestmentKey("monthlySavings")} />
              <NumberField label="Years to look ahead" min={1} max={30} value={investment.yearsToSimulate} onChange={setInvestmentKey("yearsToSimulate")} />
            </div>
          )}

          {type === "purchase" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="What you're buying">
                {(aria) => (
                  <Select {...aria} value={purchase.itemType} onChange={(e) => setPurchaseKey("itemType")(e.target.value)}>
                    {PURCHASES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <NumberField label="Total cost" prefix="₹" value={purchase.itemCost} onChange={setPurchaseKey("itemCost")} />
              <NumberField label="Down payment" prefix="₹" error={purchaseError} value={purchase.downPayment} onChange={setPurchaseKey("downPayment")} />
              <NumberField label="Loan term" suffix="years" min={1} max={30} value={purchase.loanTermYears} onChange={setPurchaseKey("loanTermYears")} />
              <NumberField label="Interest rate" suffix="%" min={1} max={20} step={0.1} value={purchase.interestRate} onChange={setPurchaseKey("interestRate")} />
            </div>
          )}

          {quick.length > 0 && <Quick items={quick} />}
        </div>
      </ToolCard>

      <AiPanel
        title="Scenario view"
        meta={result.generatedAt ? `Written ${result.generatedAt}` : undefined}
        loading={result.loading}
        error={result.error}
        content={result.text}
        onRefresh={result.text ? () => simulate(true) : undefined}
        onRetry={() => simulate(true)}
        empty={<p className="text-[13px] text-ink-3">Set the numbers above and select Run scenario.</p>}
      />
    </div>
  );
}
