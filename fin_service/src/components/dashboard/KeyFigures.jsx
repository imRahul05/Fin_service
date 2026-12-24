import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { cn } from "@/lib/utils";
import { formatCompactINR, formatCurrency } from "@/utils/financialUtils";

// Hairlines between cells: 2 x 2 on phones and tablets, one row on desktop.
const CELL_BORDERS = ["", "border-l", "border-t lg:border-t-0 lg:border-l", "border-t border-l lg:border-t-0"];

/** The four headline numbers in one card, split by hairlines. */
export default function KeyFigures({ totals }) {
  const { totalIncome, totalExpenses, monthlySavings, savingsRate, netWorth, totalInvestments, totalLoans } = totals;
  const spendShare = totalIncome > 0 ? Math.round((totalExpenses / totalIncome) * 100) : 0;
  const items = [
    { label: "Monthly income", value: formatCurrency(totalIncome), hint: "From all sources" },
    { label: "Monthly spending", value: formatCurrency(totalExpenses), hint: totalIncome > 0 ? `${spendShare}% of income` : "Fixed and day-to-day" },
    {
      label: "Monthly savings",
      value: formatCurrency(monthlySavings),
      delta: `${Math.round(savingsRate)}% of income`,
      trend: monthlySavings >= 0 ? "up" : "down",
      good: true,
      hint: savingsRate >= 20 ? "Above the 20% guide" : "The usual guide is 20%",
    },
    {
      label: "Net worth",
      value: formatCurrency(netWorth),
      hint: `${formatCompactINR(totalInvestments)} invested, ${formatCompactINR(totalLoans)} owed`,
    },
  ];
  return (
    <Card className="grid grid-cols-2 lg:grid-cols-4">
      {items.map(({ label, hint, ...rest }, i) => (
        <Stat key={label} label={label} {...rest} className={cn("border-line px-4 py-4 sm:px-5", CELL_BORDERS[i])}>
          {/* Hint as a child so it wraps instead of truncating on phones. */}
          <p className="mt-1 text-xs leading-4 text-ink-3">{hint}</p>
        </Stat>
      ))}
    </Card>
  );
}
