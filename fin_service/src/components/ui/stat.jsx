import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A key figure. `delta` is optional text such as "+4.2%"; `trend` is
 * "up" | "down" | "flat" and `good` says whether that direction is good.
 */
export function Stat({ label, value, hint, delta, trend, good = true, size = "md", className, children }) {
  const positive = trend === "flat" ? null : (trend === "up") === good;
  const Arrow = trend === "down" ? ArrowDownRight : ArrowUpRight;
  return (
    <div className={cn("min-w-0", className)}>
      <p className="truncate text-[13px] text-ink-3">{label}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className={cn("font-semibold tracking-[-0.02em] text-ink", size === "lg" ? "text-[30px] leading-9" : size === "sm" ? "text-lg leading-7" : "text-2xl leading-8")}>
          {value}
        </p>
        {delta && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-xs font-medium",
              positive === null ? "text-ink-3" : positive ? "text-pos" : "text-neg",
            )}
          >
            {trend && trend !== "flat" && <Arrow className="size-3.5" aria-hidden="true" />}
            {delta}
          </span>
        )}
      </div>
      {hint && <p className="mt-1 truncate text-xs text-ink-3">{hint}</p>}
      {children}
    </div>
  );
}

export default Stat;
