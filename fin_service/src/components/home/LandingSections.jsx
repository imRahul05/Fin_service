import { ChevronDown, HardDrive, LayoutDashboard, Lock, MessageSquareText, PieChart, ShieldCheck, Split, Tag, UserRound, Scale } from "lucide-react";
import { AiPanel } from "@/components/ui/ai-panel";
import { Markdown } from "@/components/ui/markdown";
import { cn } from "@/lib/utils";

/** Section wrapper with a consistent heading block. */
export function Section({ id, eyebrow, title, description, className, children }) {
  return (
    <section id={id} className={cn("scroll-mt-20 py-16 sm:py-20", className)} aria-labelledby={id ? `${id}-title` : undefined}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          {eyebrow && <p className="text-[13px] font-medium text-accent">{eyebrow}</p>}
          <h2 id={id ? `${id}-title` : undefined} className="mt-2 text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            {title}
          </h2>
          {description && <p className="mt-3 text-[15px] leading-7 text-ink-2">{description}</p>}
        </div>
        <div className="mt-10 sm:mt-12">{children}</div>
      </div>
    </section>
  );
}

const FEATURES = [
  {
    icon: LayoutDashboard,
    title: "All your money in one view",
    body: "Income, fixed and variable expenses, investments and loans add up to your net worth, savings rate and debt in one place.",
  },
  {
    icon: PieChart,
    title: "See where spending goes",
    body: "Spending broken down by category and by month, so the habits worth changing are easy to spot.",
  },
  {
    icon: Split,
    title: "Plan with what-if scenarios",
    body: "Try a pay rise, a home loan or an earlier retirement and see how your savings and timeline would change.",
  },
  {
    icon: MessageSquareText,
    title: "Ask questions in plain words",
    body: "Ask about tax, SIPs, loans or a big purchase and get an answer that starts from your own figures.",
  },
];

export function Features() {
  return (
    <Section
      id="features"
      eyebrow="What it does"
      title="Everything you need to plan, nothing you don't"
      description="FinSage is built around the questions people actually ask about money: where it went, how much is left, and whether a plan will work."
    >
      <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <div key={title} className="bg-surface p-6 sm:p-8">
            <span className="flex size-9 items-center justify-center rounded-md border border-line bg-surface-2 text-ink">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-[15px] font-semibold text-ink">{title}</h3>
            <p className="mt-1.5 text-sm leading-6 text-ink-2">{body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

const AI_POINTS = [
  {
    icon: Tag,
    title: "Labelled every time",
    body: "Anything the model writes appears in a violet panel marked as AI, kept apart from your actual figures.",
  },
  {
    icon: UserRound,
    title: "Uses your numbers, not your identity",
    body: "The model gets the figures a question needs, such as income and expenses. It doesn't get your name or email.",
  },
  {
    icon: Scale,
    title: "A starting point, not a verdict",
    body: "Answers are general information. For big decisions, check with a qualified adviser.",
  },
];

const SAMPLE_ANSWER = `With a home loan at **8.5%** and ₹38,500 left over each month, a split usually works well:

- Keep six months of spending in your emergency fund first.
- Put part of the surplus towards prepayment. Every rupee saves 8.5% in interest.
- Invest the rest through a monthly SIP for long-term growth.

Under the new tax regime, interest on a self-occupied home gives no deduction, so prepaying costs you no tax benefit.`;

export function AiSection() {
  return (
    <Section
      id="ai"
      eyebrow="How AI is used"
      title="AI that helps you think, and says when it's talking"
      description="FinSage uses a language model to explain your numbers and suggest next steps. It never pretends to be hard data."
      className="border-y border-line bg-surface"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <ul className="space-y-7">
          {AI_POINTS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-ai-soft text-ai">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-ink-2">{body}</p>
              </div>
            </li>
          ))}
        </ul>

        <AiPanel title="Ask FinSage" meta="Sample answer" className="shadow-sm">
          <p className="mb-4 rounded-md bg-surface-2 px-3.5 py-2.5 text-[13px] text-ink">
            Should I prepay my home loan or start a SIP?
          </p>
          <Markdown>{SAMPLE_ANSWER}</Markdown>
        </AiPanel>
      </div>
    </Section>
  );
}

const PRIVACY = [
  {
    icon: Lock,
    title: "Your data stays yours",
    body: "With an account, your figures are saved to your own record. The database rules let only you read or change it.",
  },
  {
    icon: HardDrive,
    title: "Guest data stays in your browser",
    body: "In guest mode your figures are kept in this browser, not in our database, until you clear them or create an account.",
  },
  {
    icon: ShieldCheck,
    title: "AI requests are checked",
    body: "Every AI request must carry a verified sign-in and counts towards a daily limit per person. Prompts and keys stay on the server.",
  },
];

export function Privacy() {
  return (
    <Section
      id="privacy"
      eyebrow="Privacy and security"
      title="Built so your finances stay private"
      description="Money is personal. FinSage keeps what it stores to a minimum and keeps it locked to you."
    >
      <div className="grid gap-4 md:grid-cols-3">
        {PRIVACY.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-lg border border-line bg-surface p-6 shadow-xs">
            <Icon className="size-5 text-ink" aria-hidden="true" />
            <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
            <p className="mt-1.5 text-sm leading-6 text-ink-2">{body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

const FAQ = [
  {
    q: "Is FinSage free?",
    a: "Yes. There's no payment step and no card needed to create an account or to try it with sample data.",
  },
  {
    q: "Do I need an account?",
    a: "No. Choose “Explore with sample data” to look around as a guest. Create an account when you want your own figures saved and available on other devices.",
  },
  {
    q: "Does it connect to my bank?",
    a: "No. You enter your figures yourself, or add a transaction by scanning a receipt. FinSage never asks for bank logins.",
  },
  {
    q: "Is the AI's answer financial advice?",
    a: "No. It's general information based on the figures you entered. FinSage isn't a registered investment adviser, so check important decisions with a qualified professional.",
  },
  {
    q: "How many questions can I ask the AI?",
    a: "Each person has a daily limit, a little lower for guests. It resets every day at midnight UTC, and repeat questions are answered from a saved copy so they don't count again.",
  },
];

export function Faq() {
  return (
    <Section id="faq" eyebrow="Questions" title="Frequently asked questions" className="border-t border-line">
      <div className="max-w-3xl divide-y divide-line border-y border-line">
        {FAQ.map(({ q, a }) => (
          <details key={q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown className="size-4 shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="-mt-1 pb-5 pr-8 text-sm leading-6 text-ink-2">{a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
