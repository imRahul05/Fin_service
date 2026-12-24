import { Card, CardBody, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Meter } from "@/components/ui/feedback";
import { Stat } from "@/components/ui/stat";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/financialUtils";

function Row({ label, value, tone, strong }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-[13px]">
      <dt className={strong ? "font-medium text-ink" : "text-ink-3"}>{label}</dt>
      <dd className={cn("font-medium tabular-nums", tone || "text-ink", strong && "font-semibold")}>{value}</dd>
    </div>
  );
}

function savingsNote(rate, income) {
  if (income <= 0) return "Add your income to see your savings rate.";
  if (rate < 0) return "You are spending more than you earn.";
  if (rate < 10) return "Under 10% of income. Aim for at least 20%.";
  if (rate < 20) return "A fair start. 20% or more is a healthy target.";
  return "A healthy savings rate.";
}

/**
 * Live totals for the form, from aggregateFinancials. On desktop it is a side
 * rail whose save button always stays in view; on phones a strip sits above the form.
 */
export default function FinancialSummary({ totals, dirty, saving, onSave, onDiscard, className }) {
  const {
    totalIncome,
    totalFixedExpenses,
    totalVariableExpenses,
    totalExpenses,
    monthlySavings,
    savingsRate,
    totalInvestments,
    totalLoans,
    netWorth,
  } = totals;
  const rate = Math.round(savingsRate);
  const tone = totalIncome <= 0 ? "ink" : rate < 0 ? "neg" : rate < 20 ? "warn" : "pos";

  return (
    <Card fill className={className} aria-label="Summary">
      <CardBody scroll className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <Stat
            label="Monthly savings"
            value={<span className={monthlySavings < 0 ? "text-neg" : undefined}>{formatCurrency(monthlySavings)}</span>}
            hint={totalIncome > 0 ? `${rate}% of income` : undefined}
          />
          {dirty ? (
            <Badge tone="warn" dot>
              Unsaved
            </Badge>
          ) : (
            <Badge tone="neutral">Saved</Badge>
          )}
        </div>
        <div className="space-y-1.5">
          <Meter value={Math.max(0, rate)} tone={tone} label="Savings rate" />
          <p className="text-xs text-ink-3">{savingsNote(rate, totalIncome)}</p>
        </div>

        <dl className="border-t border-line pt-2">
          <Row label="Income" value={formatCurrency(totalIncome)} tone="text-pos" />
          <Row label="Fixed costs" value={formatCurrency(totalFixedExpenses)} />
          <Row label="Spending" value={formatCurrency(totalVariableExpenses)} />
          <Row label="Total going out" value={formatCurrency(totalExpenses)} strong />
        </dl>
        <dl className="border-t border-line pt-2">
          <Row label="Investments" value={formatCurrency(totalInvestments)} />
          <Row label="Loans owed" value={formatCurrency(totalLoans)} />
          <Row label="Net worth" value={formatCurrency(netWorth)} tone={netWorth < 0 ? "text-neg" : undefined} strong />
        </dl>
      </CardBody>
      {onSave && (
        <CardFooter className="shrink-0 flex-col items-stretch gap-1 py-4">
          <Button variant="primary" onClick={onSave} loading={saving} disabled={!dirty}>
            {saving ? "Saving" : "Save changes"}
          </Button>
          {dirty && !saving && (
            <Button variant="ghost" size="sm" onClick={onDiscard}>
              Discard changes
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  );
}

/** Four key figures in a small card, for phones. */
export function SummaryStrip({ totals, className }) {
  const { totalIncome, totalExpenses, monthlySavings, savingsRate } = totals;
  const items = [
    { label: "Income", value: formatCurrency(totalIncome) },
    { label: "Going out", value: formatCurrency(totalExpenses) },
    { label: "Savings", value: formatCurrency(monthlySavings), neg: monthlySavings < 0 },
    { label: "Savings rate", value: totalIncome > 0 ? `${Math.round(savingsRate)}%` : "–", neg: savingsRate < 0 },
  ];
  return (
    <Card className={className} aria-label="Summary">
      <dl className="grid grid-cols-2 divide-line [&>div:nth-child(odd)]:border-r [&>div:nth-child(-n+2)]:border-b [&>div]:border-line">
        {items.map((item) => (
          <div key={item.label} className="px-4 py-3">
            <dt className="text-xs text-ink-3">{item.label}</dt>
            <dd className={cn("mt-0.5 text-[15px] font-semibold tabular-nums", item.neg ? "text-neg" : "text-ink")}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
