import { Link } from "react-router";
import { cn } from "@/lib/utils";

/** FinSage mark: a rising line inside a rounded square. */
export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path d="M8 20.5 13.2 15l3.6 3.4L24 11" fill="none" stroke="var(--logo-stroke, #fff)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="11" r="2" fill="var(--logo-stroke, #fff)" />
    </svg>
  );
}

export function Logo({ to = "/", className, inverse = false }) {
  return (
    <Link
      to={to}
      className={cn("inline-flex items-center gap-2.5 font-semibold tracking-[-0.01em]", inverse ? "text-nav-ink" : "text-ink", className)}
      style={inverse ? { "--logo-stroke": "var(--nav)" } : undefined}
      aria-label="FinSage home"
    >
      <LogoMark className={inverse ? "text-nav-ink" : "text-ink [--logo-stroke:var(--ink-inverse)]"} />
      <span className="text-[15px]">FinSage</span>
    </Link>
  );
}

export default Logo;
