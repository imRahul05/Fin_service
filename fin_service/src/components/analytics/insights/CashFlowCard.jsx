import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Notice } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/financialUtils";
import { formatPercent, prettyLabel, share } from "./labels";

function AmountRow({ swatch, label, amount, pct }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex min-w-0 items-center gap-2.5 text-sm text-ink-2">
        {swatch && <span className={cn("size-2.5 shrink-0 rounded-[3px]", swatch)} aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </span>
      <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
        <span className="text-sm font-medium text-ink">{formatCurrency(amount)}</span>
        <span className="w-9 text-right text-xs text-ink-3">{formatPercent(pct)}</span>
      </span>
    </li>
  );
}

function Section({ title, children, className }) {
  return (
    <section className={cn("min-w-0", className)}>
      <h3 className="mb-1 text-[13px] font-medium text-ink-2">{title}</h3>
      {children}
    </section>
  );
}

/** How income splits into fixed costs, flexible costs and savings, plus where income comes from. */
export default function CashFlowCard({ totals, scale, periodWord, className }) {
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
    <Card fill className={className}>
      <CardHeader title="Income vs spending" description={`${formatCurrency(income)} coming in ${periodWord}.`} />
      <CardBody scroll className="@container space-y-5 pt-4">
        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-surface-3"
          role="img"
          aria-label="Split of income into fixed costs, flexible spending and savings"
        >
          {segments.map((s) =>
            s.amount > 0 ? (
              <div
                key={s.key}
                className={cn("h-full border-r-2 border-surface last:border-r-0", s.swatch)}
                style={{ width: `${share(s.amount, base)}%` }}
              />
            ) : null,
          )}
        </div>

        <div className="grid gap-x-8 gap-y-5 @md:grid-cols-2">
          <Section title="Where it goes">
            <ul className="divide-y divide-line">
              {segments.map((s) => (
                <AmountRow key={s.key} swatch={s.swatch} label={s.label} amount={s.amount} pct={share(s.amount, income)} />
              ))}
            </ul>
          </Section>

          {sources.length > 0 && (
            <Section title="Where it comes from" className="border-t border-line pt-4 @md:border-t-0 @md:pt-0">
              <ul className="divide-y divide-line">
                {sources.map((s) => (
                  <AmountRow key={s.key} label={s.name} amount={s.amount} pct={share(s.amount, income)} />
                ))}
              </ul>
            </Section>
          )}
        </div>

        {saved < 0 ? (
          <Notice tone="warn" title={`You spend ${formatCurrency(-saved)} more than you earn`}>
            Your largest flexible categories are the quickest place to cut.
          </Notice>
        ) : (
          <p className="rounded-md bg-surface-2 px-4 py-3 text-[13px] leading-5 text-ink-2">
            You keep <span className="font-medium text-ink">{formatPercent(share(saved, income))}</span> of what comes in.
            {fixed > variable
              ? " Fixed costs are your larger outgoing, so a cheaper plan or contract is the bigger lever."
              : " Flexible spending is your larger outgoing, so day-to-day choices are the bigger lever."}
          </p>
        )}
      </CardBody>
    </Card>
  );
}
