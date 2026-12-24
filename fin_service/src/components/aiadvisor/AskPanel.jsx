import { useRef, useState } from "react";
import { MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ChatComposer } from "./ChatComposer";
import { ChatThread } from "./ChatThread";
import { SuggestionChips } from "./SuggestionChips";
import { useChat } from "./useChat";

const EXAMPLES = [
  "Old or new tax regime: which suits me this year?",
  "How big should my emergency fund be?",
  "Should I prepay my home loan or invest the extra?",
  "Can I afford a ₹15 lakh car loan?",
];

/**
 * Ask a question: a chat that fills the page on desktop, with the
 * conversation scrolling above a message box that stays at the bottom.
 */
export default function AskPanel({ finances, userId }) {
  const chat = useChat({ finances, userId });
  const [input, setInput] = useState("");
  const inputRef = useRef(null);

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

  const column = "mx-auto w-full max-w-3xl";

  return (
    <Card fill className="fit:flex-1">
      <div className="px-4 py-5 sm:px-6 fit:min-h-0 fit:flex-1 fit:overflow-y-auto fit:overscroll-contain">
        <ChatThread
          className={column}
          messages={chat.messages}
          pending={chat.pending}
          partial={chat.partial}
          onRetry={chat.retry}
          empty={
            <div className="flex flex-col items-center py-8 text-center fit:py-14">
              <span className="mb-4 flex size-11 items-center justify-center rounded-lg bg-ai-soft text-ai">
                <MessageSquare className="size-5" aria-hidden="true" />
              </span>
              <h2 className="text-[17px] font-semibold text-ink">Ask about your money</h2>
              <p className="mt-1 max-w-md text-[13px] leading-5 text-ink-3">
                Tax, saving, loans or investing. Answers use the numbers you've saved, and you can follow up in the same chat.
              </p>
              <SuggestionChips items={EXAMPLES} onPick={send} disabled={chat.pending} className="mt-6 [&_ul]:justify-center" />
            </div>
          }
        />
      </div>
      <div className="shrink-0 border-t border-line px-4 py-3 sm:px-6">
        <ChatComposer
          id="advisor-question"
          className={column}
          inputRef={inputRef}
          value={input}
          onChange={setInput}
          onSend={send}
          pending={chat.pending}
          onClear={clear}
          canClear={chat.messages.length > 0}
        />
      </div>
    </Card>
  );
}
