import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/tabs";
import CashFlowView from "./CashFlowView";
import SpendingView from "./SpendingView";

const VIEWS = [
  { value: "flow", label: "Cash flow" },
  { value: "spending", label: "By category" },
];

const LINKS = {
  flow: { to: "/finance-input", label: "Edit in Finances" },
  spending: { to: "/analytics", label: "More in Insights" },
};

/** One card, two views of a month of money: where income goes, and spending by category. */
export default function MoneyCard({ totals, finances, className }) {
  const [view, setView] = useState("flow");
  const link = LINKS[view];
  return (
    <Card fill className={className}>
      <CardHeader
        title="Money"
        className="items-center pt-4"
        action={<Segmented size="sm" value={view} onChange={setView} options={VIEWS} aria-label="Choose a view" />}
      />
      <CardBody className="flex flex-col gap-3 pb-4 pt-4 fit:min-h-0 fit:flex-1">
        {view === "flow" ? <CashFlowView totals={totals} /> : <SpendingView finances={finances} total={totals.totalExpenses} />}
        <Link
          to={link.to}
          className="group inline-flex shrink-0 items-center gap-1 self-start rounded-sm text-[13px] font-medium text-accent hover:underline underline-offset-4"
        >
          {link.label}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </CardBody>
    </Card>
  );
}
