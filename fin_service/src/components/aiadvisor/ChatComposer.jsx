import { useEffect, useRef } from "react";
import { ArrowUp, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MAX_QUESTION_LENGTH } from "./useChat";
import { useSpeechInput } from "./useSpeechInput";

const MAX_INPUT_HEIGHT = 160;

/**
 * The message box under a chat: grows with its text, Enter sends, Shift and
 * Enter adds a line, optional dictation. `value` / `onChange` are controlled.
 */
export function ChatComposer({ id, value, onChange, onSend, pending, onClear, canClear, autoFocus, inputRef: givenRef, className }) {
  const ownRef = useRef(null);
  const inputRef = givenRef || ownRef;
  const speech = useSpeechInput((text) => onChange((value ? `${value} ${text}` : text).slice(0, MAX_QUESTION_LENGTH)));

  // Grow the textarea with its content, up to a limit.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [value, inputRef]);

  const submit = () => {
    if (onSend(value)) inputRef.current?.focus();
  };

  return (
    <div className={cn("space-y-2", className)}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="rounded-lg border border-line-strong bg-surface shadow-xs transition-colors focus-within:border-accent focus-within:ring-3 focus-within:ring-ring"
      >
        <label htmlFor={id} className="sr-only">
          Your question
        </label>
        <textarea
          id={id}
          ref={inputRef}
          autoFocus={autoFocus}
          rows={1}
          maxLength={MAX_QUESTION_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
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
          <Button type="submit" variant="primary" size="icon-sm" disabled={!value.trim() || pending} aria-label="Send question">
            <ArrowUp aria-hidden="true" />
          </Button>
        </div>
      </form>
      <div className="flex items-center justify-between gap-3 text-xs text-ink-3">
        <p>AI can be wrong. Check big decisions with a qualified adviser.</p>
        {canClear && (
          <button type="button" onClick={onClear} className="shrink-0 rounded px-1 py-0.5 font-medium text-ink-2 hover:text-ink">
            Clear chat
          </button>
        )}
      </div>
    </div>
  );
}
