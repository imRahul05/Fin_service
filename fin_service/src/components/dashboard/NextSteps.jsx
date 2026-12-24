import { Link } from "react-router";
import { AlertCircle, ArrowRight, CheckCircle2, ChevronRight, CircleDot } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ICON = {
  neg: { Icon: AlertCircle, cls: "bg-neg-soft text-neg" },
  warn: { Icon: CircleDot, cls: "bg-warn-soft text-warn" },
  pos: { Icon: CheckCircle2, cls: "bg-pos-soft text-pos" },
};

/** A short, ordered list of things worth doing, worked out from the numbers. Scrolls inside the card on desktop. */
export default function NextSteps({ steps, className }) {
  const todo = steps.filter((s) => s.tone !== "pos").length;
  return (
    <Card fill className={className}>
      <CardHeader
        title="Next steps"
        className="shrink-0 items-center pt-4"
        action={todo > 0 ? <Badge tone="neutral">{todo} to do</Badge> : null}
      />
      <ol aria-label="Next steps, most important first" className="mt-3.5 divide-y divide-line border-t border-line fit:min-h-0 fit:flex-1 fit:overflow-y-auto fit:overscroll-contain">
        {steps.map((s) => {
          const { Icon, cls } = ICON[s.tone] || ICON.warn;
          return (
            <li key={s.id}>
              <Link
                to={s.to}
                title={s.cta}
                className="group relative flex items-start gap-3 px-5 py-3 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
              >
                <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", cls)}>
                  <Icon className="size-3" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-5 text-ink">{s.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-5 text-ink-3">{s.detail}</span>
                  {/* On desktop the whole row is the link and a chevron stands in for the label. */}
                  <span className="mt-1 inline-flex items-center gap-1 text-[13px] font-medium text-accent fit:xl:sr-only">
                    {s.cta}
                    <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </span>
                <ChevronRight
                  className="mt-0.5 hidden size-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-ink fit:xl:block"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
