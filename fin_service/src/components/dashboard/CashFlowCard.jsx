import { Bar } from "react-chartjs-2";
import { Link } from "react-router";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cartesianOptions, chartColors } from "@/lib/charts";
import { formatCurrency } from "@/utils/financialUtils";
import { useThemeVersion } from "@/hooks/useThemeVersion";

const withAlpha = (hex, alpha) => (/^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex);

/** Income against spending (fixed + day-to-day, stacked) against savings. */
export default function CashFlowCard({ totals }) {
  const theme = useThemeVersion();
  const c = chartColors();
  const { totalIncome, totalFixedExpenses, totalVariableExpenses, monthlySavings } = totals;
  const savings = Math.max(0, monthlySavings);

  const rows = [
    { label: "Income", value: totalIncome, swatch: "bg-chart-1", color: c.series[0], at: 0 },
    { label: "Fixed costs", value: totalFixedExpenses, swatch: "bg-chart-5", color: c.series[4], at: 1 },
    { label: "Day-to-day spending", value: totalVariableExpenses, swatch: "bg-chart-5/50", color: withAlpha(c.series[4], "80"), at: 1 },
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
      maxBarThickness: 72,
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
    <Card className="flex flex-col">
      <CardHeader
        title="Cash flow"
        description="Where a month of income goes"
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/finance-input">Edit</Link>
          </Button>
        }
      />
      <CardBody className="flex flex-1 flex-col gap-5">
        <div className="h-52">
          <Bar key={theme} data={data} options={options} aria-label="Bar chart of monthly income, spending and savings" role="img" />
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4">
          {rows.map((r) => (
            <div key={r.label} className="flex min-w-0 items-start gap-2.5">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${r.swatch}`} aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-[13px] text-ink-3">{r.label}</dt>
                <dd className={`text-sm font-medium tabular-nums ${r.at === 2 ? (monthlySavings < 0 ? "text-neg" : "text-pos") : "text-ink"}`}>
                  {formatCurrency(r.value)}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}
