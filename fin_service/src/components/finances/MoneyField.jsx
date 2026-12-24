import { useState } from "react";
import { Field, Input } from "@/components/ui/field";

const grouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const MAX_AMOUNT = 1e12;

/**
 * A labelled rupee amount. Shows Indian digit grouping (1,70,000) when idle,
 * keeps what you typed while you edit, and reports numbers, never strings.
 */
export default function MoneyField({ name, label, hint, error, value, onChange }) {
  const [draft, setDraft] = useState(null);
  const shown = draft ?? (value ? grouping.format(value) : "");

  const handleChange = (event) => {
    const raw = event.target.value.replace(/[,\s₹]/g, "");
    if (!/^\d*\.?\d{0,2}$/.test(raw)) return;
    const num = raw === "" || raw === "." ? 0 : Number(raw);
    if (num > MAX_AMOUNT) return;
    setDraft(event.target.value);
    onChange(name, num);
  };

  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <Input
          {...control}
          prefix="₹"
          name={name}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={shown}
          onBlur={() => setDraft(null)}
          onChange={handleChange}
          className="tabular-nums"
        />
      )}
    </Field>
  );
}
