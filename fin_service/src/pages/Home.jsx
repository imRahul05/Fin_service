import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { ArrowRight, BadgeIndianRupee, HardDrive, Landmark, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Footer from "@/components/common/Footer";
import ProductPreview from "@/components/home/ProductPreview";
import Showcase, { SHOWCASE_TABS } from "@/components/home/Showcase";
import { Faq, Privacy } from "@/components/home/LandingSections";
import { useGuestStart } from "@/components/home/useGuestStart";

function CtaButtons({ className }) {
  const [starting, startGuest] = useGuestStart();
  return (
    <div className={className}>
      <Button asChild variant="primary" size="lg">
        <Link to="/register">
          Try it free
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
      <Button variant="secondary" size="lg" onClick={startGuest} loading={starting}>
        Explore with sample data
      </Button>
    </div>
  );
}

const FACTS = [
  { icon: BadgeIndianRupee, text: "Free, no card needed" },
  { icon: Landmark, text: "No bank logins, ever" },
  { icon: HardDrive, text: "Guest data stays in your browser" },
  { icon: Sparkles, text: "AI answers are always labelled" },
];

/** The first screen: exactly one window tall on desktop, complete on its own. */
function Hero() {
  return (
    <section className="flex flex-col fit:min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 pb-10 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 fit:py-8">
        <div className="max-w-xl">
          <h1 className="text-balance text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-5xl sm:leading-[1.08] xl:text-[54px]">
            Know where your money goes, and what to do next.
          </h1>
          <p className="mt-5 text-base leading-7 text-ink-2 sm:text-[17px] sm:leading-8">
            FinSage puts your income, spending, savings and loans in one clear view, then helps you plan with what-if scenarios and AI
            suggestions built for how money works in India.
          </p>
          <CtaButtons className="mt-8 flex flex-col gap-3 sm:flex-row" />
          <p className="mt-4 text-[13px] text-ink-3">Sample data lets you look around without an account.</p>
        </div>
        <ProductPreview />
      </div>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <ul aria-label="At a glance" className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line py-5 lg:grid-cols-4">
          {FACTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2.5 text-[13px] text-ink-2">
              <Icon className="size-4 shrink-0 text-ink-3" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function FooterCta() {
  return (
    <>
      <h2 className="text-balance text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">Start with sample data, or your own numbers.</h2>
      <p className="mt-2 text-sm leading-6 text-ink-2">Look around first, then add your own figures when you're ready. You can change them any time.</p>
      <CtaButtons className="mt-5 flex flex-col gap-3 sm:flex-row" />
    </>
  );
}

const TAB_IDS = SHOWCASE_TABS.map((t) => t.id);

export default function Home() {
  const { hash, key } = useLocation();
  const target = decodeURIComponent(hash.slice(1));
  const [tab, setTab] = useState(TAB_IDS.includes(target) ? target : TAB_IDS[0]);
  const [seenKey, setSeenKey] = useState(key);

  // /#ask and the like open that tab of the showcase, also when the link is followed again.
  if (seenKey !== key) {
    setSeenKey(key);
    if (TAB_IDS.includes(target)) setTab(target);
  }

  // Then scroll to the showcase, or to /#privacy and /#faq.
  useEffect(() => {
    if (!target) return;
    const el = document.getElementById(TAB_IDS.includes(target) ? "product" : target);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [target, key]);

  return (
    <>
      <main id="main">
        <Hero />
        <Showcase value={tab} onValueChange={setTab} />
        <div className="border-t border-line">
          <div className="mx-auto max-w-6xl space-y-10 px-5 py-12 sm:px-8">
            <Privacy />
            <Faq />
          </div>
        </div>
      </main>
      <Footer cta={<FooterCta />} />
    </>
  );
}
