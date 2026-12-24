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
import { AppPage } from "@/components/ui/app-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AiPanel } from "@/components/ui/ai-panel";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import PersonaSelector from "@/components/common/PersonaSelector";
import KeyFigures from "@/components/dashboard/KeyFigures";
import MoneyCard from "@/components/dashboard/MoneyCard";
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
  const [partial, setPartial] = useState({ key: "", text: "" });
  const latest = useRef("");

  const fetchAdvice = useCallback(
    (forceRefresh) => {
      if (!input) return;
      const hash = computeFinancialDataHash(input);
      latest.current = `${key}:${Date.now()}`;
      const ticket = latest.current;
      const onText = (text) => {
        if (ticket === latest.current) setPartial({ key, text });
      };
      getFinancialAdvice(input, { userId, forceRefresh, onText })
        .then((text) => ({ text: text || "", error: "", cacheInfo: getAiCacheInfo(userId, "personal_advice", hash) }))
        .catch((error) => ({ text: "", error: error?.message || "The AI service is unavailable right now.", cacheInfo: null }))
        .then((next) => {
          if (ticket !== latest.current) return; // a newer request (another profile, a regenerate) won
          setResult({ key, ...next });
          setPartial({ key: "", text: "" });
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
    partial: partial.key === key ? partial.text : "",
    error: current ? result.error : "",
    cacheInfo: current ? result.cacheInfo : null,
    loading: Boolean(input) && (!current || refreshing),
    regenerate,
  };
}

// Desktop (1280 px and wider, at least 640 px tall): figures strip on top, then
// three columns that fill the window and scroll inside: money, AI advice, and
// FinScore with next steps. Phones: one column in the order figures, advice,
// money, score, next steps (DOM order); 1024 to 1279 px: two columns.
const GRID =
  "grid gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(250px,0.7fr)_minmax(0,1fr)_305px] min-[1400px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_330px] fit:xl:min-h-0 fit:xl:flex-1 fit:xl:grid-rows-[minmax(0,1fr)]";

// The advice prompt asks for five "##" sections. Shorter names keep the
// section pills on one line in a narrow column, and the short insights list
// joins the summary as a sub-heading so the first section is a full read.
// Headings the model words differently pass through untouched.
const HEADINGS = {
  "financial summary": "## Summary",
  "key insights": "### Key insights",
  "action plan": "## Plan",
};
const CELL = { advice: "lg:col-start-2 lg:row-span-2 xl:row-span-1", money: "lg:col-start-1 lg:row-start-1", side: "lg:col-start-1 xl:col-start-3 xl:row-start-1" };

const tidyHeadings = (markdown) =>
  String(markdown || "").replace(/^##\s+(.+?)\s*$/gm, (line, heading) => HEADINGS[heading.replace(/\*\*/g, "").trim().toLowerCase()] || line);

/** "Written at 11:04 am" today, "Written on 22 Dec" before that. */
function generatedLabel(timestamp) {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toDateString() === new Date().toDateString()
    ? `Written at ${d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`
    : `Written on ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-4 fit:h-full fit:min-h-0" aria-busy="true" aria-label="Loading your overview">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-[98px] w-full shrink-0 rounded-lg" />
      <div className={GRID}>
        <Skeleton className={`h-96 rounded-lg fit:xl:h-auto ${CELL.advice}`} />
        <Skeleton className={`h-80 rounded-lg fit:xl:h-auto ${CELL.money}`} />
        <Skeleton className={`h-80 rounded-lg fit:xl:h-auto ${CELL.side}`} />
      </div>
    </div>
  );
}

function statusLine({ isGuestMode, persona, totals }) {
  if (isGuestMode && persona) {
    const city = persona.location?.split(",")[0];
    return `${persona.role}${city ? `, ${city}` : ""}`;
  }
  return totals.monthlySavings >= 0
    ? `You're keeping ${Math.round(totals.savingsRate)}% of your income each month`
    : "You're spending more than you earn each month";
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

  const personaPicker = isGuestMode ? (
    <PersonaSelector
      className="w-full sm:w-auto"
      activePersonaId={activePersonaId}
      onSelectPersona={switchPersona}
      onReset={resetSandbox}
    />
  ) : null;

  if (loading) return <OverviewSkeleton />;

  if (!model) {
    return (
      <AppPage title={title} description={monthLabel} actions={personaPicker}>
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
      </AppPage>
    );
  }

  const { totals, fin, band, parts, steps } = model;
  const buildText = (withAdvice) =>
    summaryText({ name: fullName, monthLabel, totals, fin, band, parts, steps, advice: withAdvice ? advice.text : "" });

  return (
    <AppPage
      title={title}
      description={`${monthLabel} · ${statusLine({ isGuestMode, persona: activePersona, totals })}`}
      actions={
        <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
          {personaPicker}
          <Button asChild variant="secondary">
            <Link to="/finance-input">
              <PencilLine aria-hidden="true" />
              Update numbers
            </Link>
          </Button>
          <Button variant="secondary" onClick={() => setExportOpen(true)}>
            <FileDown aria-hidden="true" />
            Export
          </Button>
        </div>
      }
    >
      <KeyFigures totals={totals} />

      <div className={GRID}>
        <AiPanel
          fill
          sectioned
          className={`@container ${CELL.advice}`}
          title="Advice for you"
          meta={advice.loading ? "Writing your advice" : advice.cacheInfo?.cached ? generatedLabel(advice.cacheInfo.timestamp) : undefined}
          loading={advice.loading}
          error={advice.error}
          onRefresh={advice.regenerate}
          content={tidyHeadings(advice.text)}
          partial={tidyHeadings(advice.partial)}
          empty={<p className="text-[13px] text-ink-3">No advice yet. Select Regenerate to ask for some.</p>}
          footer="Written by AI from your numbers. Check big decisions with a qualified adviser."
          actions={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openCopilot("Based on my overview, what should I do first?")}
              aria-label="Ask a follow-up question"
              title="Ask a follow-up question"
            >
              <MessageCircleQuestion aria-hidden="true" />
              <span className="hidden @[28rem]:inline">Ask a follow-up</span>
            </Button>
          }
        />

        <MoneyCard className={`min-h-80 fit:xl:min-h-0 ${CELL.money}`} totals={totals} finances={finances} />

        <div className={`flex flex-col gap-4 fit:xl:min-h-0 ${CELL.side}`}>
          <FinScoreCard score={fin.totalScore} band={band} parts={parts} />
          <NextSteps steps={steps} className="fit:xl:flex-1" />
        </div>
      </div>

      <ExportSummaryDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        buildText={buildText}
        hasAdvice={Boolean(advice.text)}
        fileName={`finsage-summary-${now.toISOString().slice(0, 7)}.txt`}
      />
    </AppPage>
  );
}
