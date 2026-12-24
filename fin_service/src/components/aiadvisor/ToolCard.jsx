import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * Two panes for an advisor tool: the inputs on the left, the AI answer on the
 * right. On desktop both fill the window and scroll inside; on phones they stack.
 */
export function ToolLayout({ children, className }) {
  return (
    <div
      className={cn(
        "grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] 2xl:grid-cols-[400px_minmax(0,1fr)]",
        "fit:min-h-0 fit:flex-1 fit:grid-rows-[minmax(0,1fr)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * The inputs card of a tool. Its body scrolls inside on desktop while the
 * title and the footer with the main action stay in view. With `fill` (the
 * default) it stretches to the bottom of the window; `fill={false}` keeps its
 * natural height and only scrolls when it would not fit.
 */
export function ToolCard({ title, description, action, footerNote, fill = true, children, className }) {
  return (
    <Card fill className={cn(!fill && "lg:self-start fit:max-h-full", className)}>
      <CardHeader title={title} description={description} className={cn("shrink-0", children && "border-b border-line pb-4")} />
      {children ? <CardBody scroll>{children}</CardBody> : <div className="h-5" />}
      {action && (
        <CardFooter className="shrink-0 flex-wrap">
          <span className="min-w-0 flex-1">{footerNote}</span>
          {action}
        </CardFooter>
      )}
    </Card>
  );
}

/** The right-hand pane: an optional strip of figures above the answer panel. */
export function AnswerColumn({ children }) {
  return <div className="flex min-w-0 flex-col gap-4 fit:min-h-0">{children}</div>;
}

/** What the answer panel shows before anything has been asked. */
export function AnswerEmpty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-10 text-center fit:flex-1">
      {Icon && (
        <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-ai-soft text-ai">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <p className="max-w-sm text-[13px] leading-5 text-ink-3">{children}</p>}
    </div>
  );
}

/** Label and figure rows separated by hairlines. Items: [label, value, toneClass?]. */
export function FigureList({ items, className }) {
  return (
    <dl className={cn("divide-y divide-line", className)}>
      {items.map(([label, value, tone]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
          <dt className="min-w-0 text-[13px] text-ink-3">{label}</dt>
          <dd className={cn("shrink-0 text-[15px] font-semibold tabular-nums", tone || "text-ink")}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A row of small figure tiles, for the quick maths above an answer. Items: [label, value, toneClass?]. */
export function FigureTiles({ items, className }) {
  return (
    <dl className={cn("grid shrink-0 grid-cols-2 gap-3", className)}>
      {items.map(([label, value, tone]) => (
        <div key={label} className="min-w-0 rounded-lg border border-line bg-surface px-4 py-3 shadow-xs">
          <dt className="text-xs text-ink-3">{label}</dt>
          <dd className={cn("mt-0.5 text-lg font-semibold tabular-nums", tone || "text-ink")}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Number input with label; calls onChange with a number (empty becomes 0). */
export function NumberField({ label, hint, error, value, onChange, prefix, suffix, min = 0, max, step, className }) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(aria) => (
        <Input
          {...aria}
          type="number"
          inputMode="decimal"
          prefix={prefix}
          suffix={suffix}
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => {
            const n = Number.parseFloat(e.target.value);
            onChange(Number.isFinite(n) ? n : 0);
          }}
        />
      )}
    </Field>
  );
}
