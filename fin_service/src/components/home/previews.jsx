import { useState } from "react";
import { ScanLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { Meter } from "@/components/ui/feedback";
import { Segmented } from "@/components/ui/tabs";
import { AiPanel } from "@/components/ui/ai-panel";
import { Markdown } from "@/components/ui/markdown";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/financialUtils";
import { CAR_LOAN, CATEGORIES, EMERGENCY_FUND, ENTRIES, INCOME, MONTHS, NET_WORTH, RECURRING, SAVED, emi } from "./sampleData";

/** Small framed window used by every preview, so they read as screens of one app. */
function Frame({ title, meta, action, children, className }) {
  return (
    <div className={cn("flex w-full min-w-0 flex-col rounded-lg border border-line bg-surface shadow-sm", className)}>
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-ink">{title}</p>
          {meta && <p className="truncate text-xs text-ink-3">{meta}</p>}
        </div>
        {action ?? <Badge tone="outline">Sample data</Badge>}
      </div>
      {children}
    </div>
  );
}

const money = (n) => formatCurrency(Math.abs(n));

/* Track: what you enter adds up to your key figures. */
const ENTRY_FILTERS = [
  { value: "all", label: "All" },
  { value: "in", label: "Money in" },
  { value: "out", label: "Money out" },
];

export function TrackPreview() {
  const [filter, setFilter] = useState("all");
  const rows = ENTRIES.filter((e) => filter === "all" || (filter === "in" ? e.amount > 0 : e.amount < 0));
  return (
    <Frame title="Your finances" meta="December 2026">
      <div className="grid grid-cols-2 gap-3 border-b border-line px-4 py-3.5 sm:grid-cols-3">
        <Stat size="sm" label="Net worth" value={formatCurrency(NET_WORTH)} />
        <Stat size="sm" label="Saved" value={formatCurrency(SAVED)} hint={`${Math.round((SAVED / INCOME) * 100)}% of income`} />
        <Stat size="sm" label="Spent" value={formatCurrency(INCOME - SAVED)} className="hidden sm:block" />
      </div>
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        <p className="text-[13px] font-medium text-ink">This month</p>
        <Segmented size="sm" value={filter} onChange={setFilter} options={ENTRY_FILTERS} aria-label="Show entries" />
      </div>
      <ul className="px-4 pb-2 pt-1">
        {rows.map((e) => (
          <li key={e.label} className="flex items-center justify-between gap-3 border-b border-line py-2 text-[13px] last:border-b-0">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate text-ink">{e.label}</span>
              {e.scanned && (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-ink-3">
                  <ScanLine className="size-3.5" aria-hidden="true" />
                  Scanned
                </span>
              )}
            </span>
            <span className="flex shrink-0 items-center gap-2.5">
              <Badge className="hidden sm:inline-flex">{e.kind}</Badge>
              <span className={cn("w-24 text-right font-medium tabular-nums", e.amount > 0 ? "text-pos" : "text-ink")}>
                {e.amount > 0 ? "+" : "−"}
                {money(e.amount)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

/* Understand: spending by category, month by month. */
const MONTH_TOTALS = Object.fromEntries(MONTHS);
const MONTH_NAMES = { Oct: "October", Nov: "November", Dec: "December" };

export function UnderstandPreview() {
  const [month, setMonth] = useState("Dec");
  const total = MONTH_TOTALS[month];
  const listed = CATEGORIES[month];
  const rows = [...listed, ["Everything else", total - listed.reduce((s, [, v]) => s + v, 0)]];
  const prevKey = MONTHS[MONTHS.findIndex(([m]) => m === month) - 1][0];
  const change = ((total - MONTH_TOTALS[prevKey]) / MONTH_TOTALS[prevKey]) * 100;
  return (
    <Frame title="Where your money goes" meta={`${MONTH_NAMES[month]} 2026`}>
      <div className="flex items-end justify-between gap-3 px-4 pt-3.5">
        <Stat
          size="sm"
          label="Spent"
          value={formatCurrency(total)}
          delta={`${Math.abs(change).toFixed(1)}% vs ${prevKey}`}
          trend={change > 0 ? "up" : "down"}
          good={false}
        />
        <Segmented size="sm" value={month} onChange={setMonth} options={Object.keys(CATEGORIES)} aria-label="Month" className="mb-0.5" />
      </div>
      <ul className="space-y-2.5 px-4 pb-3 pt-3">
        {rows.map(([label, value]) => {
          const share = (value / total) * 100;
          return (
            <li key={label}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="truncate text-ink-2">{label}</span>
                <span className="shrink-0 tabular-nums text-ink">
                  {formatCurrency(value)} <span className="text-xs text-ink-3">{Math.round(share)}%</span>
                </span>
              </div>
              <Meter value={share} tone={label === "Everything else" ? "ink" : "accent"} className="mt-1" label={`${label}, ${Math.round(share)}% of spending`} />
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line px-4 py-2.5 text-xs text-ink-3">
        {RECURRING.count} recurring payments found, {formatCurrency(RECURRING.monthly)} a month
      </p>
    </Frame>
  );
}

/* Plan: a big purchase, worked out live for three loan lengths. */
const TERMS = [3, 5, 7];

export function PlanPreview() {
  const [years, setYears] = useState(5);
  const monthly = emi(CAR_LOAN.principal, CAR_LOAN.rate, years);
  const interest = monthly * years * 12 - CAR_LOAN.principal;
  const left = SAVED - monthly;
  const share = (monthly / SAVED) * 100;
  return (
    <Frame title="Big purchase: a car" meta={`${formatCurrency(CAR_LOAN.principal)} loan at ${CAR_LOAN.rate}% a year`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3.5">
        <p className="text-[13px] font-medium text-ink">Loan length</p>
        <Segmented
          size="sm"
          value={String(years)}
          onChange={(v) => setYears(Number(v))}
          options={TERMS.map((t) => ({ value: String(t), label: `${t} years` }))}
          aria-label="Loan length"
        />
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 py-4">
        <Stat size="sm" label="Monthly EMI" value={formatCurrency(monthly)} />
        <Stat size="sm" label="Total interest" value={formatCurrency(interest)} />
        <Stat size="sm" label="Still saved" value={formatCurrency(left)} hint="Each month" />
      </div>
      <div className="mx-4 mb-4 rounded-md bg-surface-2 px-3.5 py-3">
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="text-ink-2">EMI as a share of what you save now</span>
          <span className="font-medium tabular-nums text-ink">{Math.round(share)}%</span>
        </div>
        <Meter value={share} tone={share > 60 ? "warn" : "accent"} className="mt-2" label="EMI as a share of monthly savings" />
        <p className="mt-2 text-xs text-ink-3">
          You save {formatCurrency(SAVED)} a month today. A longer loan lowers the EMI but costs more interest.
        </p>
      </div>
    </Frame>
  );
}

/* Ask: sample answers, labelled as AI, that start from the figures above. */
const FIVE_YEAR_EMI = emi(CAR_LOAN.principal, CAR_LOAN.rate, 5);
const SIX_MONTHS = (INCOME - SAVED) * 6;
const QUESTIONS = [
  {
    q: "Is my emergency fund enough?",
    a: `Your emergency fund of **${formatCurrency(EMERGENCY_FUND)}** covers about 4.5 months of spending. Six months would be about ${formatCurrency(SIX_MONTHS)}.

- Moving ${formatCurrency(20000)} a month from your savings closes the gap by October 2027.
- Keep it in a savings account or a liquid fund you can reach within a day.`,
  },
  {
    q: "Can I afford a car loan?",
    a: `A ${formatCurrency(CAR_LOAN.principal)} loan over five years at ${CAR_LOAN.rate}% costs about **${formatCurrency(FIVE_YEAR_EMI)} a month**. That leaves ${formatCurrency(SAVED - FIVE_YEAR_EMI)} of the ${formatCurrency(SAVED)} you save each month.

- Finish topping up your emergency fund first, or the loan and the top-up will compete.
- A bigger down payment cuts both the EMI and the interest.`,
  },
  {
    q: "Prepay my loan or start a SIP?",
    a: `With a home loan at **8.5%**, a split usually works well:

- Keep six months of spending in your emergency fund first.
- Put part of the surplus towards prepayment. Every rupee prepaid saves 8.5% in interest.
- Invest the rest through a monthly SIP for long-term growth.`,
  },
];

export function AskPreview() {
  const [index, setIndex] = useState(0);
  const current = QUESTIONS[index];
  return (
    <AiPanel title="Ask FinSage" meta="Sample answers" className="w-full min-w-0 shadow-sm" actions={<Badge tone="outline">Sample data</Badge>}>
      <div className="mb-3.5 flex flex-wrap gap-1.5" role="group" aria-label="Sample questions">
        {QUESTIONS.map((item, i) => (
          <button
            key={item.q}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={cn(
              "h-8 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors",
              i === index ? "border-ink bg-ink text-ink-inverse" : "border-line bg-surface text-ink-2 hover:bg-surface-2 hover:text-ink",
            )}
          >
            {item.q}
          </button>
        ))}
      </div>
      <Markdown key={index}>{current.a}</Markdown>
    </AiPanel>
  );
}
