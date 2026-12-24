import { useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import { PieChart } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import { chartColors, doughnutOptions } from "@/lib/charts";
import { formatCompactINR, formatCurrency } from "@/utils/financialUtils";
import { spendingBreakdown } from "./overviewModel";
import { useThemeVersion } from "@/hooks/useThemeVersion";

// Category colours in order (five hues, then lighter tints of the first two);
// the folded "Other (n)" row is always grey.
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

/**
 * Spending by category: doughnut with the total in the middle and the full
 * legend beside it when the card is wide enough, under it when it is not.
 * The legend scrolls inside the card on desktop.
 */
export default function SpendingView({ finances, total }) {
  const theme = useThemeVersion();
  const rows = useMemo(() => spendingBreakdown(finances, total, LIMIT), [finances, total]);
  const c = chartColors();
  const slot = (r, i) => (r.rest ? REST : PALETTE[i % LIMIT]);

  if (rows.length === 0) {
    return <EmptyState icon={PieChart} title="No spending yet" description="Add your monthly costs to see where your money goes." className="py-8" />;
  }

  const data = {
    labels: rows.map((r) => r.label),
    datasets: [{ data: rows.map((r) => r.amount), backgroundColor: rows.map((r, i) => tint(c.series[slot(r, i).series], slot(r, i).alpha)) }],
  };

  return (
    <div className="@container flex flex-col fit:min-h-0 fit:flex-1">
      <div className="flex flex-col items-center gap-4 fit:min-h-0 fit:flex-1 fit:xl:gap-3 @sm:flex-row @sm:items-center @sm:gap-5">
        <div className="relative size-40 shrink-0 fit:xl:size-32">
          <Doughnut key={theme} data={data} options={doughnutOptions()} aria-label="Doughnut chart of spending by category" role="img" />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs text-ink-3">A month</span>
            <span className="text-base font-semibold tracking-[-0.01em] text-ink tabular-nums">{formatCompactINR(total)}</span>
          </div>
        </div>
        <ul
          aria-label="Spending by category"
          className="w-full min-w-0 divide-y divide-line fit:max-h-full fit:min-h-0 fit:overflow-y-auto fit:overscroll-contain @sm:flex-1"
        >
          {rows.map((r, i) => (
            <li key={r.label} className="flex items-center gap-2.5 py-1.5 text-[13px]">
              <span className={`size-2 shrink-0 rounded-full ${slot(r, i).swatch}`} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-ink-2" title={r.names}>
                {r.label}
              </span>
              <span className="font-medium text-ink tabular-nums">{formatCurrency(r.amount)}</span>
              <span className="w-9 text-right text-xs text-ink-3 tabular-nums">{Math.round(r.pct)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
