import { useCallback, useMemo } from "react";
import { Sparkles } from "lucide-react";
import { AiPanel } from "@/components/ui/ai-panel";
import { Button } from "@/components/ui/button";
import { analyzeSpendingBehavior } from "@/services/AIService";
import { computeSpendingHash } from "@/utils/aiCache";
import { useAiResult } from "@/hooks/useAiResult";

/** AI review of the transaction list. Runs only when asked; a saved answer shows straight away. */
export default function SpendingReview({ transactions = [], className }) {
  const hash = useMemo(() => computeSpendingHash(transactions, ""), [transactions]);
  const run = useCallback((options) => analyzeSpendingBehavior(transactions, options), [transactions]);
  const ai = useAiResult({ category: "spending", hash, run });
  const hasTransactions = transactions.length > 0;

  return (
    <AiPanel
      className={className}
      title="Spending review"
      meta={ai.meta}
      loading={ai.loading}
      error={ai.error}
      content={ai.content}
      onRefresh={ai.content ? () => ai.generate(true) : undefined}
      onRetry={() => ai.generate(Boolean(ai.content))}
      empty={
        <div className="flex flex-col items-start gap-3 py-2">
          <p className="text-sm text-ink-2">
            {hasTransactions
              ? `Get a short review of your ${transactions.length} transactions: patterns by category, spending that looks avoidable and a few specific ways to save.`
              : "Add a few transactions first, then ask for a review of your spending."}
          </p>
          <Button variant="ai" onClick={() => ai.generate(false)} disabled={!hasTransactions}>
            <Sparkles aria-hidden="true" />
            Review my spending
          </Button>
        </div>
      }
    />
  );
}
