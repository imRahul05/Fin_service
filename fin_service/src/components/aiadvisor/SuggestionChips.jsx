import { cn } from "@/lib/utils";

/** Quiet, wrapping question chips. Text is never truncated. */
export function SuggestionChips({ label, items, onPick, disabled, className }) {
  return (
    <div className={cn("space-y-2", className)}>
      {label && <p className="text-xs text-ink-3">{label}</p>}
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(item)}
              className="min-h-9 rounded-md border border-line bg-surface px-3 py-1.5 text-left text-[13px] leading-5 text-ink-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
            >
              {item}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
