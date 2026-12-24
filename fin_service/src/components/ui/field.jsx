import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-md border border-line-strong bg-surface text-ink placeholder:text-ink-3 shadow-xs transition-colors outline-none focus:border-accent focus:ring-3 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-neg";

export function Input({ className, prefix, suffix, ...props }) {
  if (!prefix && !suffix) return <input className={cn(control, "h-10 px-3 text-sm", className)} {...props} />;
  return (
    <div className={cn("relative flex items-center", className)}>
      {prefix && <span className="pointer-events-none absolute left-3 text-sm text-ink-3">{prefix}</span>}
      <input
        className={cn(control, "h-10 text-sm", prefix ? "pl-7" : "pl-3", suffix ? "pr-12" : "pr-3")}
        {...props}
      />
      {suffix && <span className="pointer-events-none absolute right-3 text-xs text-ink-3">{suffix}</span>}
    </div>
  );
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(control, "min-h-24 px-3 py-2.5 text-sm leading-6", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(control, "h-10 appearance-none pl-3 pr-9 text-sm")} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
    </div>
  );
}

/** Label, control and help or error text, wired together for screen readers. */
export function Field({ label, hint, error, className, children, id: givenId }) {
  const autoId = useId();
  const id = givenId || autoId;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const child = typeof children === "function" ? children({ id, "aria-describedby": describedBy, "aria-invalid": Boolean(error) || undefined }) : children;
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-ink-2">
          {label}
        </label>
      )}
      {child}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-neg">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Label({ className, ...props }) {
  return <label className={cn("text-[13px] font-medium text-ink-2", className)} {...props} />;
}
