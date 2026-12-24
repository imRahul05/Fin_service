import { useMemo, useState } from "react";
import { Link } from "react-router";
import { PencilLine, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Notice, Skeleton } from "@/components/ui/feedback";
import { Segmented } from "@/components/ui/tabs";
import { useFinances } from "@/hooks/useFinances";
import { aggregateFinancials } from "@/utils/financialUtils";
import SubscriptionRadar from "@/components/analytics/SubscriptionRadar";
import SummaryStats from "@/components/analytics/insights/SummaryStats";
import CategoryBreakdown from "@/components/analytics/insights/CategoryBreakdown";
import CashFlowCard from "@/components/analytics/insights/CashFlowCard";
import TransactionsCard from "@/components/analytics/insights/TransactionsCard";
import SpendingReview from "@/components/analytics/insights/SpendingReview";

const PERIODS = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

function LoadingState() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-14 w-64" />
      <Skeleton className="h-28 w-full rounded-lg" />
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-96 rounded-lg" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    </div>
  );
}

export default function Analytics() {
  const { finances, transactions, loading, error } = useFinances();
  const [period, setPeriod] = useState("month");
  const totals = useMemo(() => aggregateFinancials(finances), [finances]);

  if (loading) return <LoadingState />;

  const scale = period === "year" ? 12 : 1;
  const periodWord = period === "year" ? "a year" : "a month";
  const hasNumbers = Boolean(finances) && (totals.totalIncome > 0 || totals.totalExpenses > 0);

  const header = (
    <PageHeader
      title="Insights"
      description="Where your money goes, what you keep and the recurring costs worth a second look."
      actions={
        hasNumbers && (
          <>
            <Segmented value={period} onChange={setPeriod} options={PERIODS} aria-label="Show amounts per" />
            <Button asChild variant="secondary">
              <Link to="/finance-input">
                <PencilLine aria-hidden="true" />
                Update numbers
              </Link>
            </Button>
          </>
        )
      }
    />
  );

  if (!hasNumbers) {
    return (
      <div className="space-y-6">
        {header}
        {error && <Notice tone="error" title="Couldn't load your numbers">{error}</Notice>}
        <Card>
          <EmptyState
            icon={Wallet}
            title="Add your income and expenses"
            description="Insights are worked out from your monthly numbers. It takes about two minutes."
            action={
              <Button asChild variant="primary">
                <Link to="/finance-input">Add your numbers</Link>
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const viewProps = { totals, scale, periodWord };

  return (
    <div className="space-y-6">
      {header}
      {error && <Notice tone="error" title="Couldn't refresh your numbers">{error}</Notice>}

      <SummaryStats {...viewProps} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <CategoryBreakdown {...viewProps} />
        <CashFlowCard {...viewProps} />
      </div>

      <SubscriptionRadar transactions={transactions} fixedExpenses={finances?.fixedExpenses} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <TransactionsCard transactions={transactions} />
        <SpendingReview transactions={transactions} />
      </div>
    </div>
  );
}
