import { useCallback, useEffect, useMemo } from "react";
import { Link } from "react-router";
import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiPanel } from "@/components/ui/ai-panel";
import { Meter } from "@/components/ui/feedback";
import { getFinancialAdvice } from "@/services/AIService";
import { computeFinancialDataHash } from "@/utils/aiCache";
import { aggregateFinancials, formatCurrency } from "@/utils/financialUtils";
import { AnswerEmpty, FigureList, ToolCard, ToolLayout } from "./ToolCard";
import { useAiRequest } from "@/hooks/useAiRequest";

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
        request: (onText) => getFinancialAdvice(input, { userId, forceRefresh, onText }),
        hash: computeFinancialDataHash(input),
        userId,
      }),
    [run, input, userId],
  );

  useEffect(() => {
    fetchAdvice(false);
  }, [fetchAdvice]);

  const rate = Math.round(totals.savingsRate);
  const hasIncome = totals.totalIncome > 0;

  return (
    <ToolLayout>
      <ToolCard
        fill={false}
        title="Your numbers"
        description="The plan is written from what you've saved in Finances."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link to="/finance-input">Update numbers</Link>
          </Button>
        }
      >
        <div className="space-y-5">
          <FigureList
            items={[
              ["Monthly income", formatCurrency(totals.totalIncome)],
              ["Monthly spending", formatCurrency(totals.totalExpenses)],
              ["Saved each month", formatCurrency(totals.monthlySavings), totals.monthlySavings < 0 ? "text-neg" : "text-pos"],
              ["Loans outstanding", formatCurrency(totals.totalLoans)],
            ]}
          />
          {hasIncome && (
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="text-ink-3">Savings rate</span>
                <span className="font-medium tabular-nums text-ink">{rate}%</span>
              </div>
              <Meter value={Math.max(0, rate)} tone={rate < 0 ? "neg" : rate < 20 ? "warn" : "pos"} label="Savings rate" />
            </div>
          )}
        </div>
      </ToolCard>

      <AiPanel
        fill
        sectioned
        title="Your plan"
        meta={result.generatedAt ? `Written ${result.generatedAt}` : undefined}
        loading={result.loading}
        error={result.error}
        content={result.text}
        partial={result.partial}
        onRefresh={() => fetchAdvice(true)}
        empty={<AnswerEmpty icon={ListChecks} title="Your plan will appear here" />}
      />
    </ToolLayout>
  );
}
