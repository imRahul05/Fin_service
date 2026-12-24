import { Link } from "react-router";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Meter } from "@/components/ui/feedback";

const BAND_METER = { pos: "pos", info: "accent", warn: "warn", neg: "neg" };
const partTone = (ratio) => (ratio >= 0.75 ? "pos" : ratio >= 0.45 ? "accent" : "warn");

/** FinScore: the number, its band and the four parts that make it up. */
export default function FinScoreCard({ score, band, parts }) {
  return (
    <Card>
      <CardHeader
        title="FinScore"
        description="Out of 1000, built from four parts"
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/analytics">How it works</Link>
          </Button>
        }
      />
      <CardBody className="space-y-5">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-[30px] font-semibold leading-9 tracking-[-0.02em] text-ink tabular-nums">{score}</span>
            <span className="text-sm text-ink-3">/ 1000</span>
            <Badge tone={band.tone} className="ml-auto self-center">
              {band.label}
            </Badge>
          </div>
          <Meter value={score / 10} tone={BAND_METER[band.tone] || "accent"} className="mt-3" label={`FinScore ${score} of 1000`} />
          <p className="mt-3 text-[13px] leading-5 text-ink-2">{band.summary}</p>
        </div>
        <ul className="space-y-4 border-t border-line pt-4">
          {parts.map((p) => (
            <li key={p.key}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="font-medium text-ink">{p.label}</span>
                <span className="shrink-0 text-ink-3 tabular-nums">
                  {p.score} <span className="text-ink-3/80">of {p.max}</span>
                </span>
              </div>
              <Meter value={(p.score / p.max) * 100} tone={partTone(p.score / p.max)} className="mt-1.5" label={`${p.label} ${p.score} of ${p.max}`} />
              <p className="mt-1.5 text-xs text-ink-3">{p.detail}</p>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
