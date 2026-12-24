import { cn } from "@/lib/utils";

/** `fill` makes the card a flex column that can grow and hold a scrolling body on desktop. */
export function Card({ className, as: Comp = "section", fill = false, ...props }) {
  return (
    <Comp
      className={cn("rounded-lg border border-line bg-surface shadow-xs", fill && "flex flex-col fit:min-h-0", className)}
      {...props}
    />
  );
}

/** Title row: title and optional description on the left, actions on the right. */
export function CardHeader({ title, description, action, icon: Icon, className, children }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-5 pt-5", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink-2">
            <Icon className="size-4" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          {title && <h2 className="text-[15px] font-semibold leading-6 tracking-[-0.005em] text-ink">{title}</h2>}
          {description && <p className="mt-0.5 text-[13px] leading-5 text-ink-3">{description}</p>}
          {children}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

/** `scroll` lets the body scroll inside a `fill` card on desktop. */
export function CardBody({ className, scroll = false, ...props }) {
  return <div className={cn("p-5", scroll && "fit:min-h-0 fit:flex-1 fit:overflow-y-auto fit:overscroll-contain", className)} {...props} />;
}

export function CardFooter({ className, ...props }) {
  return (
    <div
      className={cn("flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13px] text-ink-3", className)}
      {...props}
    />
  );
}

// Older call sites used these names.
export const CardTitle = ({ className, ...props }) => (
  <h2 className={cn("text-[15px] font-semibold text-ink", className)} {...props} />
);
export const CardDescription = ({ className, ...props }) => (
  <p className={cn("text-[13px] text-ink-3", className)} {...props} />
);
export const CardContent = CardBody;

export default Card;
