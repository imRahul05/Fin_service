import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Notice } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/financialUtils";
import { formatPercent, prettyLabel, share } from "./labels";

function LegendRow({ swatch, label, amount, pct }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <span className="flex min-w-0 items-center gap-2.5 text-sm text-ink-2">
        <span className={cn("size-2.5 shrink-0 rounded-[3px]", swatch)} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </span>
      <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
        <span className="text-sm font-medium text-ink">{formatCurrency(amount)}</span>
        <span className="w-10 text-right text-xs text-ink-3">{formatPercent(pct)}</span>
      </span>
    </li>
  );
}

/** How income splits into fixed costs, flexible costs and savings, plus where income comes from. */
export default function CashFlowCard({ totals, scale, periodWord }) {
  const income = totals.totalIncome * scale;
  const fixed = totals.totalFixedExpenses * scale;
  const variable = totals.totalVariableExpenses * scale;
  const saved = income - fixed - variable;
  const base = Math.max(income, fixed + variable);

  const segments = [
    { key: "fixed", label: "Fixed costs", amount: fixed, swatch: "bg-accent" },
    { key: "variable", label: "Flexible spending", amount: variable, swatch: "bg-ink" },
    { key: "saved", label: "Left to save", amount: Math.max(saved, 0), swatch: "bg-pos" },
  ];

  const sources = Object.entries(totals.incomeSources || {})
    .map(([key, value]) => ({ key, name: prettyLabel(key), amount: (Number(value) || 0) * scale }))
    .filter((s) => s.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return (
    <Card>
      <CardHeader title="Income vs spending" description={`${formatCurrency(income)} coming in ${periodWord}.`} />
      <CardBody className="space-y-5 pt-4">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-3" role="img" aria-label="Split of income into fixed costs, flexible spending and savings">
          {segments.map((s) =>
            s.amount > 0 ? (
              <div key={s.key} className={cn("h-full border-r-2 border-surface last:border-r-0", s.swatch)} style={{ width: `${share(s.amount, base)}%` }} />
            ) : null,
          )}
        </div>

        <ul className="-my-2">
          {segments.map((s) => (
            <LegendRow key={s.key} swatch={s.swatch} label={s.label} amount={s.amount} pct={share(s.amount, income)} />
          ))}
        </ul>

        {saved < 0 && (
          <Notice tone="warn" title={`You spend ${formatCurrency(-saved)} more than you earn`}>
            Your largest flexible categories are the quickest place to cut.
          </Notice>
        )}

        {sources.length > 0 && (
          <div className="border-t border-line pt-4">
            <h3 className="mb-1 text-[13px] font-medium text-ink-2">Income sources</h3>
            <ul className="divide-y divide-line">
              {sources.map((s) => (
                <li key={s.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="truncate text-ink-2">{s.name}</span>
                  <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                    <span className="font-medium text-ink">{formatCurrency(s.amount)}</span>
                    <span className="w-10 text-right text-xs text-ink-3">{formatPercent(share(s.amount, income))}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
