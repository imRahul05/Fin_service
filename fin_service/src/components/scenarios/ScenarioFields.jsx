import { Field, Input, Select } from "@/components/ui/field";

const SUFFIX = { percent: "%", years: "years" };

/** Renders a scenario's inputs from its field list. Values are kept as typed and parsed later. */
export default function ScenarioFields({ fields, values, errors = {}, onChange }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 fit:grid-cols-1">
      {fields
        .filter((f) => !f.showIf || f.showIf(values))
        .map((f) => (
          <Field key={f.name} label={f.label} hint={f.hint} error={errors[f.name]}>
            {(aria) =>
              f.kind === "select" ? (
                <Select {...aria} name={f.name} value={values[f.name] ?? ""} onChange={(e) => onChange(f.name, e.target.value)}>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  {...aria}
                  name={f.name}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={f.kind === "money" ? 500 : f.kind === "percent" ? 0.1 : 1}
                  prefix={f.kind === "money" ? "₹" : undefined}
                  suffix={f.suffix || SUFFIX[f.kind]}
                  value={values[f.name] ?? ""}
                  onChange={(e) => onChange(f.name, e.target.value)}
                />
              )
            }
          </Field>
        ))}
    </div>
  );
}
