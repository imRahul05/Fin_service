import { useId } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { PERSONA_LIST } from "@/constants/personas.constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Compact switcher for the sample profiles guests can explore: a labelled
 * select that sits in a page header, plus an icon button that undoes edits.
 * Props: activePersonaId, onSelectPersona(id), onReset(), className.
 */
export default function PersonaSelector({ activePersonaId, onSelectPersona, onReset, className }) {
  const id = useId();
  const active = PERSONA_LIST.find((p) => p.id === activePersonaId) || PERSONA_LIST[0];
  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      <div className="relative flex h-9 min-w-0 flex-1 items-center rounded-md border border-line-strong bg-surface shadow-xs transition-colors hover:bg-surface-2 focus-within:border-accent focus-within:ring-3 focus-within:ring-ring sm:flex-none">
        <label htmlFor={id} className="shrink-0 pl-3 text-[13px] text-ink-3">
          Sample profile
        </label>
        <select
          id={id}
          value={active.id}
          onChange={(e) => onSelectPersona(e.target.value)}
          className="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pl-2 pr-9 text-sm font-medium text-ink outline-none"
        >
          {PERSONA_LIST.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 size-4 text-ink-3" aria-hidden="true" />
      </div>
      {onReset && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onReset}
          aria-label="Reset this sample profile's numbers"
          title="Undo your edits to this sample profile"
        >
          <RotateCcw aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
