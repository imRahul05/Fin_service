import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { AiMark } from "@/components/ui/ai-panel";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { Notice, SkeletonText } from "@/components/ui/feedback";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked (insecure origin or permissions); nothing to do.
    }
  };
  return (
    <Button variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-xs text-ink-3" onClick={copy} aria-label={copied ? "Copied" : "Copy answer"}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

function AiRow({ children }) {
  return (
    <div className="flex gap-3">
      <AiMark className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** One turn in the copilot chat: the user's question, an AI answer, an error or the pending state. */
export function ChatMessage({ message, onRetry }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-lg rounded-br-sm bg-surface-2 px-3.5 py-2.5 text-sm leading-6 text-ink">
          {message.text}
        </p>
      </div>
    );
  }
  if (message.role === "error") {
    return (
      <AiRow>
        <Notice
          tone="error"
          title="Couldn't get an answer"
          action={
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          }
        >
          {message.text}
        </Notice>
      </AiRow>
    );
  }
  return (
    <AiRow>
      <Markdown className="text-sm">{message.text}</Markdown>
      <div className="mt-1.5">
        <CopyButton text={message.text} />
      </div>
    </AiRow>
  );
}

/** The answer on its way: a placeholder, then the text so far. */
export function ChatPending({ text }) {
  if (text) {
    return (
      <AiRow>
        <Markdown className="text-sm">{text}</Markdown>
      </AiRow>
    );
  }
  return (
    <AiRow>
      <p className="sr-only" role="status">
        Writing an answer
      </p>
      <SkeletonText lines={3} className="pt-1.5" />
    </AiRow>
  );
}
