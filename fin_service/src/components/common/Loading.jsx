import { LogoMark } from "@/components/brand/Logo";

export default function Loading({ label = "Loading" }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 text-ink" role="status" aria-live="polite">
      <LogoMark className="size-9 animate-pulse [--logo-stroke:var(--ink-inverse)]" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
