import { Link } from "react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Meter } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

const BAND_METER = { pos: "pos", info: "accent", warn: "warn", neg: "neg" };
const partTone = (ratio) => (ratio >= 0.75 ? "pos" : ratio >= 0.45 ? "accent" : "warn");

/**
 * FinScore, compact: the number and its band, one overall meter and a thin
 * meter for each of the four parts. On wide desktop windows the one-line explanations
 * move into the tooltip of each part so the card stays short.
 */
export default function FinScoreCard({ score, band, parts, className }) {
  return (
    <Card className={cn("shrink-0 p-4 sm:px-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-medium text-ink-3">FinScore</h2>
          <p className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-[28px] font-semibold leading-8 tracking-[-0.02em] text-ink tabular-nums">{score}</span>
            <span className="text-[13px] text-ink-3">/ 1000</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <Badge tone={band.tone}>{band.label}</Badge>
          <Link to="/analytics" className="rounded-sm text-xs font-medium text-accent underline-offset-4 hover:underline">
            How it works
          </Link>
        </div>
      </div>
      <Meter value={score / 10} tone={BAND_METER[band.tone] || "accent"} className="mt-2.5" label={`FinScore ${score} of 1000`} />
      <p className="mt-2.5 text-[13px] leading-5 text-ink-2 fit:xl:hidden">{band.summary}</p>
      {/* Phones: one part per row with its explanation. Desktop: a 2 x 2 grid, explanation in the tooltip. */}
      <ul className="mt-3.5 grid gap-3 border-t border-line pt-3.5 fit:xl:grid-cols-2 fit:xl:gap-x-4" aria-label="Parts of your FinScore">
        {parts.map((p) => (
          <li key={p.key} title={p.detail} className="relative min-w-0">
            <p className="text-[13px] leading-5 text-ink-2 fit:xl:whitespace-nowrap">{p.label}</p>
            <div className="mt-1 flex items-center gap-2">
              <Meter value={(p.score / p.max) * 100} tone={partTone(p.score / p.max)} className="h-1 flex-1" label={`${p.label} ${p.score} of ${p.max}`} />
              <span className="shrink-0 text-xs text-ink-3 tabular-nums">
                <span className="font-medium text-ink">{p.score}</span>/{p.max}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-3 fit:xl:sr-only">{p.detail}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
