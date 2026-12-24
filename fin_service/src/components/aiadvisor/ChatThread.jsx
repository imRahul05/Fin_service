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
 * in view. As the answer is written it follows the text until the question
 * reaches the top, then stays put so a long answer can be read from its start.
 * It stops following if the reader scrolls.
 */
export function ChatThread({ messages, pending, partial, onRetry, empty, className }) {
  const endRef = useRef(null);
  const lastQuestionRef = useRef(null);
  const followedTo = useRef(null);
  const last = messages[messages.length - 1];
  const lastQuestionId = [...messages].reverse().find((m) => m.role === "user")?.id;

  useLayoutEffect(() => {
    const end = endRef.current;
    const box = scrollParent(end);
    if (!box) return;
    const question = lastQuestionRef.current;
    const answering = pending ? Boolean(partial) : last?.role === "ai";
    if (answering && question) {
      if (followedTo.current !== null && Math.abs(box.scrollTop - followedTo.current) > 4) return;
      const top = question.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
      box.scrollTop = Math.min(top, box.scrollHeight - box.clientHeight);
    } else {
      box.scrollTop = box.scrollHeight;
    }
    followedTo.current = box.scrollTop;
  }, [messages.length, pending, partial, last?.role]);

  return (
    <div className={cn("space-y-6", className)} aria-live="polite" aria-busy={pending}>
      {messages.length === 0 && !pending
        ? empty
        : messages.map((message) => (
            <div key={message.id} ref={message.id === lastQuestionId ? lastQuestionRef : undefined}>
              <ChatMessage message={message} onRetry={() => onRetry(message)} />
            </div>
          ))}
      {pending && <ChatPending text={partial} />}
      <div ref={endRef} />
    </div>
  );
}
