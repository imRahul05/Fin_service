import { cn } from "@/lib/utils";

const TONES = {
  neutral: "bg-surface-2 text-ink-2",
  pos: "bg-pos-soft text-pos",
  neg: "bg-neg-soft text-neg",
  warn: "bg-warn-soft text-warn",
  info: "bg-accent-soft text-accent-ink",
  ai: "bg-ai-soft text-ai",
  outline: "border border-line-strong text-ink-2",
};

/** A status chip. Pass `dot` for a coloured dot before the word. */
export function Badge({ tone = "neutral", dot = false, className, children, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium",
        TONES[tone] || TONES.neutral,
        className,
      )}
      {...props}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export default Badge;
