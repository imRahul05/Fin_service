import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/tabs";
import { AiPanel } from "@/components/ui/ai-panel";
import { EmptyState } from "@/components/ui/feedback";
import { analyzeSpendingBehavior } from "@/services/AIService";
import { computeSpendingHash } from "@/utils/aiCache";
import { formatCurrency } from "@/utils/financialUtils";
import { ToolCard } from "./ToolCard";
import { hasCachedAnswer, useAiRequest } from "@/hooks/useAiRequest";

const RANGES = [
  { value: "month", label: "1 month", months: 1 },
  { value: "quarter", label: "3 months", months: 3 },
  { value: "year", label: "12 months", months: 12 },
];

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

/**
 * Keeps the transactions inside the chosen window, counted back from the
 * newest one (so older demo data and imported history still work).
 */
function inRange(transactions, months) {
  const dated = transactions.map((t) => ({ t, d: new Date(t.date) })).filter(({ d }) => !Number.isNaN(d.getTime()));
  if (!dated.length) return { list: transactions, from: null, to: null };
  const to = new Date(Math.max(...dated.map(({ d }) => d.getTime())));
  const from = new Date(to);
  from.setMonth(from.getMonth() - months);
  const list = dated.filter(({ d }) => d > from).map(({ t }) => t);
  const first = new Date(Math.min(...list.map((t) => new Date(t.date).getTime())));
  return { list, from: first, to };
}

export default function SpendingPanel({ transactions, userId }) {
  const [range, setRange] = useState("month");
  const { run, reset, ...result } = useAiRequest("spending");
  const months = RANGES.find((r) => r.value === range).months;
  const { list, from, to } = useMemo(() => inRange(transactions, months), [transactions, months]);
  const spent = list.filter((t) => t.type === "expense").reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const hash = useMemo(() => computeSpendingHash(list, range), [list, range]);

  const analyse = (forceRefresh = false) =>
    run({
      request: () => analyzeSpendingBehavior(list, { userId, timeRange: range, forceRefresh }),
      hash,
      userId,
    });

  // Show a saved review straight away; never spend a request without a click.
  useEffect(() => {
    if (!list.length) return;
    if (hasCachedAnswer(userId, "spending", hash)) {
      run({ request: () => analyzeSpendingBehavior(list, { userId, timeRange: range }), hash, userId });
    } else {
      reset();
    }
  }, [hash, list, range, userId, run, reset]);

  if (!transactions.length) {
    return (
      <ToolCard title="Spending review" description="Patterns, repeat costs and places to save in your transactions.">
        <EmptyState
          icon={ReceiptText}
          title="No transactions yet"
          description="Add a few transactions or scan a receipt, then come back for a review."
          action={
            <Button asChild variant="secondary" size="sm">
              <Link to="/finance-input">Add transactions</Link>
            </Button>
          }
        />
      </ToolCard>
    );
  }

  return (
    <div className="space-y-4">
      <ToolCard
        title="Spending review"
        description="Patterns, repeat costs and places to save in your transactions."
        footerNote={
          from && to
            ? `${list.length} transactions, ${dateFmt.format(from)} to ${dateFmt.format(to)}`
            : `${list.length} transactions`
        }
        action={
          <Button variant="primary" onClick={() => analyse(true)} loading={result.loading} disabled={!list.length}>
            {result.text ? "Review again" : "Review spending"}
          </Button>
        }
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium text-ink-2">Period</p>
            <Segmented aria-label="Period" value={range} onChange={setRange} options={RANGES} />
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-ink-3">Spent in this period</p>
            <p className="text-lg font-semibold tabular-nums text-ink">{formatCurrency(spent)}</p>
          </div>
        </div>
      </ToolCard>

      <AiPanel
        title="Spending review"
        meta={result.generatedAt ? `Written ${result.generatedAt}` : undefined}
        loading={result.loading}
        error={result.error}
        content={result.text}
        onRefresh={result.text ? () => analyse(true) : undefined}
        onRetry={() => analyse(true)}
        empty={<p className="text-[13px] text-ink-3">Choose a period and select Review spending.</p>}
      />
    </div>
  );
}
