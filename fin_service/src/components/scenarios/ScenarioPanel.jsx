import { useCallback, useMemo, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/tabs";
import { AiPanel } from "@/components/ui/ai-panel";
import { cn } from "@/lib/utils";
import { aggregateFinancials } from "@/utils/financialUtils";
import { computeScenarioHash } from "@/utils/aiCache";
import { simulateScenario } from "@/services/AIService";
import ScenarioFields from "./ScenarioFields";
import ProjectionChart from "./ProjectionChart";
import ResultStat from "./ResultStat";
import { currentDataFor, num } from "./models";
import { useAiResult } from "@/hooks/useAiResult";

/** One what-if scenario: inputs on the left, live projection and AI explanation on the right. */
export default function ScenarioPanel({ scenario, finances, values, defaults, onChange, onReset }) {
  const totals = useMemo(() => aggregateFinancials(finances), [finances]);
  const errors = useMemo(() => scenario.validate?.(values) || {}, [scenario, values]);
  const result = useMemo(
    () => scenario.compute(values, { totals, hasFinances: Boolean(finances) }),
    [scenario, values, totals, finances],
  );
  const [chartKey, setChartKey] = useState(result.charts[0].key);
  const chart = result.charts.find((c) => c.key === chartKey) || result.charts[0];
  const hasErrors = Object.keys(errors).length > 0;
  const changed = JSON.stringify(values) !== JSON.stringify(defaults);

  // What the AI is asked to explain: the inputs plus the figures shown here.
  const currentData = useMemo(() => currentDataFor(finances), [finances]);
  const scenarioData = useMemo(
    () => ({
      type: scenario.aiType,
      params: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === "string" && Number.isNaN(Number(v)) ? v : num(v)])),
      results: Object.fromEntries(result.stats.map((s) => [s.label, s.value])),
    }),
    [scenario.aiType, values, result.stats],
  );
  const hash = useMemo(() => computeScenarioHash(currentData, scenarioData), [currentData, scenarioData]);
  const run = useCallback((options) => simulateScenario(currentData, scenarioData, options), [currentData, scenarioData]);
  const ai = useAiResult({ category: "scenario", hash, run });

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
      <Card className="lg:sticky lg:top-20">
        <CardHeader title="Your assumptions" description={scenario.description} />
        <CardBody>
          <ScenarioFields fields={scenario.fields} values={values} errors={errors} onChange={onChange} />
        </CardBody>
        <CardFooter>
          <span>Results update as you type.</span>
          <Button variant="ghost" size="sm" onClick={onReset} disabled={!changed} className="-mr-2">
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
        </CardFooter>
      </Card>

      <div className="min-w-0 space-y-4">
        <Card className={cn("overflow-hidden", hasErrors && "opacity-60")}>
          <div className="grid grid-cols-2 border-b border-line 2xl:grid-cols-4">
            {result.stats.map((s, i) => (
              <ResultStat
                key={s.label}
                {...s}
                className={cn(
                  "p-4 sm:p-5",
                  i % 2 === 1 && "border-l border-line",
                  i >= 2 && "border-t border-line 2xl:border-t-0",
                  i === 2 && "2xl:border-l",
                )}
              />
            ))}
          </div>
          <CardHeader
            className="pt-4"
            title={chart.label}
            action={
              result.charts.length > 1 && (
                <Segmented
                  size="sm"
                  value={chart.key}
                  onChange={setChartKey}
                  options={result.charts.map((c) => ({ value: c.key, label: c.label }))}
                  aria-label="Chart"
                />
              )
            }
          />
          <CardBody className="pt-3">
            <ProjectionChart chart={chart} />
          </CardBody>
          <CardFooter className="justify-start">{result.note}</CardFooter>
        </Card>

        <AiPanel
          title="What this means for you"
          meta={ai.meta}
          loading={ai.loading}
          error={ai.error}
          content={ai.content}
          onRefresh={ai.content ? () => ai.generate(true) : undefined}
          onRetry={() => ai.generate(Boolean(ai.content))}
          empty={
            <div className="flex flex-col items-start gap-3 py-1">
              <p className="text-sm text-ink-2">
                Get a plain-language read of these numbers: 1, 5 and 10 year projections, the effect on your savings and debt,
                pros and cons, and alternatives worth a look.
              </p>
              <Button variant="ai" onClick={() => ai.generate(false)} disabled={hasErrors}>
                <Sparkles aria-hidden="true" />
                Explain this scenario
              </Button>
            </div>
          }
        />
      </div>
    </div>
  );
}
