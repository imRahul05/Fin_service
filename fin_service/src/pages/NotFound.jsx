import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-md flex-col items-center justify-center px-5 py-16 text-center">
      <p className="font-mono text-[13px] text-ink-3">404</p>
      <h1 className="mt-3 text-[28px] font-semibold tracking-[-0.02em] text-ink">This page doesn't exist</h1>
      <p className="mt-2 text-[15px] leading-7 text-ink-2">The link may be broken, or the page may have moved.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild variant="primary">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            Back to home
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/contact">Report a broken link</Link>
        </Button>
      </div>
    </main>
  );
}
