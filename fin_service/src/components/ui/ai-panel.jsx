import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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

/** Splits Markdown into sections at each "## " heading. Text before the first heading becomes "Overview". */
// eslint-disable-next-line react-refresh/only-export-components
export function splitMarkdownSections(markdown = "") {
  const parts = [];
  let current = { title: "Overview", lines: [] };
  for (const line of String(markdown).split("\n")) {
    const match = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) {
      if (current.lines.join("").trim()) parts.push(current);
      current = { title: match[1].replace(/\*\*/g, ""), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.join("").trim()) parts.push(current);
  return parts.map((p) => ({ title: p.title, body: p.lines.join("\n").trim() }));
}

const FIT_QUERY = "(min-width: 1024px) and (min-height: 640px)";

/**
 * Shows the whole answer when it fits its panel. When it does not (or, on a
 * phone, when it is long), pill tabs for each "## " section appear above it:
 * a tap jumps to that section and the pill follows as you read.
 */
function SectionedMarkdown({ content }) {
  const sections = useMemo(() => splitMarkdownSections(content), [content]);
  const [active, setActive] = useState(0);
  const [withPills, setWithPills] = useState(false);
  const scrollRef = useRef(null);
  const sectionRefs = useRef([]);
  const shown = useRef(content);

  // A different answer starts at the top; one still being written keeps the
  // reader's place. The last line is left out because it may be half-written.
  useLayoutEffect(() => {
    const settled = shown.current.slice(0, shown.current.lastIndexOf("\n") + 1);
    shown.current = content;
    if (content.startsWith(settled)) return;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setActive(0);
  }, [content]);

  const measure = useCallback(() => {
    if (sections.length < 2) return setWithPills(false);
    const fits = window.matchMedia?.(FIT_QUERY).matches;
    const el = scrollRef.current;
    if (!fits || !el) return setWithPills(content.length > 1500);
    setWithPills(el.scrollHeight > el.clientHeight + 8);
  }, [content, sections.length]);

  // Measuring the rendered answer is DOM sync, which is what a layout effect is for.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useLayoutEffect(() => measure(), [measure]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const top = el.scrollTop + 12;
    let current = 0;
    sectionRefs.current.forEach((node, i) => {
      if (node && node.offsetTop - el.offsetTop <= top) current = i;
    });
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) current = sections.length - 1;
    setActive(current);
  };

  const jump = (i) => {
    setActive(i);
    const el = scrollRef.current;
    const node = sectionRefs.current[i];
    if (!node) return;
    if (el && el.scrollHeight > el.clientHeight) el.scrollTo({ top: node.offsetTop - el.offsetTop, behavior: "smooth" });
    else node.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex flex-col gap-3 fit:min-h-0 fit:flex-1">
      {withPills && (
        <div role="tablist" aria-label="Jump to section" className="-mx-1 flex shrink-0 gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          {sections.map((section, i) => (
            <button
              key={section.title + i}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => jump(i)}
              className={cn(
                "h-7 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors",
                i === active ? "bg-ink text-ink-inverse" : "bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink",
              )}
            >
              {section.title}
            </button>
          ))}
        </div>
      )}
      <div ref={scrollRef} onScroll={onScroll} className="relative fit:min-h-0 fit:flex-1 fit:overflow-y-auto fit:overscroll-contain">
        {sections.length < 2 ? (
          <Markdown>{content}</Markdown>
        ) : (
          sections.map((section, i) => (
            <section
              key={section.title + i}
              ref={(node) => {
                sectionRefs.current[i] = node;
              }}
              className={cn("scroll-mt-2", i > 0 && "mt-5")}
            >
              {(i > 0 || section.title !== "Overview") && (
                <h2 className="mb-1.5 text-[15px] font-semibold text-ink">{section.title}</h2>
              )}
              <Markdown>{section.body}</Markdown>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

/**
 * Container for anything the model produced. Shows who wrote it, when, and
 * offers a refresh; handles loading and error states the same way everywhere.
 *
 * Props: title, meta (e.g. "Updated 2 min ago"), loading, error (string),
 * onRefresh, onRetry, content (Markdown string) or children, actions, footer.
 * `partial` is the answer so far, shown while loading.
 * `sectioned` adds pill tabs that jump between "## " sections when the whole
 * answer does not fit, and
 * `fill` makes the panel fill its grid cell and scroll inside on desktop.
 */
export function AiPanel({
  title = "AI summary",
  meta,
  loading,
  error,
  onRefresh,
  onRetry,
  content,
  partial,
  actions,
  footer,
  empty,
  sectioned = false,
  fill = false,
  className,
  bodyClassName,
  children,
}) {
  const answer = loading ? partial : error ? "" : content;
  return (
    <section
      className={cn(
        "overflow-hidden rounded-lg border border-ai-line bg-surface shadow-xs",
        fill && "flex flex-col fit:min-h-0",
        className,
      )}
      aria-busy={loading || undefined}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-ai-line bg-ai-soft/60 px-5 py-3">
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
      <div
        className={cn(
          "px-5 py-4",
          fill && "flex flex-col fit:min-h-0 fit:flex-1",
          fill && !sectioned && "fit:overflow-y-auto fit:overscroll-contain",
          fill && sectioned && !answer && "fit:overflow-y-auto",
          bodyClassName,
        )}
      >
        {answer ? (
          sectioned ? (
            <SectionedMarkdown content={answer} />
          ) : (
            <Markdown>{answer}</Markdown>
          )
        ) : loading ? (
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
        ) : children ? (
          children
        ) : (
          empty || <p className="text-[13px] text-ink-3">Nothing here yet.</p>
        )}
      </div>
      {footer !== null && (
        <div className="shrink-0 border-t border-line px-5 py-2.5 text-xs text-ink-3">
          {footer || "Written by AI from your numbers. Check important decisions with a qualified adviser."}
        </div>
      )}
    </section>
  );
}

export default AiPanel;
