import { RefreshCw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Markdown } from "./markdown";
import { Notice, SkeletonText } from "./feedback";

/** The AI mark: use it wherever the model wrote or will write something. */
export function AiMark({ className }) {
  return (
    <span className={cn("inline-flex size-6 items-center justify-center rounded-md bg-ai-soft text-ai", className)}>
      <Sparkles className="size-3.5" aria-hidden="true" />
    </span>
  );
}

/**
 * Container for anything the model produced. Shows who wrote it, when, and
 * offers a refresh; handles loading and error states the same way everywhere.
 *
 * Props: title, meta (e.g. "Updated 2 min ago"), loading, error (string),
 * onRefresh, onRetry, content (Markdown string) or children, actions, footer.
 */
export function AiPanel({
  title = "AI summary",
  meta,
  loading,
  error,
  onRefresh,
  onRetry,
  content,
  actions,
  footer,
  empty,
  className,
  bodyClassName,
  children,
}) {
  return (
    <section className={cn("overflow-hidden rounded-lg border border-ai-line bg-surface shadow-xs", className)} aria-busy={loading || undefined}>
      <div className="flex items-center justify-between gap-3 border-b border-ai-line bg-ai-soft/60 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <AiMark />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-ink">{title}</h2>
            {meta && <p className="truncate text-xs text-ink-3">{meta}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {actions}
          {onRefresh && (
            <Button variant="ghost" size="sm" onClick={onRefresh} disabled={loading} aria-label="Regenerate">
              <RefreshCw className={cn(loading && "animate-spin")} aria-hidden="true" />
              <span className="hidden sm:inline">Regenerate</span>
            </Button>
          )}
        </div>
      </div>
      <div className={cn("px-5 py-4", bodyClassName)}>
        {loading ? (
          <SkeletonText lines={5} />
        ) : error ? (
          <Notice
            tone="error"
            title="Couldn't get an answer"
            action={
              onRetry || onRefresh ? (
                <Button size="sm" variant="secondary" onClick={onRetry || onRefresh}>
                  Try again
                </Button>
              ) : null
            }
          >
            {error}
          </Notice>
        ) : content ? (
          <Markdown>{content}</Markdown>
        ) : children ? (
          children
        ) : (
          empty || <p className="text-[13px] text-ink-3">Nothing here yet.</p>
        )}
      </div>
      {footer !== null && (
        <div className="border-t border-line px-5 py-2.5 text-xs text-ink-3">
          {footer || "Written by AI from your numbers. Check important decisions with a qualified adviser."}
        </div>
      )}
    </section>
  );
}

export default AiPanel;
