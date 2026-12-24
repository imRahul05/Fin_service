import { ArrowLeft, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardBody, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/financialUtils";
import MoneyField from "./MoneyField";

/**
 * One part of the finances form: a card of rupee fields with its subtotal.
 * On desktop the fields scroll inside while the title, subtotal and the
 * back / next buttons stay put.
 */
export default function SectionCard({ section, values, total, onFieldChange, previous, next, onGo }) {
  return (
    <Card fill>
      <CardHeader
        className="shrink-0 border-b border-line pb-4"
        title={section.title}
        description={section.description}
        icon={section.icon}
        action={
          <div className="hidden text-right sm:block">
            <p className="text-xs text-ink-3">{section.totalLabel}</p>
            <p className="text-[15px] font-semibold tabular-nums text-ink">{formatCurrency(total)}</p>
          </div>
        }
      />
      <CardBody scroll className="grid content-start gap-x-5 gap-y-5 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
        {section.fields.map((field) => (
          <MoneyField
            key={field.name}
            name={field.name}
            label={field.label}
            hint={field.hint}
            value={values[field.name]}
            onChange={(name, value) => onFieldChange(section.key, name, value)}
          />
        ))}
      </CardBody>
      <CardFooter className="shrink-0 flex-wrap sm:justify-end">
        <p className="sm:hidden">
          {section.totalLabel} <span className="ml-1 font-semibold tabular-nums text-ink">{formatCurrency(total)}</span>
        </p>
        <div className="ml-auto flex items-center gap-2">
          {previous && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onGo(previous.id)}>
              <ArrowLeft aria-hidden="true" />
              {previous.label}
            </Button>
          )}
          {next && (
            <Button type="button" variant="secondary" size="sm" onClick={() => onGo(next.id)}>
              {next.label}
              <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
