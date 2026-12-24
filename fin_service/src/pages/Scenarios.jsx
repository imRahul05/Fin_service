import { useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Notice, Skeleton } from "@/components/ui/feedback";
import { useFinances } from "@/hooks/useFinances";
import ScenarioPanel from "@/components/scenarios/ScenarioPanel";
import TaxRegimeOptimizer from "@/components/scenarios/TaxRegimeOptimizer";
import { SCENARIOS, defaultsFor } from "@/components/scenarios/models";
import { computeDataHash } from "@/utils/aiCache";

const TABS = [...SCENARIOS.map((s) => ({ id: s.id, label: s.label })), { id: "tax", label: "Tax regime" }];

function LoadingState() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-14 w-72" />
      <Skeleton className="h-10 w-full max-w-xl" />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Skeleton className="h-[420px] rounded-lg" />
        <Skeleton className="h-[420px] rounded-lg" />
      </div>
    </div>
  );
}

export default function Scenarios() {
  const { finances, loading, error } = useFinances();
  const [tab, setTab] = useState("career");

  // Inputs for every scenario, kept while switching tabs and rebuilt when the
  // underlying numbers change (for example after switching demo persona).
  const defaults = useMemo(() => defaultsFor(finances), [finances]);
  const financesKey = useMemo(() => computeDataHash(finances || {}), [finances]);
  const [store, setStore] = useState({ source: undefined, values: {} });
  if (store.source !== defaults) setStore({ source: defaults, values: defaults });
  const values = store.source === defaults ? store.values : defaults;

  const update = (id, name, value) =>
    setStore((s) => ({ ...s, values: { ...s.values, [id]: { ...s.values[id], [name]: value } } }));
  const reset = (id) => setStore((s) => ({ ...s, values: { ...s.values, [id]: defaults[id] } }));

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader title="Scenarios" description="Try a decision before you make it and see what it does to your money." />
      {error && <Notice tone="error" title="Couldn't load your numbers">{error} Scenarios below use example figures.</Notice>}
      {!finances && !error && (
        <Notice tone="info" title="Using example figures">
          Add your income and expenses on the Finances page to base these scenarios on your own numbers.
        </Notice>
      )}

      <Tabs value={tab} onValueChange={setTab} className="space-y-5">
        <TabsList aria-label="Scenario">
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {SCENARIOS.map((s) => (
          <TabsContent key={s.id} value={s.id}>
            <ScenarioPanel
              scenario={s}
              finances={finances}
              values={values[s.id]}
              defaults={defaults[s.id]}
              onChange={(name, value) => update(s.id, name, value)}
              onReset={() => reset(s.id)}
            />
          </TabsContent>
        ))}

        <TabsContent value="tax">
          <TaxRegimeOptimizer key={financesKey} finances={finances} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
