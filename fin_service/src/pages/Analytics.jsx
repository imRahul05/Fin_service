import { useMemo, useState } from "react";
import { Link } from "react-router";
import { PencilLine, Sparkles, Wallet } from "lucide-react";
import { AppPage } from "@/components/ui/app-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Notice, Skeleton } from "@/components/ui/feedback";
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFinances } from "@/hooks/useFinances";
import { aggregateFinancials } from "@/utils/financialUtils";
import { detectSubscriptions } from "@/utils/subscriptionDetector";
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

const TITLE = "Insights";
const DESCRIPTION = "Where your money goes, what you keep and the recurring costs worth a second look.";

// Tab panels fill their column on desktop; inactive ones stay mounted (so a
// search or an AI request survives a tab switch) but are hidden.
const PANEL = "flex flex-col data-[state=inactive]:hidden fit:min-h-0 fit:flex-1";
const GRID = "grid gap-x-4 gap-y-6 fit:min-h-0 fit:flex-1 lg:grid-cols-[minmax(0,1fr)_360px] min-[1400px]:grid-cols-[minmax(0,1fr)_420px]";

function Count({ children }) {
  return <span className="rounded-full bg-surface-2 px-1.5 text-xs tabular-nums text-ink-3">{children}</span>;
}

function LoadingState() {
  return (
    <AppPage title={TITLE} description={DESCRIPTION}>
      <div className="flex flex-col gap-4 fit:min-h-0 fit:flex-1" aria-busy="true">
        <Skeleton className="h-[98px] w-full shrink-0 rounded-lg" />
        <div className={GRID}>
          <Skeleton className="h-96 rounded-lg fit:h-auto" />
          <Skeleton className="h-96 rounded-lg fit:h-auto" />
        </div>
      </div>
    </AppPage>
  );
}

export default function Analytics() {
  const { finances, transactions, loading, error } = useFinances();
  const [period, setPeriod] = useState("month");
  const totals = useMemo(() => aggregateFinancials(finances), [finances]);
  const fixedExpenses = finances?.fixedExpenses;
  const audit = useMemo(() => detectSubscriptions(transactions || [], fixedExpenses || {}), [transactions, fixedExpenses]);

  if (loading) return <LoadingState />;

  const scale = period === "year" ? 12 : 1;
  const periodWord = period === "year" ? "a year" : "a month";
  const hasNumbers = Boolean(finances) && (totals.totalIncome > 0 || totals.totalExpenses > 0);
  const txCount = (transactions || []).filter(Boolean).length;

  if (!hasNumbers) {
    return (
      <AppPage title={TITLE} description={DESCRIPTION}>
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
      </AppPage>
    );
  }

  const viewProps = { totals, scale, periodWord };
  const actions = (
    <>
      <Segmented value={period} onChange={setPeriod} options={PERIODS} aria-label="Show amounts per" />
      <Button asChild variant="secondary">
        <Link to="/finance-input">
          <PencilLine aria-hidden="true" />
          Update numbers
        </Link>
      </Button>
    </>
  );

  return (
    <AppPage title={TITLE} description={DESCRIPTION} actions={actions}>
      {error && <Notice tone="error" title="Couldn't refresh your numbers">{error}</Notice>}

      <SummaryStats {...viewProps} />

      <div className={GRID}>
        <Tabs defaultValue="categories" className="flex min-w-0 flex-col gap-3 fit:min-h-0">
          <TabsList aria-label="Spending views">
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="cashflow">Income vs spending</TabsTrigger>
            <TabsTrigger value="recurring">
              Recurring
              {audit.subscriptions.length > 0 && <Count>{audit.subscriptions.length}</Count>}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="categories" className={PANEL}>
            <CategoryBreakdown {...viewProps} className="fit:flex-1" />
          </TabsContent>
          <TabsContent value="cashflow" className={PANEL}>
            <CashFlowCard {...viewProps} className="fit:flex-1" />
          </TabsContent>
          <TabsContent value="recurring" className={PANEL}>
            <SubscriptionRadar audit={audit} className="fit:flex-1" />
          </TabsContent>
        </Tabs>

        <Tabs defaultValue="transactions" className="flex min-w-0 flex-col gap-3 fit:min-h-0">
          <TabsList aria-label="Transactions and review">
            <TabsTrigger value="transactions">
              Transactions
              {txCount > 0 && <Count>{txCount}</Count>}
            </TabsTrigger>
            <TabsTrigger value="review">
              <Sparkles className="text-ai" aria-hidden="true" />
              Spending review
            </TabsTrigger>
          </TabsList>
          <TabsContent value="transactions" forceMount className={PANEL}>
            <TransactionsCard transactions={transactions} className="fit:flex-1" />
          </TabsContent>
          <TabsContent value="review" forceMount className={PANEL}>
            <SpendingReview transactions={transactions} className="fit:flex-1" />
          </TabsContent>
        </Tabs>
      </div>
    </AppPage>
  );
}
