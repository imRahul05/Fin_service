import { Segmented } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/*
 * Three panes on wide desktops: inputs | results | AI view.
 * On narrower desktops (below 1400 px) the AI view swaps with the main
 * result card through a small "Projection | AI view" switch, so the result
 * column keeps room for its chart. Phones stack everything.
 */
/** The switch shown in the main card and in the AI pane on narrower desktops only. */
export function ViewSwitch({ value, onChange, mainLabel }) {
  return (
    <Segmented
      size="sm"
      className="hidden max-[1399px]:fit:inline-flex"
      value={value}
      onChange={onChange}
      options={[
        { value: "main", label: mainLabel },
        { value: "ai", label: "AI view" },
      ]}
      aria-label="Show"
    />
  );
}

/**
 * `renderAi(placement)` is called twice: "rail" for the third column (and
 * phones) and "inline" for the swapped view on narrower desktops. Only one is
 * ever displayed.
 */
export default function ScenarioLayout({ inputs, summary, main, renderAi, view }) {
  const showAi = view === "ai";
  return (
    <div
      className={cn(
        "grid gap-4 fit:min-h-0 fit:flex-1",
        "max-[1399px]:fit:grid-cols-[288px_minmax(0,1fr)]",
        "min-[1400px]:fit:grid-cols-[288px_minmax(0,1fr)_372px]",
      )}
    >
      {inputs}
      <div className="flex min-w-0 flex-col gap-4 fit:min-h-0">
        {summary}
        <div className={cn("flex min-w-0 flex-col fit:min-h-0 fit:flex-1", showAi && "max-[1399px]:fit:hidden")}>{main}</div>
        <div className={cn("hidden min-w-0 flex-col fit:min-h-0 fit:flex-1", showAi && "max-[1399px]:fit:flex")}>
          {renderAi("inline")}
        </div>
      </div>
      <div className="flex min-w-0 flex-col fit:min-h-0 max-[1399px]:fit:hidden">{renderAi("rail")}</div>
    </div>
  );
}
