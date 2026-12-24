import { useCallback, useEffect, useMemo } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { AiPanel } from "@/components/ui/ai-panel";
import { getFinancialAdvice } from "@/services/AIService";
import { computeFinancialDataHash } from "@/utils/aiCache";
import { aggregateFinancials, formatCurrency } from "@/utils/financialUtils";
import { ToolCard } from "./ToolCard";
import { useAiRequest } from "@/hooks/useAiRequest";

function Figure({ label, value, tone }) {
  return (
    <div className="min-w-0 rounded-md bg-surface-2 px-3.5 py-3">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className={`mt-0.5 truncate text-[15px] font-semibold tabular-nums ${tone || "text-ink"}`}>{value}</dd>
    </div>
  );
}

/** Personal plan: advice on the whole profile. Loads on open (cached answers are free). */
export default function PlanPanel({ finances, userId }) {
  const totals = useMemo(() => aggregateFinancials(finances), [finances]);
  const input = useMemo(
    () => ({
      income: totals.totalIncome,
      fixedExpenses: totals.totalFixedExpenses,
      variableExpenses: totals.totalVariableExpenses,
      investments: finances?.investments || {},
      loans: finances?.loans || {},
      goals: finances?.goals || "",
    }),
    [totals, finances],
  );
  const { run, ...result } = useAiRequest("personal_advice");

  const fetchAdvice = useCallback(
    (forceRefresh) =>
      run({
        request: () => getFinancialAdvice(input, { userId, forceRefresh }),
        hash: computeFinancialDataHash(input),
        userId,
      }),
    [run, input, userId],
  );

  useEffect(() => {
    fetchAdvice(false);
  }, [fetchAdvice]);

  return (
    <div className="space-y-4">
      <ToolCard
        title="Personal plan"
        description="Advice on your whole picture: income, spending, savings and debt."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link to="/finance-input">Update numbers</Link>
          </Button>
        }
        footerNote="The plan uses the numbers saved in Finances."
      >
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Figure label="Monthly income" value={formatCurrency(totals.totalIncome)} />
          <Figure label="Monthly spending" value={formatCurrency(totals.totalExpenses)} />
          <Figure
            label="Saved each month"
            value={`${formatCurrency(totals.monthlySavings)} (${Math.round(totals.savingsRate)}%)`}
            tone={totals.monthlySavings < 0 ? "text-neg" : "text-pos"}
          />
          <Figure label="Loans outstanding" value={formatCurrency(totals.totalLoans)} />
        </dl>
      </ToolCard>

      <AiPanel
        title="Your plan"
        meta={result.generatedAt ? `Written ${result.generatedAt}` : undefined}
        loading={result.loading}
        error={result.error}
        content={result.text}
        onRefresh={() => fetchAdvice(true)}
        empty={<p className="text-[13px] text-ink-3">Your plan will appear here.</p>}
      />
    </div>
  );
}
