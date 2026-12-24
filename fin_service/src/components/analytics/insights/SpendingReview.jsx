import { useCallback, useMemo } from "react";
import { Sparkles } from "lucide-react";
import { AiPanel } from "@/components/ui/ai-panel";
import { Button } from "@/components/ui/button";
import { analyzeSpendingBehavior } from "@/services/AIService";
import { computeSpendingHash } from "@/utils/aiCache";
import { useAiResult } from "@/hooks/useAiResult";

const COVERS = ["Patterns by category", "Spending that looks avoidable", "A few specific ways to save"];

/** AI review of the transaction list. Runs only when asked; a saved answer shows straight away. */
export default function SpendingReview({ transactions = [], className }) {
  const hash = useMemo(() => computeSpendingHash(transactions, ""), [transactions]);
  const run = useCallback((options) => analyzeSpendingBehavior(transactions, options), [transactions]);
  const ai = useAiResult({ category: "spending", hash, run });
  const hasTransactions = transactions.length > 0;

  return (
    <AiPanel
      fill
      sectioned
      className={className}
      title="Spending review"
      meta={ai.meta}
      loading={ai.loading}
      error={ai.error}
      content={ai.content}
      partial={ai.partial}
      onRefresh={ai.content ? () => ai.generate(true) : undefined}
      onRetry={() => ai.generate(Boolean(ai.content))}
      empty={
        <div className="flex flex-col items-start gap-4 py-1">
          <p className="text-sm text-ink-2">
            {hasTransactions
              ? `A short review of your ${transactions.length} transactions, written when you ask for it.`
              : "Add a few transactions first, then ask for a review of your spending."}
          </p>
          {hasTransactions && (
            <ul className="space-y-2 text-[13px] text-ink-2">
              {COVERS.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-ai" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          )}
          <Button variant="ai" onClick={() => ai.generate(false)} disabled={!hasTransactions}>
            <Sparkles aria-hidden="true" />
            Review my spending
          </Button>
        </div>
      }
    />
  );
}
