import { useMemo, useState } from "react";
import { AppPage } from "@/components/ui/app-page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Notice, Skeleton } from "@/components/ui/feedback";
import { useFinances } from "@/hooks/useFinances";
import ScenarioPanel from "@/components/scenarios/ScenarioPanel";
import TaxRegimeOptimizer from "@/components/scenarios/TaxRegimeOptimizer";
import { SCENARIOS, defaultsFor } from "@/components/scenarios/models";
import { computeDataHash } from "@/utils/aiCache";

const TABS = [...SCENARIOS.map((s) => ({ id: s.id, label: s.label })), { id: "tax", label: "Tax regime" }];

const TITLE = "Scenarios";
const DESCRIPTION = "Try a decision before you make it and see what it does to your money.";
const PANEL = "flex flex-col outline-none data-[state=inactive]:hidden fit:min-h-0 fit:flex-1";

function LoadingState() {
  return (
    <AppPage title={TITLE} description={DESCRIPTION} toolbar={<Skeleton className="h-10 w-full max-w-xl" />}>
      <div className="grid gap-4 fit:min-h-0 fit:flex-1 fit:grid-cols-[288px_minmax(0,1fr)]" aria-busy="true">
        <Skeleton className="h-[420px] rounded-lg fit:h-auto" />
        <Skeleton className="h-[420px] rounded-lg fit:h-auto" />
      </div>
    </AppPage>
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
    <Tabs value={tab} onValueChange={setTab} className="fit:h-full fit:min-h-0">
      <AppPage
        title={TITLE}
        description={DESCRIPTION}
        toolbar={
          <TabsList aria-label="Scenario" className="shrink-0">
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        }
      >
        {error && (
          <Notice tone="error" title="Couldn't load your numbers">
            {error} Scenarios below use example figures.
          </Notice>
        )}
        {!finances && !error && (
          <Notice tone="info" title="Using example figures">
            Add your income and expenses on the Finances page to base these scenarios on your own numbers.
          </Notice>
        )}

        {SCENARIOS.map((s) => (
          <TabsContent key={s.id} value={s.id} className={PANEL}>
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

        <TabsContent value="tax" className={PANEL}>
          <TaxRegimeOptimizer key={financesKey} finances={finances} />
        </TabsContent>
      </AppPage>
    </Tabs>
  );
}
