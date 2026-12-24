import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/tabs";
import { AiPanel } from "@/components/ui/ai-panel";
import { EmptyState, Meter } from "@/components/ui/feedback";
import { analyzeSpendingBehavior } from "@/services/AIService";
import { computeSpendingHash } from "@/utils/aiCache";
import { formatCurrency } from "@/utils/financialUtils";
import { AnswerEmpty, FigureList, ToolCard, ToolLayout } from "./ToolCard";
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

/** The four categories with the most spending, largest first. */
function topCategories(list) {
  const byCategory = new Map();
  for (const t of list) {
    if (t.type !== "expense") continue;
    const key = t.category || "Other";
    byCategory.set(key, (byCategory.get(key) || 0) + (Number(t.amount) || 0));
  }
  return [...byCategory.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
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
      request: (onText) => analyzeSpendingBehavior(list, { userId, timeRange: range, forceRefresh, onText }),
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
      <ToolCard fill={false} title="Spending review" description="Patterns, repeat costs and places to save in your transactions.">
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

  const income = list.filter((t) => t.type === "income").reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const top = topCategories(list);

  return (
    <ToolLayout>
      <ToolCard
        fill={false}
        title="Spending review"
        description="Patterns, repeat costs and places to save in your transactions."
        footerNote={`${list.length} transactions`}
        action={
          <Button variant="primary" onClick={() => analyse(true)} loading={result.loading} disabled={!list.length}>
            {result.text ? "Review again" : "Review spending"}
          </Button>
        }
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium text-ink-2">Period</p>
            <Segmented aria-label="Period" value={range} onChange={setRange} options={RANGES} className="flex w-full [&>button]:flex-1" />
            {from && to && (
              <p className="text-xs text-ink-3">
                {dateFmt.format(from)} to {dateFmt.format(to)}
              </p>
            )}
          </div>
          <FigureList
            items={[
              ["Spent in this period", formatCurrency(spent)],
              ...(income > 0 ? [["Came in", formatCurrency(income), "text-pos"]] : []),
            ]}
          />
          {top.length > 0 && (
            <div className="space-y-2">
              <p className="text-[13px] font-medium text-ink-2">Biggest categories</p>
              <ul className="space-y-2">
                {top.map(([category, amount]) => (
                  <li key={category} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="min-w-0 text-ink-2">{category}</span>
                      <span className="shrink-0 tabular-nums text-ink">{formatCurrency(amount)}</span>
                    </div>
                    <Meter value={spent > 0 ? (amount / spent) * 100 : 0} tone="accent" label={`${category} share of spending`} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </ToolCard>

      <AiPanel
        fill
        sectioned
        title="Spending review"
        meta={result.generatedAt ? `Written ${result.generatedAt}` : undefined}
        loading={result.loading}
        error={result.error}
        content={result.text}
        partial={result.partial}
        onRefresh={result.text ? () => analyse(true) : undefined}
        onRetry={() => analyse(true)}
        empty={
          <AnswerEmpty icon={ReceiptText} title="No review yet">
            Choose a period and select Review spending. The review looks for patterns, repeat costs and places to save.
          </AnswerEmpty>
        }
      />
    </ToolLayout>
  );
}
