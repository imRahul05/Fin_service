import { useSearchParams, Link } from "react-router";
import { GitBranch, History, ListChecks, MessageSquare, ReceiptText, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useFinances } from "@/hooks/useFinances";
import { AppPage } from "@/components/ui/app-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ToolNav } from "@/components/aiadvisor/ToolNav";
import PlanPanel from "@/components/aiadvisor/PlanPanel";
import AskPanel from "@/components/aiadvisor/AskPanel";
import SpendingPanel from "@/components/aiadvisor/SpendingPanel";
import WhatIfPanel from "@/components/aiadvisor/WhatIfPanel";
import PastDecisionsPanel from "@/components/aiadvisor/PastDecisionsPanel";

const TOOLS = [
  { id: "plan", name: "Personal plan", short: "Plan", icon: ListChecks, Panel: PlanPanel },
  { id: "ask", name: "Ask a question", short: "Ask", icon: MessageSquare, Panel: AskPanel },
  { id: "spending", name: "Spending review", short: "Spending", icon: ReceiptText, Panel: SpendingPanel },
  { id: "what-if", name: "What if", short: "What if", icon: GitBranch, Panel: WhatIfPanel },
  { id: "past", name: "Past decisions", short: "Past decisions", icon: History, Panel: PastDecisionsPanel },
];

const NO_TRANSACTIONS = [];

function LoadingState() {
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] fit:min-h-0 fit:flex-1" aria-busy="true" aria-label="Loading the advisor">
      <Skeleton className="h-64" />
      <Skeleton className="h-80 fit:h-auto" />
    </div>
  );
}

export default function AIAdvisor() {
  const { currentUser } = useAuth();
  const { finances, transactions, loading } = useFinances();
  const [params, setParams] = useSearchParams();
  const active = TOOLS.some((t) => t.id === params.get("tool")) ? params.get("tool") : "plan";
  const userId = currentUser?.uid || "guest";
  const ready = !loading && Boolean(finances);

  const choose = (id) => setParams(id === "plan" ? {} : { tool: id }, { replace: true });

  return (
    <Tabs value={active} onValueChange={choose} className="fit:h-full">
      <AppPage
        title="Advisor"
        description="AI reviews of your plan, spending and decisions, based on the numbers you've saved."
        toolbar={ready ? <ToolNav tools={TOOLS} /> : null}
      >
        {loading ? (
          <LoadingState />
        ) : !finances ? (
          <Card>
            <EmptyState
              icon={Wallet}
              title="Add your numbers first"
              description="The advisor works from your income, spending, savings and loans. It takes about two minutes to add them."
              action={
                <Button asChild variant="primary">
                  <Link to="/finance-input">Add your finances</Link>
                </Button>
              }
            />
          </Card>
        ) : (
          // Every panel stays mounted so inputs and answers survive switching tools.
          TOOLS.map(({ id, Panel }) => (
            <TabsContent key={id} value={id} forceMount className="flex flex-col data-[state=inactive]:hidden fit:min-h-0 fit:flex-1">
              <Panel finances={finances} transactions={transactions || NO_TRANSACTIONS} userId={userId} />
            </TabsContent>
          ))
        )}
      </AppPage>
    </Tabs>
  );
}
