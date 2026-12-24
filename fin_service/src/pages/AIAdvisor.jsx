import { useSearchParams, Link } from "react-router";
import { GitBranch, History, ListChecks, MessageSquare, ReceiptText, Sparkles, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCopilot } from "@/context/CopilotContext";
import { useFinances } from "@/hooks/useFinances";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { ToolNav } from "@/components/aiadvisor/ToolNav";
import PlanPanel from "@/components/aiadvisor/PlanPanel";
import AskPanel from "@/components/aiadvisor/AskPanel";
import SpendingPanel from "@/components/aiadvisor/SpendingPanel";
import WhatIfPanel from "@/components/aiadvisor/WhatIfPanel";
import PastDecisionsPanel from "@/components/aiadvisor/PastDecisionsPanel";

const TOOLS = [
  { id: "plan", name: "Personal plan", short: "Plan", icon: ListChecks, summary: "Advice on your whole picture", Panel: PlanPanel },
  { id: "ask", name: "Ask a question", short: "Ask", icon: MessageSquare, summary: "One question, one answer", Panel: AskPanel },
  { id: "spending", name: "Spending review", short: "Spending", icon: ReceiptText, summary: "Patterns in your transactions", Panel: SpendingPanel },
  { id: "what-if", name: "What if", short: "What if", icon: GitBranch, summary: "Salary, investment or purchase", Panel: WhatIfPanel },
  { id: "past", name: "Past decisions", short: "Past decisions", icon: History, summary: "Review choices you've made", Panel: PastDecisionsPanel },
];

const NO_TRANSACTIONS = [];

function LoadingState() {
  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <Skeleton className="hidden h-72 lg:block" />
      <div className="space-y-4">
        <Skeleton className="h-44" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export default function AIAdvisor() {
  const { currentUser } = useAuth();
  const { finances, transactions, loading } = useFinances();
  const { openCopilot } = useCopilot();
  const [params, setParams] = useSearchParams();
  const active = TOOLS.some((t) => t.id === params.get("tool")) ? params.get("tool") : "plan";
  const userId = currentUser?.uid || "guest";

  const choose = (id) => setParams(id === "plan" ? {} : { tool: id }, { replace: true });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Advisor"
        description="AI reviews of your plan, spending and decisions, based on the numbers you've saved."
        actions={
          <Button variant="ai" className="hidden sm:inline-flex" onClick={() => openCopilot()}>
            <Sparkles aria-hidden="true" />
            Open chat
          </Button>
        }
      />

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
        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
          <ToolNav tools={TOOLS} value={active} onChange={choose} />
          {/* Every panel stays mounted so inputs and answers survive switching tools. */}
          <div className="min-w-0">
            {TOOLS.map(({ id, Panel }) => (
              <div key={id} hidden={id !== active}>
                <Panel finances={finances} transactions={transactions || NO_TRANSACTIONS} userId={userId} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
