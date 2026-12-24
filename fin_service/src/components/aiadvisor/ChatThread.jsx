import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { ChatMessage, ChatPending } from "./ChatMessage";

/** The nearest ancestor that actually scrolls, or null. */
function scrollParent(el) {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

/**
 * The turns of a chat. While an answer is on its way it keeps the newest turn
 * in view; when a long answer arrives it scrolls so the question and the start
 * of the answer are at the top, instead of jumping to the end of the answer.
 */
export function ChatThread({ messages, pending, onRetry, empty, className }) {
  const endRef = useRef(null);
  const lastQuestionRef = useRef(null);
  const last = messages[messages.length - 1];
  const lastQuestionId = [...messages].reverse().find((m) => m.role === "user")?.id;

  useLayoutEffect(() => {
    const end = endRef.current;
    const box = scrollParent(end);
    if (!box) return;
    const question = lastQuestionRef.current;
    if (!pending && last?.role === "ai" && question) {
      const top = question.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
      box.scrollTop = Math.min(top, box.scrollHeight - box.clientHeight);
    } else {
      box.scrollTop = box.scrollHeight;
    }
  }, [messages.length, pending, last?.role]);

  return (
    <div className={cn("space-y-6", className)} aria-live="polite">
      {messages.length === 0 && !pending
        ? empty
        : messages.map((message) => (
            <div key={message.id} ref={message.id === lastQuestionId ? lastQuestionRef : undefined}>
              <ChatMessage message={message} onRetry={() => onRetry(message)} />
            </div>
          ))}
      {pending && <ChatPending />}
      <div ref={endRef} />
    </div>
  );
}
