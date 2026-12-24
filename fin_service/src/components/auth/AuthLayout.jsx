import { Link } from "react-router";
import { Check } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";

const POINTS = [
  "Income, spending, savings and loans in one view",
  "What-if plans for a home, a car or an early retirement",
  "AI suggestions, clearly marked, that you can question",
];

/**
 * Split layout for sign in, sign up and password reset: the form on the
 * right, a quiet brand panel on the left from the lg breakpoint up.
 */
export default function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="hidden flex-col justify-between border-r border-line bg-nav p-10 text-nav-ink lg:flex xl:p-12">
        <Logo inverse />
        <div className="max-w-sm">
          <p className="text-[22px] font-semibold leading-8 tracking-[-0.015em] text-nav-ink">
            A clear picture of your money, and a plan you understand.
          </p>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm leading-6 text-nav-ink-2">
                <Check className="mt-1 size-4 shrink-0 text-nav-ink" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-nav-ink-2">General information, not regulated financial advice.</p>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Logo className="lg:invisible" />
          <ThemeToggle />
        </header>
        <main id="main" className="flex flex-1 items-start justify-center px-5 pb-12 pt-6 sm:items-center sm:px-8 sm:pt-0">
          <div className="w-full max-w-[380px]">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">{title}</h1>
            {description && <p className="mt-1.5 text-sm text-ink-3">{description}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-center text-[13px] text-ink-3">{footer}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}

/** Small text link used under auth forms. */
export function AuthLink({ to, children }) {
  return (
    <Link to={to} className="font-medium text-accent underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}
