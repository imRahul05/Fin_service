import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** A headline result. Like the shared Stat, but labels wrap instead of being cut off. `tone="pos"` colours a gain. */
export default function ResultStat({ label, value, hint, delta, trend, good = true, tone, className }) {
  const positive = !trend || trend === "flat" ? null : (trend === "up") === good;
  const Arrow = trend === "down" ? ArrowDownRight : ArrowUpRight;
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[13px] leading-5 text-ink-3">{label}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <p className={cn("whitespace-nowrap text-xl font-semibold leading-7 tracking-[-0.02em] tabular-nums sm:text-2xl sm:leading-8 max-[1399px]:fit:text-xl max-[1399px]:fit:leading-7", tone === "pos" ? "text-pos" : "text-ink")}>
          {value}
        </p>
        {delta && (
          <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", positive === null ? "text-ink-3" : positive ? "text-pos" : "text-neg")}>
            {positive !== null && <Arrow className="size-3.5" aria-hidden="true" />}
            {delta}
          </span>
        )}
      </div>
      {hint && <p className="mt-0.5 text-xs leading-4 text-ink-3">{hint}</p>}
    </div>
  );
}

/**
 * The headline results in one card: two across on phones and in the wide
 * three-pane layout, four across on narrower desktops.
 */
export function ResultStrip({ stats, className }) {
  return (
    <div
      className={cn(
        "grid shrink-0 grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line shadow-xs max-[1399px]:fit:grid-cols-4",
        className,
      )}
    >
      {stats.map((s) => (
        <ResultStat key={s.label} {...s} className="bg-surface px-4 py-3.5 sm:px-5" />
      ))}
    </div>
  );
}
