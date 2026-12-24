import { useEffect, useState } from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { ArrowRight, Check, LayoutDashboard, MessageSquareText, PieChart, Split } from "lucide-react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AskPreview, PlanPreview, TrackPreview, UnderstandPreview } from "./previews";
import { useGuestStart } from "./useGuestStart";

// eslint-disable-next-line react-refresh/only-export-components
export const SHOWCASE_TABS = [
  {
    id: "track",
    label: "Track",
    icon: LayoutDashboard,
    summary: "Everything in one view",
    title: "All your money in one view",
    body: "Add your income, fixed and variable expenses, investments and loans. FinSage adds them up into your net worth, savings rate and debt.",
    points: ["Type figures in, or add a transaction by scanning a receipt", "No bank logins, ever", "Start from a sample household and swap in your own numbers"],
    Preview: TrackPreview,
  },
  {
    id: "understand",
    label: "Understand",
    icon: PieChart,
    summary: "Where spending goes",
    title: "See where your spending goes",
    body: "Spending broken down by category and by month, so the habits worth changing are easy to spot.",
    points: ["Each month's categories side by side", "Recurring payments picked out of your transactions", "An AI spending review you can question"],
    Preview: UnderstandPreview,
  },
  {
    id: "plan",
    label: "Plan",
    icon: Split,
    summary: "What-if scenarios",
    title: "Plan with what-if scenarios",
    body: "Try a new job, a different investment, a big purchase or an early retirement, and see how your savings and timeline would change.",
    points: ["Four scenario models, charted year by year", "Compare the old and new tax regimes with your deductions", "Ask the AI to explain any result"],
    Preview: PlanPreview,
  },
  {
    id: "ask",
    label: "Ask",
    icon: MessageSquareText,
    summary: "Questions in plain words",
    title: "Ask questions in plain words",
    body: "Ask about tax, SIPs, loans or a big purchase and get an answer that starts from your own figures, always marked as written by AI.",
    points: [
      "The model gets the figures a question needs, not your name or email",
      "AI needs a signed-in account, with a daily limit of 60 requests",
      "General information, not a verdict. Check big decisions with an adviser",
    ],
    Preview: AskPreview,
  },
];

/** Vertical arrow keys on wide screens, where the tabs stack in a column; horizontal below that. */
function useWide() {
  const query = "(min-width: 1280px)";
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return wide;
}

/**
 * One section for the whole product: four tabs, each with a short description
 * beside a small working preview built from the app's own parts.
 */
export default function Showcase({ value, onValueChange }) {
  const wide = useWide();
  const [starting, startGuest] = useGuestStart();

  return (
    <section id="product" aria-labelledby="product-title" className="scroll-mt-16 border-t border-line py-12 sm:py-14">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Tabs value={value} onValueChange={onValueChange} orientation={wide ? "vertical" : "horizontal"} className="grid grid-cols-1 gap-6 xl:grid-cols-[260px_minmax(0,1fr)] xl:gap-10">
          <div>
            <p className="text-[13px] font-medium text-accent">What it does</p>
            <h2 id="product-title" className="mt-2 text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">
              Track, understand, plan, ask
            </h2>
            <p className="mt-2.5 text-[15px] leading-6 text-ink-2">Four parts of one app, built around the questions people ask about money.</p>

            <TabsPrimitive.List aria-label="What FinSage does" className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-1">
              {SHOWCASE_TABS.map(({ id, label, icon: Icon, summary }) => (
                <TabsPrimitive.Trigger
                  key={id}
                  value={id}
                  className={cn(
                    "group flex min-h-11 items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-left transition-colors",
                    "hover:bg-surface data-[state=active]:border-line-strong data-[state=active]:bg-surface data-[state=active]:shadow-xs",
                    "lg:py-3 xl:border-transparent",
                  )}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink-2 transition-colors group-data-[state=active]:bg-ink group-data-[state=active]:text-ink-inverse">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">{label}</span>
                    <span className="hidden truncate text-[13px] text-ink-3 lg:block">{summary}</span>
                  </span>
                </TabsPrimitive.Trigger>
              ))}
            </TabsPrimitive.List>
          </div>

          {SHOWCASE_TABS.map(({ id, title, body, points, Preview }) => (
            <TabsContent key={id} value={id} className="min-w-0 xl:h-full">
              <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-line bg-surface shadow-xs lg:min-h-[440px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:h-full">
                <div className="flex flex-col p-6 sm:p-8">
                  <h3 className="text-lg font-semibold tracking-[-0.01em] text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-2">{body}</p>
                  <ul className="mt-5 hidden space-y-2.5 sm:block">
                    {points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5 text-sm leading-6 text-ink-2">
                        <Check className="mt-1 size-4 shrink-0 text-ink" aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                  <Button variant="secondary" className="mt-6 self-start lg:mt-auto" onClick={startGuest} loading={starting}>
                    Try it with sample data
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex items-center border-t border-line bg-surface-2 p-4 sm:p-6 lg:border-l lg:border-t-0">
                  <Preview />
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}
