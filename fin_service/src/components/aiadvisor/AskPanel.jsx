import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { AiPanel } from "@/components/ui/ai-panel";
import { useCopilot } from "@/context/CopilotContext";
import { askFinancialQuestion } from "@/services/AIService";
import { computeQuestionHash } from "@/utils/aiCache";
import { ToolCard } from "./ToolCard";
import { SuggestionChips } from "./SuggestionChips";
import { useAiRequest } from "@/hooks/useAiRequest";

const MAX_LENGTH = 2000;

const EXAMPLES = [
  "Old or new tax regime: which suits me this year?",
  "How big should my emergency fund be?",
  "Should I prepay my home loan or invest the extra?",
];

/** One question, one answer. For a back-and-forth, the chat drawer takes over. */
export default function AskPanel({ finances, userId }) {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const { run, ...result } = useAiRequest("custom_question");
  const { openCopilot } = useCopilot();

  const ask = (text = question, forceRefresh = false) => {
    const q = text.trim();
    if (!q || result.loading) return;
    setQuestion(q);
    setAsked(q);
    run({
      request: () => askFinancialQuestion(q, finances, { userId, forceRefresh }),
      hash: computeQuestionHash(q, finances),
      userId,
    });
  };

  return (
    <div className="space-y-4">
      <ToolCard
        title="Ask a question"
        description="Anything about tax, saving, loans or investing. The answer uses your saved numbers."
        footerNote={`${question.length} / ${MAX_LENGTH}`}
        action={
          <Button variant="primary" onClick={() => ask()} loading={result.loading} disabled={!question.trim()}>
            Get answer
          </Button>
        }
      >
        <div className="space-y-4">
          <Field label="Your question">
            {(aria) => (
              <Textarea
                {...aria}
                value={question}
                maxLength={MAX_LENGTH}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask();
                }}
                placeholder="For example: can I afford a ₹15 lakh car loan?"
              />
            )}
          </Field>
          <SuggestionChips label="Try one of these" items={EXAMPLES} onPick={(q) => ask(q)} disabled={result.loading} />
        </div>
      </ToolCard>

      {(asked || result.loading) && (
        <AiPanel
          title="Answer"
          meta={asked}
          loading={result.loading}
          error={result.error}
          content={result.text}
          onRefresh={() => ask(asked, true)}
          actions={
            <Button variant="ghost" size="sm" aria-label="Follow up in chat" onClick={() => openCopilot(`Following up on "${asked.slice(0, 120)}": `)}>
              <MessageSquare aria-hidden="true" />
              <span className="hidden sm:inline">Follow up</span>
            </Button>
          }
        />
      )}
    </div>
  );
}
