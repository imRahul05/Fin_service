import { cn } from "@/lib/utils";

/**
 * Advisor tool picker: a vertical list beside the panel on large screens,
 * a scrollable row of tabs above it on phones and tablets.
 */
export function ToolNav({ tools, value, onChange }) {
  return (
    <>
      <nav aria-label="Advisor tools" className="-mx-4 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:hidden">
        <ul className="flex gap-5">
          {tools.map((tool) => (
            <li key={tool.id}>
              <button
                type="button"
                aria-current={tool.id === value ? "page" : undefined}
                onClick={() => onChange(tool.id)}
                className={cn(
                  "-mb-px inline-flex h-11 items-center whitespace-nowrap border-b-2 text-sm font-medium transition-colors",
                  tool.id === value ? "border-ink text-ink" : "border-transparent text-ink-3 hover:text-ink",
                )}
              >
                {tool.short}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Advisor tools" className="hidden lg:block">
        <ul className="space-y-1">
          {tools.map((tool) => {
            const active = tool.id === value;
            const Icon = tool.icon;
            return (
              <li key={tool.id}>
                <button
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => onChange(tool.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                    active ? "bg-surface shadow-xs ring-1 ring-line" : "hover:bg-surface-2",
                  )}
                >
                  <Icon className={cn("mt-0.5 size-4 shrink-0", active ? "text-ink" : "text-ink-3")} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className={cn("block text-sm font-medium", active ? "text-ink" : "text-ink-2")}>{tool.name}</span>
                    <span className="mt-0.5 block text-xs leading-[18px] text-ink-3">{tool.summary}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
