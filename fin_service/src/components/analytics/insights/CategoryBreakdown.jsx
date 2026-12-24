import { useMemo, useState } from "react";
import { PieChart } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, Meter } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/financialUtils";
import { formatPercent, prettyLabel, share } from "./labels";

/** Rows shown on phones before "Show all". On desktop every row shows and the list scrolls inside the card. */
const VISIBLE = 7;
const COLUMNS = "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_120px_56px]";

/** Spending by category, largest first, with amount and share of total spending. */
export default function CategoryBreakdown({ totals, scale, periodWord, className }) {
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

  const top = rows[0];

  return (
    <Card fill className={className}>
      <CardHeader
        title="Where your money goes"
        description={
          top
            ? `${top.name} is your largest cost at ${formatPercent(share(top.amount, totals.totalExpenses))} of spending.`
            : "Add your expenses to see a breakdown."
        }
        action={
          rows.length > 0 && (
            <span className="hidden text-[13px] tabular-nums text-ink-3 sm:inline">
              {rows.length} categories · {formatCurrency(totals.totalExpenses * scale)}
            </span>
          )
        }
      />
      {rows.length === 0 ? (
        <CardBody>
          <EmptyState icon={PieChart} title="No expenses yet" description="Your categories will show here once you add them." />
        </CardBody>
      ) : (
        <>
          <div className={cn("mx-5 mt-4 hidden shrink-0 gap-4 border-b border-line pb-2 text-xs text-ink-3 sm:grid", COLUMNS)}>
            <span>Category</span>
            <span className="text-right">Amount {periodWord}</span>
            <span className="text-right">Share</span>
          </div>
          <CardBody scroll className="pt-0 sm:pt-0">
            <ul className="divide-y divide-line">
              {rows.map((row, i) => {
                const pct = share(row.amount, totals.totalExpenses);
                return (
                  <li
                    key={row.key}
                    className={cn(
                      "grid items-center gap-x-4 py-2.5",
                      COLUMNS,
                      !showAll && i >= VISIBLE && "hidden fit:grid",
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-sm font-medium text-ink">{row.name}</span>
                        <span className="shrink-0 text-xs text-ink-3">{row.group}</span>
                      </div>
                      <Meter
                        value={pct}
                        tone={row.group === "Fixed" ? "accent" : "ink"}
                        className="mt-1.5"
                        label={`${row.name} share of spending`}
                      />
                    </div>
                    <div className="text-right sm:contents">
                      <span className="block text-sm font-medium tabular-nums text-ink sm:text-right">
                        {formatCurrency(row.amount * scale)}
                      </span>
                      <span className="block text-xs tabular-nums text-ink-3 sm:text-right sm:text-sm">
                        {formatPercent(pct, pct < 10 ? 1 : 0)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {rows.length > VISIBLE && (
              <Button variant="ghost" size="sm" className="mt-2 -ml-2 fit:hidden" onClick={() => setShowAll((v) => !v)}>
                {showAll ? "Show fewer" : `Show all ${rows.length} categories`}
              </Button>
            )}
          </CardBody>
        </>
      )}
    </Card>
  );
}
