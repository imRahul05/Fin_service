import { Link } from "react-router";
import { Logo } from "@/components/brand/Logo";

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

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto_auto] md:gap-16">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-[13px] leading-5 text-ink-3">
            Personal finance planning for India: track what comes in and goes out, plan ahead, and ask questions in plain words.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-[13px] font-medium text-ink">{col.title}</h2>
            <ul className="mt-3 space-y-2.5">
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
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {year} FinSage</p>
          <p>General information, not regulated financial advice.</p>
        </div>
      </div>
    </footer>
  );
}
