import { cn } from "@/lib/utils";

/**
 * Page frame for signed-in screens. On desktop it is exactly as tall as the
 * window: the header takes its natural height and `children` get the rest
 * (use `fit:min-h-0` grids and scrolling panels inside). On phones it is a
 * normal scrolling column.
 *
 * <AppPage title description actions toolbar>...</AppPage>
 */
export function AppPage({ title, description, actions, toolbar, eyebrow, className, bodyClassName, children }) {
  return (
    <div className={cn("flex flex-col gap-4 fit:h-full fit:min-h-0", className)}>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="mb-0.5 text-[13px] font-medium text-ink-3">{eyebrow}</p>}
          <h1 className="text-[22px] font-semibold leading-8 tracking-[-0.015em] text-ink">{title}</h1>
          {description && <p className="mt-0.5 max-w-3xl text-sm text-ink-3">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {toolbar}
      <div className={cn("flex flex-col gap-4 fit:min-h-0 fit:flex-1", bodyClassName)}>{children}</div>
    </div>
  );
}

/** A region that scrolls by itself on desktop and flows normally on phones. */
export function ScrollArea({ className, ...props }) {
  return <div className={cn("fit:min-h-0 fit:flex-1 fit:overflow-y-auto fit:overscroll-contain", className)} {...props} />;
}

export default AppPage;
