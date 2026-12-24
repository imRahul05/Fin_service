import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A titled settings card. Rows inside are separated by hairlines. */
export function SettingsSection({ title, description, footer, children, className }) {
  return (
    <Card className={className}>
      <CardHeader title={title} description={description} />
      <div className="divide-y divide-line px-5 pb-1 pt-3">{children}</div>
      {footer && <CardFooter className="justify-end">{footer}</CardFooter>}
    </Card>
  );
}

/** Label and help on the left, control on the right (stacked on phones). */
export function SettingsRow({ label, hint, htmlFor, inline = false, children, className }) {
  return (
    <div
      className={cn(
        "flex gap-3 py-4 sm:items-center sm:justify-between sm:gap-6",
        inline ? "items-center justify-between" : "flex-col sm:flex-row",
        className,
      )}
    >
      <div className={cn("min-w-0", !inline && "sm:max-w-[55%]")}>
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
            {label}
          </label>
        ) : (
          <p className="text-sm font-medium text-ink">{label}</p>
        )}
        {hint && <p className="mt-0.5 text-[13px] leading-5 text-ink-3">{hint}</p>}
      </div>
      <div className={inline ? "shrink-0" : "w-full sm:w-[300px] sm:shrink-0"}>{children}</div>
    </div>
  );
}
