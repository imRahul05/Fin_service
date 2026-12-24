import { RotateCcw } from "lucide-react";
import { PERSONA_LIST } from "@/constants/personas.constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Compact switcher for the sample profiles guests can explore.
 * Props: activePersonaId, onSelectPersona(id), onReset().
 */
export default function PersonaSelector({ activePersonaId, onSelectPersona, onReset, className }) {
  const active = PERSONA_LIST.find((p) => p.id === activePersonaId) || PERSONA_LIST[0];
  const city = active.location?.split(",")[0];
  return (
    <section
      aria-label="Sample profiles"
      className={cn("rounded-lg border border-line bg-surface px-4 py-3.5 shadow-xs sm:px-5", className)}
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">You're exploring a sample profile</p>
          <p className="mt-0.5 text-[13px] leading-5 text-ink-3">
            {active.name}, {active.role}
            {city ? `, ${city}` : ""}. Switch profiles to see how the numbers change.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Choose a sample profile"
            className="grid w-full grid-cols-2 gap-1 rounded-md bg-surface-2 p-1 sm:flex sm:w-auto"
          >
            {PERSONA_LIST.map((p) => {
              const selected = p.id === active.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSelectPersona(p.id)}
                  className={cn(
                    "h-9 rounded-[6px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors",
                    selected ? "bg-surface text-ink shadow-xs" : "text-ink-3 hover:text-ink",
                  )}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
          {onReset && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-9"
              title="Undo your edits to this sample profile"
            >
              <RotateCcw aria-hidden="true" />
              Reset numbers
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
