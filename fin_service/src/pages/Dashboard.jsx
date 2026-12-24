import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { FileDown, MessageCircleQuestion, PencilLine, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCopilot } from "@/context/CopilotContext";
import { useFinances } from "@/hooks/useFinances";
import { getFinancialAdvice } from "@/services/AIService";
import { computeFinancialDataHash, getAiCacheInfo } from "@/utils/aiCache";
import { aggregateFinancials } from "@/utils/financialUtils";
import { calculateFinScore } from "@/utils/finScore.utils";
import { detectSubscriptions } from "@/utils/subscriptionDetector";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AiPanel } from "@/components/ui/ai-panel";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import PersonaSelector from "@/components/common/PersonaSelector";
import KeyFigures from "@/components/dashboard/KeyFigures";
import CashFlowCard from "@/components/dashboard/CashFlowCard";
import SpendingCard from "@/components/dashboard/SpendingCard";
import FinScoreCard from "@/components/dashboard/FinScoreCard";
import NextSteps from "@/components/dashboard/NextSteps";
import ExportSummaryDialog from "@/components/dashboard/ExportSummaryDialog";
import { nextSteps, scoreBand, scoreParts, summaryText } from "@/components/dashboard/overviewModel";

function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** "Aarav Sharma" -> "Aarav"; couples such as "Vikram & Neha" keep both names. */
function firstName(name) {
  const n = String(name || "").trim();
  if (!n || n.toLowerCase() === "guest") return "";
  return n.includes("&") ? n : n.split(/\s+/)[0];
}

/** Advice from the AI service, cached per user and per set of numbers. */
function useAdvice(finances, userId) {
  const input = useMemo(() => {
    if (!finances || typeof finances !== "object") return null;
    const totals = aggregateFinancials(finances);
    return {
      income: totals.totalIncome,
      fixedExpenses: totals.totalFixedExpenses,
      variableExpenses: totals.totalVariableExpenses,
      investments: finances.investments || {},
      loans: finances.loans || {},
      goals: finances.goals || "",
    };
  }, [finances]);
  const key = input ? `${userId}:${computeFinancialDataHash(input)}` : "";

  // `result.key` says which numbers the stored answer belongs to; until it
  // matches the current key (or while regenerating) the panel shows loading.
  const [result, setResult] = useState({ key: "", text: "", error: "", cacheInfo: null });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef("");

  const fetchAdvice = useCallback(
    (forceRefresh) => {
      if (!input) return;
      const hash = computeFinancialDataHash(input);
      latest.current = `${key}:${Date.now()}`;
      const ticket = latest.current;
      getFinancialAdvice(input, { userId, forceRefresh })
        .then((text) => ({ text: text || "", error: "", cacheInfo: getAiCacheInfo(userId, "personal_advice", hash) }))
        .catch((error) => ({ text: "", error: error?.message || "The AI service is unavailable right now.", cacheInfo: null }))
        .then((next) => {
          if (ticket !== latest.current) return; // a newer request (another profile, a regenerate) won
          setResult({ key, ...next });
          setRefreshing(false);
        });
    },
    [input, key, userId],
  );

  useEffect(() => {
    fetchAdvice(false);
  }, [fetchAdvice]);

  const regenerate = () => {
    setRefreshing(true);
    fetchAdvice(true);
  };

  const current = result.key === key;
  return {
    text: current ? result.text : "",
    error: current ? result.error : "",
    cacheInfo: current ? result.cacheInfo : null,
    loading: Boolean(input) && (!current || refreshing),
    regenerate,
  };
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading your overview">
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-64" />
      </div>
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-lg" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { currentUser, isGuestMode } = useAuth();
  const { openCopilot } = useCopilot();
  const { finances, transactions = [], loading, activePersonaId, activePersona, switchPersona, resetSandbox } = useFinances();
  const [exportOpen, setExportOpen] = useState(false);

  const userId = currentUser?.uid || "guest";
  const advice = useAdvice(finances, userId);

  const model = useMemo(() => {
    if (!finances || typeof finances !== "object" || Object.keys(finances).length === 0) return null;
    const totals = aggregateFinancials(finances);
    const fin = calculateFinScore(finances);
    const subscriptions = detectSubscriptions(transactions, finances.fixedExpenses);
    return {
      totals,
      fin,
      band: scoreBand(fin.totalScore),
      parts: scoreParts(fin),
      steps: nextSteps({ finances, totals, fin, subscriptions }),
    };
  }, [finances, transactions]);

  const now = new Date();
  const monthLabel = now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const name = firstName(isGuestMode ? activePersona?.name : currentUser?.displayName);
  const fullName = isGuestMode ? activePersona?.name : currentUser?.displayName || currentUser?.email || "";
  const title = name ? `${greeting(now)}, ${name}` : greeting(now);

  if (loading) return <OverviewSkeleton />;

  if (!model) {
    return (
      <div className="space-y-6">
        <PageHeader title={title} eyebrow={monthLabel} />
        <Card>
          <EmptyState
            icon={Wallet}
            title="Add your numbers to get started"
            description="Enter your monthly income, spending, investments and loans. Your overview, FinScore and advice are worked out from them."
            action={
              <Button asChild variant="primary">
                <Link to="/finance-input">Add your finances</Link>
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const { totals, fin, band, parts, steps } = model;
  const buildText = (withAdvice) =>
    summaryText({ name: fullName, monthLabel, totals, fin, band, parts, steps, advice: withAdvice ? advice.text : "" });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={monthLabel}
        title={title}
        description={
          totals.monthlySavings >= 0
            ? `You're keeping ${Math.round(totals.savingsRate)}% of your income each month. Here's where things stand.`
            : "You're spending more than you earn each month. Here's where things stand."
        }
        actions={
          <>
            <Button asChild variant="secondary">
              <Link to="/finance-input">
                <PencilLine aria-hidden="true" />
                Update numbers
              </Link>
            </Button>
            <Button variant="secondary" onClick={() => setExportOpen(true)}>
              <FileDown aria-hidden="true" />
              Export summary
            </Button>
          </>
        }
      />

      {isGuestMode && <PersonaSelector activePersonaId={activePersonaId} onSelectPersona={switchPersona} onReset={resetSandbox} />}

      <KeyFigures totals={totals} />

      <div className="grid gap-4 lg:grid-cols-2">
        <CashFlowCard totals={totals} />
        <SpendingCard finances={finances} total={totals.totalExpenses} />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4 xl:order-2">
          <FinScoreCard score={fin.totalScore} band={band} parts={parts} />
          <NextSteps steps={steps} />
        </div>
        <AiPanel
          className="xl:order-1"
          title="Advice for you"
          meta={advice.cacheInfo?.cached ? `Generated ${advice.cacheInfo.formattedTime}` : advice.loading ? "Writing your advice" : undefined}
          loading={advice.loading}
          error={advice.error}
          onRefresh={advice.regenerate}
          content={advice.text}
          empty={<p className="text-[13px] text-ink-3">No advice yet. Select Regenerate to ask for some.</p>}
          actions={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openCopilot("Based on my overview, what should I do first?")}
              aria-label="Ask a follow-up question"
            >
              <MessageCircleQuestion aria-hidden="true" />
              <span className="hidden sm:inline">Ask a follow-up</span>
            </Button>
          }
        />
      </div>

      <ExportSummaryDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        buildText={buildText}
        hasAdvice={Boolean(advice.text)}
        fileName={`finsage-summary-${now.toISOString().slice(0, 7)}.txt`}
      />
    </div>
  );
}
