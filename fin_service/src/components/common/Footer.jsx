import { Link } from "react-router";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Overview", to: "/dashboard" },
      { label: "Spending insights", to: "/analytics" },
      { label: "What-if scenarios", to: "/scenarios" },
      { label: "AI advisor", to: "/advisor" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Create account", to: "/register" },
      { label: "Sign in", to: "/login" },
      { label: "Contact us", to: "/contact" },
    ],
  },
];

function BottomBar({ className }) {
  const year = new Date().getFullYear();
  return (
    <div className={cn("mx-auto flex max-w-6xl flex-col gap-1.5 px-5 py-4 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-8", className)}>
      <p>© {year} FinSage</p>
      <p>General information, not regulated financial advice.</p>
    </div>
  );
}

/**
 * Site footer. Pass `cta` to put a call to action in the same band as the
 * links (landing page); `compact` keeps only the bottom line (one-screen pages).
 */
export default function Footer({ cta, compact = false }) {
  if (compact) {
    return (
      <footer className="border-t border-line bg-canvas">
        <BottomBar />
      </footer>
    );
  }
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-9 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-14">
        <div className="max-w-lg">
          {cta || (
            <>
              <Logo />
              <p className="mt-3 text-[13px] leading-5 text-ink-3">
                Personal finance planning for India: track what comes in and goes out, plan ahead, and ask questions in plain words.
              </p>
            </>
          )}
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-[13px] font-medium text-ink">{col.title}</h2>
            <ul className="mt-3 space-y-2">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="text-[13px] text-ink-3 transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <BottomBar />
      </div>
    </footer>
  );
}
