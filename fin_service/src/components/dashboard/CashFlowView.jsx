import { Bar } from "react-chartjs-2";
import { cartesianOptions, chartColors } from "@/lib/charts";
import { formatCurrency } from "@/utils/financialUtils";
import { useThemeVersion } from "@/hooks/useThemeVersion";

const withAlpha = (hex, alpha) => (/^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex);

/** Income against spending (fixed + day-to-day, stacked) against savings, with a legend that carries the figures. */
export default function CashFlowView({ totals }) {
  const theme = useThemeVersion();
  const c = chartColors();
  const { totalIncome, totalFixedExpenses, totalVariableExpenses, monthlySavings } = totals;
  const savings = Math.max(0, monthlySavings);

  const rows = [
    { label: "Income", value: totalIncome, swatch: "bg-chart-1", color: c.series[0], at: 0 },
    { label: "Fixed costs", value: totalFixedExpenses, swatch: "bg-chart-5", color: c.series[4], at: 1 },
    { label: "Day-to-day", value: totalVariableExpenses, swatch: "bg-chart-5/50", color: withAlpha(c.series[4], "80"), at: 1 },
    { label: monthlySavings < 0 ? "Shortfall" : "Savings", value: monthlySavings, swatch: monthlySavings < 0 ? "bg-neg" : "bg-pos", color: c.pos, at: 2 },
  ];

  const data = {
    labels: ["Income", "Spending", "Savings"],
    datasets: rows.map((r) => ({
      label: r.label,
      data: [0, 1, 2].map((i) => (i === r.at ? (r.at === 2 ? savings : r.value) : null)),
      backgroundColor: r.color,
      borderRadius: 6,
      borderSkipped: false,
      maxBarThickness: 64,
      categoryPercentage: 0.7,
    })),
  };

  const base = cartesianOptions({ stacked: true });
  const options = {
    ...base,
    plugins: {
      ...base.plugins,
      tooltip: { ...base.plugins.tooltip, filter: (item) => item.raw !== null && item.raw !== undefined },
    },
  };

  return (
    <div className="flex flex-col gap-4 fit:xl:min-h-0 fit:xl:flex-1">
      {/* The chart fills whatever height the card has on desktop; fixed height on phones. */}
      <div className="relative h-52 fit:xl:h-auto fit:xl:min-h-32 fit:xl:flex-1">
        <div className="absolute inset-0">
          <Bar key={theme} data={data} options={options} aria-label="Bar chart of monthly income, spending and savings" role="img" />
        </div>
      </div>
      <dl className="grid shrink-0 grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line pt-3.5">
        {rows.map((r) => (
          <div key={r.label} className="flex min-w-0 items-start gap-2">
            <span className={`mt-1.5 size-2 shrink-0 rounded-full ${r.swatch}`} aria-hidden="true" />
            <div className="min-w-0">
              <dt className="truncate text-xs text-ink-3">{r.label}</dt>
              <dd className={`text-sm font-medium tabular-nums ${r.at === 2 ? (monthlySavings < 0 ? "text-neg" : "text-pos") : "text-ink"}`}>
                {formatCurrency(r.value)}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}
