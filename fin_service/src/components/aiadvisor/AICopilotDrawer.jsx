import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Square } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCopilot } from "@/context/CopilotContext";
import { useFinances } from "@/hooks/useFinances";
import { askFinancialQuestion } from "@/services/AIService";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChatMessage, ChatPending } from "./ChatMessage";
import { SuggestionChips } from "./SuggestionChips";
import { useSpeechInput } from "./useSpeechInput";

const MAX_LENGTH = 2000;
const MAX_INPUT_HEIGHT = 160;

const SUGGESTIONS = [
  "Old or new tax regime: which saves me more?",
  "How many months of spending does my emergency fund cover?",
  "Should I prepay my loan or raise my SIP?",
  "Where could I cut ₹5,000 a month?",
];

/**
 * The global "Ask FinSage" chat. Opened from the header (or any button) via
 * useCopilot().openCopilot(question?), which can pre-fill the question.
 */
export default function AICopilotDrawer() {
  const { open, setOpen, draft } = useCopilot();
  const { currentUser } = useAuth();
  const { finances } = useFinances();
  const userId = currentUser?.uid || "guest";

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [seen, setSeen] = useState({ open, draft });
  const seq = useRef(0);
  const session = useRef(0);
  const inputRef = useRef(null);
  const endRef = useRef(null);

  // Opening with a question from elsewhere (header search, "Follow up") pre-fills it.
  if (open !== seen.open || draft !== seen.draft) {
    setSeen({ open, draft });
    if (open && draft) setInput(draft.slice(0, MAX_LENGTH));
  }

  const speech = useSpeechInput((text) => setInput((prev) => (prev ? `${prev} ${text}` : text).slice(0, MAX_LENGTH)));

  // Grow the textarea with its content, up to a limit.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [input, open]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, pending, open]);

  const request = async (question) => {
    const mine = session.current;
    seq.current += 1;
    const id = seq.current;
    setPending(true);
    try {
      const answer = await askFinancialQuestion(question, finances || {}, { userId });
      if (mine !== session.current) return;
      setMessages((list) => [
        ...list,
        { id: `a${id}`, role: "ai", text: answer || "I couldn't put an answer together. Try asking it another way." },
      ]);
    } catch (error) {
      if (mine !== session.current) return;
      setMessages((list) => [
        ...list,
        { id: `e${id}`, role: "error", question, text: error?.message || "Something went wrong. Please try again." },
      ]);
    } finally {
      if (mine === session.current) setPending(false);
    }
  };

  const send = (raw = input) => {
    const question = raw.trim();
    if (!question || pending) return;
    seq.current += 1;
    const id = `u${seq.current}`;
    setMessages((list) => [...list.filter((m) => m.role !== "error"), { id, role: "user", text: question }]);
    setInput("");
    request(question);
    inputRef.current?.focus();
  };

  const retry = (message) => {
    if (pending) return;
    setMessages((list) => list.filter((m) => m.id !== message.id));
    request(message.question);
  };

  const clear = () => {
    session.current += 1;
    setMessages([]);
    setPending(false);
    setInput("");
    inputRef.current?.focus();
  };

  const composer = (
    <div className="space-y-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="rounded-lg border border-line-strong bg-surface shadow-xs transition-colors focus-within:border-accent focus-within:ring-3 focus-within:ring-ring"
      >
        <label htmlFor="copilot-input" className="sr-only">
          Your question
        </label>
        <textarea
          id="copilot-input"
          ref={inputRef}
          autoFocus
          rows={1}
          maxLength={MAX_LENGTH}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={speech.listening ? "Listening…" : "Ask about your money"}
          className="block max-h-40 w-full resize-none bg-transparent px-3.5 pt-3 text-sm leading-6 text-ink outline-none placeholder:text-ink-3"
        />
        <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1">
          <div>
            {speech.supported && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={speech.toggle}
                aria-pressed={speech.listening}
                aria-label={speech.listening ? "Stop dictation" : "Dictate your question"}
                className={cn(speech.listening && "bg-neg-soft text-neg hover:bg-neg-soft hover:text-neg")}
              >
                {speech.listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
              </Button>
            )}
          </div>
          <Button type="submit" variant="primary" size="icon-sm" disabled={!input.trim() || pending} aria-label="Send question">
            <ArrowUp aria-hidden="true" />
          </Button>
        </div>
      </form>
      <div className="flex items-center justify-between gap-3 text-xs text-ink-3">
        <p>AI can be wrong. Check big decisions with a qualified adviser.</p>
        {messages.length > 0 && (
          <button type="button" onClick={clear} className="shrink-0 rounded px-1 py-0.5 font-medium text-ink-2 hover:text-ink">
            Clear chat
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={setOpen} title="Ask FinSage" description="Answers use the numbers you've saved in FinSage." footer={composer}>
      <div className="space-y-6 px-5 py-5" aria-live="polite">
        {messages.length === 0 && !pending ? (
          <div className="space-y-5 pt-2">
            <div>
              <h3 className="text-[15px] font-semibold text-ink">What would you like to know?</h3>
              <p className="mt-1 text-[13px] leading-5 text-ink-3">
                Ask about tax, saving, loans or investing. Press Enter to send, Shift and Enter for a new line.
              </p>
            </div>
            <SuggestionChips label="Suggestions" items={SUGGESTIONS} onPick={send} />
          </div>
        ) : (
          messages.map((message) => <ChatMessage key={message.id} message={message} onRetry={() => retry(message)} />)
        )}
        {pending && <ChatPending />}
        <div ref={endRef} />
      </div>
    </Sheet>
  );
}
