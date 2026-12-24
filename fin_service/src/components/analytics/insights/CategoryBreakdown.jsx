import { useMemo, useState } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, Meter } from "@/components/ui/feedback";
import { formatCurrency } from "@/utils/financialUtils";
import { PieChart } from "lucide-react";
import { formatPercent, prettyLabel, share } from "./labels";

const VISIBLE = 7;

/** Spending by category, largest first, with amount and share of total spending. */
export default function CategoryBreakdown({ totals, scale, periodWord }) {
  const [showAll, setShowAll] = useState(false);

  const rows = useMemo(
    () =>
      Object.entries(totals.expenseCategories)
        .map(([key, amount]) => {
          const [group, name] = key.split(": ");
          return { key, group, name: prettyLabel(name), amount };
        })
        .sort((a, b) => b.amount - a.amount),
    [totals.expenseCategories],
  );

  const visible = showAll ? rows : rows.slice(0, VISIBLE);
  const top = rows[0];

  return (
    <Card>
      <CardHeader
        title="Where your money goes"
        description={
          top
            ? `${top.name} is your largest cost at ${formatPercent(share(top.amount, totals.totalExpenses))} of spending.`
            : "Add your expenses to see a breakdown."
        }
      />
      <CardBody className="pt-4">
        {rows.length === 0 ? (
          <EmptyState icon={PieChart} title="No expenses yet" description="Your categories will show here once you add them." />
        ) : (
          <>
            <div className="mb-2 hidden grid-cols-[minmax(0,1fr)_110px_56px] gap-4 text-xs text-ink-3 sm:grid">
              <span>Category</span>
              <span className="text-right">Amount {periodWord}</span>
              <span className="text-right">Share</span>
            </div>
            <ul className="divide-y divide-line">
              {visible.map((row) => {
                const pct = share(row.amount, totals.totalExpenses);
                return (
                  <li key={row.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3 sm:grid-cols-[minmax(0,1fr)_110px_56px]">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-sm font-medium text-ink">{row.name}</span>
                        <span className="shrink-0 text-xs text-ink-3">{row.group}</span>
                      </div>
                      <Meter value={pct} tone={row.group === "Fixed" ? "accent" : "ink"} className="mt-2" label={`${row.name} share of spending`} />
                    </div>
                    <div className="text-right sm:contents">
                      <span className="block text-sm font-medium tabular-nums text-ink sm:text-right">{formatCurrency(row.amount * scale)}</span>
                      <span className="block text-xs tabular-nums text-ink-3 sm:text-right sm:text-sm">{formatPercent(pct, pct < 10 ? 1 : 0)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {rows.length > VISIBLE && (
              <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => setShowAll((v) => !v)}>
                {showAll ? "Show fewer" : `Show all ${rows.length} categories`}
              </Button>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}
