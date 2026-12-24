import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

/** The input card that sits above each advisor tool's AI answer. */
export function ToolCard({ title, description, action, footerNote, children }) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      {children ? <CardBody>{children}</CardBody> : <div className="h-5" />}
      {action && (
        <CardFooter className="flex-wrap">
          <span className="min-w-0 flex-1">{footerNote}</span>
          {action}
        </CardFooter>
      )}
    </Card>
  );
}

/** Number input with label; calls onChange with a number (empty becomes 0). */
export function NumberField({ label, hint, error, value, onChange, prefix, suffix, min = 0, max, step }) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(aria) => (
        <Input
          {...aria}
          type="number"
          inputMode="decimal"
          prefix={prefix}
          suffix={suffix}
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => {
            const n = Number.parseFloat(e.target.value);
            onChange(Number.isFinite(n) ? n : 0);
          }}
        />
      )}
    </Field>
  );
}
