import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { formatCompactINR, formatCurrency } from "@/utils/financialUtils";
import { formatPercent } from "./labels";

/** Four headline figures for the chosen period. `scale` is 1 (month) or 12 (year). */
export default function SummaryStats({ totals, scale, periodWord }) {
  const saved = totals.monthlySavings * scale;
  const rate = totals.savingsRate;
  const items = [
    { label: `Income ${periodWord}`, value: formatCurrency(totals.totalIncome * scale), hint: "All sources, after tax" },
    {
      label: `Spending ${periodWord}`,
      value: formatCurrency(totals.totalExpenses * scale),
      hint: `${formatPercent(totals.totalIncome > 0 ? (totals.totalExpenses / totals.totalIncome) * 100 : 0)} of income`,
    },
    {
      label: saved >= 0 ? `Saved ${periodWord}` : `Overspent ${periodWord}`,
      value: formatCurrency(Math.abs(saved)),
      delta: `${formatPercent(rate)} of income`,
      trend: rate >= 20 ? "up" : rate < 0 ? "down" : "flat",
      good: true,
      hint: rate >= 20 ? "Above the 20% guide" : "The usual guide is 20% or more",
    },
    {
      label: "Debt to yearly income",
      value: formatPercent(totals.debtToIncomeRatio),
      hint: totals.totalLoans > 0 ? `${formatCompactINR(totals.totalLoans)} owed in total` : "No loans recorded",
    },
  ];

  return (
    <Card className="grid grid-cols-2 lg:grid-cols-4">
      {items.map((item, i) => (
        <Stat
          key={item.label}
          {...item}
          className={[
            "p-5",
            i % 2 === 1 && "border-l border-line",
            i >= 2 && "border-t border-line lg:border-t-0",
            i === 2 && "lg:border-l",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ))}
    </Card>
  );
}
