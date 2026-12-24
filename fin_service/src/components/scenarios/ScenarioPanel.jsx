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
import { useAiResult } from "@/hooks/useAiResult";
import ScenarioFields from "./ScenarioFields";
import ProjectionChart from "./ProjectionChart";
import { ResultStrip } from "./ResultStat";
import ScenarioLayout, { ViewSwitch } from "./ScenarioLayout";
import { currentDataFor, num } from "./models";

const AI_COVERS = ["Projections at 1, 5 and 10 years", "The effect on your savings and debt", "Pros and cons", "Alternatives worth a look"];

/** One what-if scenario: inputs, live results and chart, and the AI explanation. */
export default function ScenarioPanel({ scenario, finances, values, defaults, onChange, onReset }) {
  const totals = useMemo(() => aggregateFinancials(finances), [finances]);
  const errors = useMemo(() => scenario.validate?.(values) || {}, [scenario, values]);
  const result = useMemo(
    () => scenario.compute(values, { totals, hasFinances: Boolean(finances) }),
    [scenario, values, totals, finances],
  );
  const [chartKey, setChartKey] = useState(result.charts[0].key);
  const [view, setView] = useState("main");
  const chart = result.charts.find((c) => c.key === chartKey) || result.charts[0];
  const hasErrors = Object.keys(errors).length > 0;
  const changed = JSON.stringify(values) !== JSON.stringify(defaults);

  // What the AI is asked to explain: the inputs plus the figures shown here.
  const currentData = useMemo(() => currentDataFor(finances), [finances]);
  const scenarioData = useMemo(
    () => ({
      type: scenario.aiType,
      params: Object.fromEntries(
        Object.entries(values).map(([k, v]) => [k, typeof v === "string" && Number.isNaN(Number(v)) ? v : num(v)]),
      ),
      results: Object.fromEntries(result.stats.map((s) => [s.label, s.value])),
    }),
    [scenario.aiType, values, result.stats],
  );
  const hash = useMemo(() => computeScenarioHash(currentData, scenarioData), [currentData, scenarioData]);
  const run = useCallback((options) => simulateScenario(currentData, scenarioData, options), [currentData, scenarioData]);
  const ai = useAiResult({ category: "scenario", hash, run });

  const inputs = (
    <Card fill>
      <CardHeader title="Your assumptions" description={scenario.description} className="pt-4" />
      <CardBody scroll className="pt-4">
        <ScenarioFields fields={scenario.fields} values={values} errors={errors} onChange={onChange} />
      </CardBody>
      <CardFooter className="shrink-0">
        <span>Updates as you type</span>
        <Button variant="ghost" size="sm" onClick={onReset} disabled={!changed} className="-mr-2">
          <RotateCcw aria-hidden="true" />
          Reset
        </Button>
      </CardFooter>
    </Card>
  );

  const main = (
    <Card fill className={cn("overflow-hidden fit:flex-1", hasErrors && "opacity-60")}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <ViewSwitch value={view} onChange={setView} mainLabel="Projection" />
        <h2 className="text-[15px] font-semibold leading-6 text-ink max-[1399px]:fit:hidden">{chart.label}</h2>
        {result.charts.length > 1 && (
          <Segmented
            size="sm"
            value={chart.key}
            onChange={setChartKey}
            options={result.charts.map((c) => ({ value: c.key, label: c.label }))}
            aria-label="Chart"
          />
        )}
      </div>
      <CardBody className="flex flex-col pt-3 fit:min-h-0 fit:flex-1">
        <ProjectionChart chart={chart} />
      </CardBody>
      <CardFooter className="shrink-0 justify-start">{result.note}</CardFooter>
    </Card>
  );

  const renderAi = (placement) => (
    <AiPanel
      fill
      sectioned
      className="fit:flex-1"
      title="What this means"
      meta={ai.meta}
      loading={ai.loading}
      error={ai.error}
      content={ai.content}
      partial={ai.partial}
      actions={placement === "inline" && <ViewSwitch value={view} onChange={setView} mainLabel="Projection" />}
      onRefresh={ai.content ? () => ai.generate(true) : undefined}
      onRetry={() => ai.generate(Boolean(ai.content))}
      empty={
        <div className="flex flex-col items-start gap-4 py-1">
          <p className="text-sm text-ink-2">A plain-language read of these numbers, written when you ask for it.</p>
          <ul className="space-y-2 text-[13px] text-ink-2">
            {AI_COVERS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="size-1.5 shrink-0 rounded-full bg-ai" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <Button variant="ai" onClick={() => ai.generate(false)} disabled={hasErrors}>
            <Sparkles aria-hidden="true" />
            Explain this scenario
          </Button>
        </div>
      }
    />
  );

  return (
    <ScenarioLayout
      view={view}
      inputs={inputs}
      summary={<ResultStrip stats={result.stats} className={cn(hasErrors && "opacity-60")} />}
      main={main}
      renderAi={renderAi}
    />
  );
}
