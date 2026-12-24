import { useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import { Link } from "react-router";
import { PieChart } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { chartColors, doughnutOptions } from "@/lib/charts";
import { formatCompactINR, formatCurrency } from "@/utils/financialUtils";
import { spendingBreakdown } from "./overviewModel";
import { useThemeVersion } from "@/hooks/useThemeVersion";

// Category colours in order (five hues, then lighter tints of the first two);
// the last slot, "Everything else", is always grey.
const PALETTE = [
  { series: 0, swatch: "bg-chart-1" },
  { series: 1, swatch: "bg-chart-2" },
  { series: 2, swatch: "bg-chart-3" },
  { series: 3, swatch: "bg-chart-4" },
  { series: 5, swatch: "bg-chart-6" },
  { series: 0, alpha: "99", swatch: "bg-chart-1/60" },
  { series: 1, alpha: "99", swatch: "bg-chart-2/60" },
];
const REST = { series: 4, swatch: "bg-chart-5" };
const LIMIT = PALETTE.length;

const tint = (hex, alpha) => (alpha && /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex);

/** Spending by category: doughnut with the total in the middle and a full legend. */
export default function SpendingCard({ finances, total }) {
  const theme = useThemeVersion();
  const rows = useMemo(() => spendingBreakdown(finances, total, LIMIT), [finances, total]);
  const c = chartColors();
  const slot = (r, i) => (r.rest ? REST : PALETTE[i % LIMIT]);

  const data = {
    labels: rows.map((r) => r.label),
    datasets: [{ data: rows.map((r) => r.amount), backgroundColor: rows.map((r, i) => tint(c.series[slot(r, i).series], slot(r, i).alpha)) }],
  };

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Spending breakdown"
        description="Fixed and day-to-day costs by category"
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/analytics">Details</Link>
          </Button>
        }
      />
      <CardBody className="flex flex-1 flex-col">
        {rows.length === 0 ? (
          <EmptyState icon={PieChart} title="No spending yet" description="Add your monthly costs to see where your money goes." className="py-8" />
        ) : (
          <div className="flex flex-1 flex-col items-center gap-6 sm:flex-row sm:items-center">
            <div className="relative size-44 shrink-0">
              <Doughnut key={theme} data={data} options={doughnutOptions()} aria-label="Doughnut chart of spending by category" role="img" />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xs text-ink-3">Total a month</span>
                <span className="text-lg font-semibold tracking-[-0.01em] text-ink tabular-nums">{formatCompactINR(total)}</span>
              </div>
            </div>
            <ul className="w-full min-w-0 flex-1 divide-y divide-line">
              {rows.map((r, i) => (
                <li key={r.label} className="flex items-center gap-3 py-2 text-[13px] first:pt-0 last:pb-0">
                  <span className={`size-2 shrink-0 rounded-full ${slot(r, i).swatch}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-ink-2">{r.label}</span>
                  <span className="font-medium text-ink tabular-nums">{formatCurrency(r.amount)}</span>
                  <span className="w-10 text-right text-ink-3 tabular-nums">{Math.round(r.pct)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
