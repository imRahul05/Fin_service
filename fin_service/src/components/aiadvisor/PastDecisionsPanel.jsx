import { useState } from "react";
import { History, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { AiPanel } from "@/components/ui/ai-panel";
import { getBackwardAnalysis } from "@/services/AIService";
import { computeBackwardHash } from "@/utils/aiCache";
import { AnswerEmpty, NumberField, ToolCard, ToolLayout } from "./ToolCard";
import { useAiRequest } from "@/hooks/useAiRequest";

const KINDS = [
  { value: "investment", label: "Investment" },
  { value: "property", label: "Property" },
  { value: "education", label: "Education" },
  { value: "career", label: "Career" },
  { value: "loan", label: "Loan or debt" },
  { value: "other", label: "Other" },
];
const MAX_DECISIONS = 10;
const today = () => new Date().toISOString().slice(0, 10);

let counter = 0;
const blank = () => {
  counter += 1;
  return { id: counter, type: "investment", description: "", amount: 0, date: "", outcome: "" };
};

function DecisionRow({ index, decision, onChange, onRemove, canRemove, autoFocus }) {
  const update = (key) => (value) => onChange({ ...decision, [key]: value });
  return (
    <section className="rounded-md border border-line bg-surface p-3.5" aria-label={`Decision ${index + 1}`}>
      <div className="mb-2.5 flex min-h-8 items-center justify-between gap-3">
        <h3 className="text-[13px] font-medium text-ink">Decision {index + 1}</h3>
        {canRemove && (
          <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Remove decision ${index + 1}`}>
            <Trash2 aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">
        <Field label="What you did" className="col-span-2">
          {(aria) => (
            <Textarea
              {...aria}
              autoFocus={autoFocus}
              className="min-h-16"
              rows={2}
              maxLength={500}
              value={decision.description}
              onChange={(e) => update("description")(e.target.value)}
              placeholder="For example: put ₹2 lakh into a 5-year FD instead of an index fund"
            />
          )}
        </Field>
        <Field label="Type" className="col-span-2">
          {(aria) => (
            <Select {...aria} value={decision.type} onChange={(e) => update("type")(e.target.value)}>
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <NumberField label="Amount" prefix="₹" value={decision.amount} onChange={update("amount")} />
        <Field label="When (roughly)">
          {(aria) => <Input {...aria} type="date" max={today()} value={decision.date} onChange={(e) => update("date")(e.target.value)} />}
        </Field>
      </div>
    </section>
  );
}

/** Looks back at choices already made and what else could have happened. */
export default function PastDecisionsPanel({ userId }) {
  const [decisions, setDecisions] = useState(() => [blank()]);
  // A newly added decision takes focus, which also scrolls it into view.
  const [addedId, setAddedId] = useState(null);
  const { run, ...result } = useAiRequest("backward_analysis");

  const valid = decisions
    .filter((d) => d.description.trim() && d.amount > 0)
    .map(({ type, description, amount, date, outcome }) => ({ type, description: description.trim(), amount, date, outcome }));

  const analyse = (forceRefresh = false) => {
    if (!valid.length) return;
    run({
      request: (onText) => getBackwardAnalysis(valid, { userId, forceRefresh, onText }),
      hash: computeBackwardHash(valid),
      userId,
    });
  };

  return (
    <ToolLayout>
      <ToolCard
        title="Past decisions"
        description="Describe choices you've made with money. The review looks at how they turned out and what to do next."
        footerNote={valid.length ? `${valid.length} ready to review` : "Add what you did and an amount."}
        action={
          <Button variant="primary" onClick={() => analyse(false)} loading={result.loading} disabled={!valid.length}>
            Review decisions
          </Button>
        }
      >
        <div className="space-y-3">
          {decisions.map((decision, index) => (
            <DecisionRow
              key={decision.id}
              index={index}
              decision={decision}
              canRemove={decisions.length > 1}
              autoFocus={decision.id === addedId}
              onChange={(next) => setDecisions((list) => list.map((d) => (d.id === decision.id ? next : d)))}
              onRemove={() => setDecisions((list) => list.filter((d) => d.id !== decision.id))}
            />
          ))}
          {decisions.length < MAX_DECISIONS && (
            <Button variant="secondary" size="sm" className="w-full" onClick={() => {
                const next = blank();
                setAddedId(next.id);
                setDecisions((list) => [...list, next]);
              }}>
              <Plus aria-hidden="true" />
              Add another decision
            </Button>
          )}
        </div>
      </ToolCard>

      <AiPanel
        fill
        sectioned
        title="Decision review"
        meta={result.generatedAt ? `Written ${result.generatedAt}` : undefined}
        loading={result.loading}
        error={result.error}
        content={result.text}
        partial={result.partial}
        onRefresh={result.text ? () => analyse(true) : undefined}
        onRetry={() => analyse(true)}
        empty={
          <AnswerEmpty icon={History} title="No review yet">
            Add one or more decisions with an amount, then select Review decisions.
          </AnswerEmpty>
        }
      />
    </ToolLayout>
  );
}
