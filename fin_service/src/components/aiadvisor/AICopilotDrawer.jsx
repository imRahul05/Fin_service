import { useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCopilot } from "@/context/CopilotContext";
import { useFinances } from "@/hooks/useFinances";
import { Sheet } from "@/components/ui/dialog";
import { ChatComposer } from "./ChatComposer";
import { ChatThread } from "./ChatThread";
import { SuggestionChips } from "./SuggestionChips";
import { MAX_QUESTION_LENGTH, useChat } from "./useChat";

const SUGGESTIONS = [
  "Old or new tax regime: which saves me more?",
  "How many months of spending does my emergency fund cover?",
  "Should I prepay my loan or raise my SIP?",
  "Where could I cut ₹5,000 a month?",
];

/**
 * The global "Ask FinSage" chat. Opened from the header (or any button) via
 * useCopilot().openCopilot(question?), which can pre-fill the question. The
 * conversation scrolls between the pinned title and the pinned message box.
 */
export default function AICopilotDrawer() {
  const { open, setOpen, draft } = useCopilot();
  const { currentUser } = useAuth();
  const { finances } = useFinances();
  const chat = useChat({ finances, userId: currentUser?.uid || "guest" });
  const [input, setInput] = useState("");
  const [seen, setSeen] = useState({ open, draft });
  const inputRef = useRef(null);

  // Opening with a question from elsewhere (header search, "Follow up") pre-fills it.
  if (open !== seen.open || draft !== seen.draft) {
    setSeen({ open, draft });
    if (open && draft) setInput(draft.slice(0, MAX_QUESTION_LENGTH));
  }

  const send = (text) => {
    if (!chat.send(text)) return false;
    setInput("");
    return true;
  };

  const clear = () => {
    chat.clear();
    setInput("");
    inputRef.current?.focus();
  };

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Ask FinSage"
      description="Answers use the numbers you've saved in FinSage."
      className="sm:max-w-[480px]"
      footer={
        <ChatComposer
          id="copilot-input"
          inputRef={inputRef}
          autoFocus
          value={input}
          onChange={setInput}
          onSend={send}
          pending={chat.pending}
          onClear={clear}
          canClear={chat.messages.length > 0}
        />
      }
    >
      <ChatThread
        className="px-5 py-5"
        messages={chat.messages}
        pending={chat.pending}
        partial={chat.partial}
        onRetry={chat.retry}
        empty={
          <div className="space-y-5 pt-2">
            <div>
              <h3 className="text-[15px] font-semibold text-ink">What would you like to know?</h3>
              <p className="mt-1 text-[13px] leading-5 text-ink-3">
                Ask about tax, saving, loans or investing. Press Enter to send, Shift and Enter for a new line.
              </p>
            </div>
            <SuggestionChips label="Suggestions" items={SUGGESTIONS} onPick={send} />
          </div>
        }
      />
    </Sheet>
  );
}
