import { Link } from "react-router";
import { ChevronDown, HardDrive, Lock, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const PRIVACY = [
  {
    icon: Lock,
    title: "Your data stays yours",
    body: "With an account, your figures are saved to your own record, and only you can read or change it.",
  },
  {
    icon: HardDrive,
    title: "Guest data stays in your browser",
    body: "In guest mode your figures are kept in this browser, not in our database, until you clear them or sign up.",
  },
  {
    icon: ShieldCheck,
    title: "AI requests are checked",
    body: "Each one needs a signed-in account and counts towards a daily limit. Prompts and keys stay on the server.",
  },
];

/** Three privacy facts in one compact strip. */
export function Privacy() {
  return (
    <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-20">
      <h2 id="privacy-title" className="text-[13px] font-medium text-accent">
        Privacy and security
      </h2>
      <ul className="mt-3 grid overflow-hidden rounded-xl border border-line bg-surface shadow-xs md:grid-cols-3 md:divide-x md:divide-line">
        {PRIVACY.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-3.5 border-b border-line p-5 last:border-b-0 md:border-b-0">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-[13px] leading-5 text-ink-2">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FAQ = [
  {
    q: "Is FinSage free?",
    a: "Yes. There's no payment step and no card needed to create an account or to try it with sample data.",
  },
  {
    q: "Do I need an account?",
    a: "No. Choose “Explore with sample data” to look around as a guest. Create an account when you want your figures saved and available on other devices.",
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
    a: "AI answers need an account, with up to 60 requests a day. The count resets at midnight UTC, and a repeat question is answered from a saved copy, so it doesn't count again. Guest mode shows your numbers without AI.",
  },
  {
    q: "What happens to my guest figures if I sign up?",
    a: "They move into your new account, so you don't have to type them in again.",
  },
];

/** Frequently asked questions in two columns of disclosure rows. */
export function Faq() {
  const half = Math.ceil(FAQ.length / 2);
  return (
    <section id="faq" aria-labelledby="faq-title" className="grid scroll-mt-20 gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
      <div>
        <h2 id="faq-title" className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          Questions, answered
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-2">
          Anything else?{" "}
          <Link to="/contact" className="font-medium text-accent underline-offset-4 hover:underline">
            Send us a message
          </Link>
          .
        </p>
      </div>
      <div className="grid items-start gap-x-8 md:grid-cols-2">
        {[FAQ.slice(0, half), FAQ.slice(half)].map((column, i) => (
          <div key={i} className={cn("divide-y divide-line border-y border-line", i > 0 && "border-t-0 md:border-t")}>
            {column.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="size-4 shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="-mt-1 pb-4 pr-8 text-[13px] leading-5 text-ink-2">{a}</p>
              </details>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
