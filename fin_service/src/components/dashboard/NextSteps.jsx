import { Link } from "react-router";
import { AlertCircle, ArrowRight, CheckCircle2, CircleDot } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ICON = {
  neg: { Icon: AlertCircle, cls: "bg-neg-soft text-neg" },
  warn: { Icon: CircleDot, cls: "bg-warn-soft text-warn" },
  pos: { Icon: CheckCircle2, cls: "bg-pos-soft text-pos" },
};

/** A short, ordered list of things worth doing, worked out from the numbers. */
export default function NextSteps({ steps }) {
  return (
    <Card>
      <CardHeader title="Next steps" description="Worked out from your numbers, most important first" />
      <ol className="mt-3 divide-y divide-line border-t border-line">
        {steps.map((s) => {
          const { Icon, cls } = ICON[s.tone] || ICON.warn;
          return (
            <li key={s.id}>
              <Link
                to={s.to}
                className="group flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
              >
                <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full", cls)}>
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{s.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-5 text-ink-3">{s.detail}</span>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-accent">
                    {s.cta}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
