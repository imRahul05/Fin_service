import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Footer from "@/components/common/Footer";
import ProductPreview from "@/components/home/ProductPreview";
import { AiSection, Faq, Features, Privacy } from "@/components/home/LandingSections";

/** Enters guest mode with the sample household, then opens the app. */
function useGuestStart() {
  const { enterGuestMode } = useAuth();
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  async function start() {
    setStarting(true);
    try {
      await enterGuestMode();
      navigate("/dashboard");
    } finally {
      setStarting(false);
    }
  }
  return [starting, start];
}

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

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:pb-20">
      <div className="max-w-xl">
        <h1 className="text-balance text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-5xl sm:leading-[1.08]">
          Know where your money goes, and what to do next.
        </h1>
        <p className="mt-5 text-base leading-7 text-ink-2 sm:text-[17px] sm:leading-8">
          FinSage puts your income, spending, savings and loans in one clear view, then helps you plan with what-if scenarios and
          AI suggestions built for how money works in India.
        </p>
        <CtaButtons className="mt-8 flex flex-col gap-3 sm:flex-row" />
        <p className="mt-4 text-[13px] text-ink-3">No card needed. Sample data lets you look around without an account.</p>
      </div>
      <ProductPreview />
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-24">
      <div className="flex flex-col gap-8 rounded-xl border border-line bg-surface p-8 shadow-xs sm:p-12 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-lg">
          <h2 className="text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">Start with sample data, or your own numbers.</h2>
          <p className="mt-3 text-[15px] leading-7 text-ink-2">Look around first, then add your own figures when you're ready. You can change them any time.</p>
        </div>
        <CtaButtons className="flex flex-col gap-3 sm:flex-row lg:shrink-0" />
      </div>
    </section>
  );
}

export default function Home() {
  const { hash } = useLocation();

  // Scroll to a section when arriving at /#features and the like.
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  return (
    <>
      <main id="main">
        <Hero />
        <Features />
        <AiSection />
        <Privacy />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
