import { cn } from "@/lib/utils";
import { AlertTriangle, Info, CheckCircle2 } from "lucide-react";

export function Skeleton({ className, ...props }) {
  return <div className={cn("animate-pulse rounded-md bg-surface-2", className)} {...props} />;
}

/** Lines of placeholder text while something loads. */
export function SkeletonText({ lines = 4, className }) {
  return (
    <div className={cn("space-y-2.5", className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-3/5" : i % 2 ? "w-11/12" : "w-full")} />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      {Icon && (
        <span className="mb-4 flex size-11 items-center justify-center rounded-lg border border-line bg-surface-2 text-ink-2">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[13px] leading-5 text-ink-3">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

const NOTICE = {
  info: { icon: Info, cls: "bg-accent-soft text-accent-ink" },
  warn: { icon: AlertTriangle, cls: "bg-warn-soft text-warn" },
  error: { icon: AlertTriangle, cls: "bg-neg-soft text-neg" },
  success: { icon: CheckCircle2, cls: "bg-pos-soft text-pos" },
};

/** One-line message with an optional action on the right. */
export function Notice({ tone = "info", title, children, action, className }) {
  const { icon: Icon, cls } = NOTICE[tone] || NOTICE.info;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-md px-3.5 py-3 text-[13px]", cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 leading-5">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn(title && "opacity-90")}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Horizontal bar for a share of a whole (0 to 100). */
export function Meter({ value = 0, tone = "accent", className, label }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const bar = { accent: "bg-accent", pos: "bg-pos", neg: "bg-neg", warn: "bg-warn", ai: "bg-ai", ink: "bg-ink" }[tone] || "bg-accent";
  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-3", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", bar)} style={{ width: `${pct}%` }} />
    </div>
  );
}
