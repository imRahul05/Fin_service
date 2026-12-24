import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { AiMark } from "@/components/ui/ai-panel";
import { formatCurrency } from "@/utils/financialUtils";

// Illustrative figures for the landing page only; labelled as sample data.
const INCOME = 160000;
const MONTHS = [
  ["Jul", 128000],
  ["Aug", 134000],
  ["Sep", 119000],
  ["Oct", 142000],
  ["Nov", 126000],
  ["Dec", 121500],
];
const SCALE = 180000;

/** A small, static rendering of the dashboard, built from the real UI parts. */
export default function ProductPreview() {
  return (
    <div className="rounded-xl border border-line bg-surface shadow-lg" role="img" aria-label="Preview of the FinSage overview screen with sample figures">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div>
          <p className="text-sm font-semibold text-ink">Overview</p>
          <p className="text-xs text-ink-3">December 2026</p>
        </div>
        <Badge tone="outline">Sample data</Badge>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-5 px-5 pt-5 sm:grid-cols-3">
        <Stat size="sm" label="Net worth" value={formatCurrency(1842300)} delta="6.1%" trend="up" hint="Since July" />
        <Stat size="sm" label="Saved this month" value={formatCurrency(38500)} hint="24% of income" />
        <Stat size="sm" label="Spent this month" value={formatCurrency(121500)} delta="3.6%" trend="down" good={false} className="hidden sm:block" />
      </div>

      <div className="px-5 pt-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-medium text-ink">Income and spending</p>
          <div className="flex items-center gap-3 text-xs text-ink-3">
            <LegendDot className="bg-line-strong" label="Income" />
            <LegendDot className="bg-accent" label="Spending" />
          </div>
        </div>
        <div className="mt-4 grid h-32 grid-cols-6 items-end gap-3 border-b border-line sm:gap-4" aria-hidden="true">
          {MONTHS.map(([month, spent]) => (
            <div key={month} className="flex h-full items-end justify-center gap-1">
              <span className="w-2.5 rounded-t-sm bg-line-strong sm:w-3" style={{ height: `${(INCOME / SCALE) * 100}%` }} />
              <span className="w-2.5 rounded-t-sm bg-accent sm:w-3" style={{ height: `${(spent / SCALE) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-6 gap-3 text-center text-[11px] text-ink-3 sm:gap-4" aria-hidden="true">
          {MONTHS.map(([month]) => (
            <span key={month}>{month}</span>
          ))}
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start gap-3 rounded-md border border-ai-line bg-ai-soft px-3.5 py-3">
          <AiMark className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-[13px] leading-5 text-ink">
              Your emergency fund covers 4.5 months of spending. Moving {formatCurrency(20000)} of your monthly savings into it would reach 6 months by October 2027.
            </p>
            <p className="mt-1 text-xs text-ink-3">Suggestion written by AI</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendDot({ className, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-2 rounded-full ${className}`} aria-hidden="true" />
      {label}
    </span>
  );
}
