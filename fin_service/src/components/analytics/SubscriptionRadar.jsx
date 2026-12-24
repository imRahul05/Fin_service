import { useMemo } from "react";
import { MessageCircleQuestion, Repeat } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { useCopilot } from "@/context/CopilotContext";
import { detectSubscriptions } from "@/utils/subscriptionDetector";
import { formatCurrency } from "@/utils/financialUtils";

function Figure({ label, value, hint }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 px-4 py-2.5 sm:block sm:rounded-md sm:bg-surface-2 sm:py-3">
      <div className="min-w-0">
        <p className="text-[13px] text-ink-3">{label}</p>
        {hint && <p className="text-xs text-ink-3 sm:hidden">{hint}</p>}
      </div>
      <p className="shrink-0 font-semibold tabular-nums text-ink sm:mt-0.5 sm:text-lg">{value}</p>
      {hint && <p className="mt-0.5 hidden text-xs text-ink-3 sm:block">{hint}</p>}
    </div>
  );
}

function SubscriptionRow({ sub, onAsk }) {
  const annual = sub.period === "annual";
  const monthly = annual ? sub.amount / 12 : sub.amount;
  const per = annual ? "a year" : "a month";
  return (
    <li className="flex items-center gap-3 py-3 sm:gap-4">
      <span
        className="hidden size-9 shrink-0 items-center justify-center rounded-md bg-surface-2 text-sm font-semibold text-ink-2 sm:flex"
        aria-hidden="true"
      >
        {sub.name.charAt(0)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{sub.name}</p>
        <p className="truncate text-xs text-ink-3">
          {sub.category} · {sub.paymentMode}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-medium tabular-nums text-ink">
          {formatCurrency(sub.amount)} <span className="font-normal text-ink-3">{per}</span>
        </p>
        {annual && <p className="text-xs tabular-nums text-ink-3">{formatCurrency(monthly)} a month</p>}
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="size-9 px-0 sm:h-9 sm:w-auto sm:px-3"
        onClick={() =>
          onAsk(
            `I pay ${formatCurrency(sub.amount)} ${per} for ${sub.name}. Is it worth keeping, and is there a cheaper way to get the same thing?`,
          )
        }
        aria-label={`Ask FinSage whether ${sub.name} is worth keeping`}
      >
        <MessageCircleQuestion aria-hidden="true" />
        <span className="hidden sm:inline">Worth keeping?</span>
      </Button>
    </li>
  );
}

/**
 * Recurring payments found in the transactions (or the subscriptions line of
 * fixed expenses), what they cost, and a way to ask whether each is worth it.
 * Pass `audit` when the caller already ran detectSubscriptions.
 */
export default function SubscriptionRadar({ transactions = [], fixedExpenses = {}, audit: givenAudit, className }) {
  const { openCopilot } = useCopilot();
  const audit = useMemo(
    () => givenAudit || detectSubscriptions(transactions, fixedExpenses),
    [givenAudit, transactions, fixedExpenses],
  );
  const count = audit.subscriptions.length;

  return (
    <Card fill className={className}>
      <CardHeader
        icon={Repeat}
        title="Recurring payments"
        description={
          count
            ? `${count} found in your transactions. Cancel the ones you no longer use.`
            : "Subscriptions and auto-debits found in your transactions show here."
        }
      />
      {count === 0 ? (
        <CardBody>
          <EmptyState
            icon={Repeat}
            title="No recurring payments found"
            description="Add subscriptions to your expenses or log them as transactions to see what they cost over a year."
            className="py-8"
          />
        </CardBody>
      ) : (
        <>
          <div className="shrink-0 px-5 pt-4">
            <div className="grid divide-y divide-line rounded-md bg-surface-2 sm:grid-cols-3 sm:gap-3 sm:divide-y-0 sm:bg-transparent">
              <Figure label="Monthly cost" value={formatCurrency(audit.monthlyTotal)} />
              <Figure label="Yearly cost" value={formatCurrency(audit.annualTotal)} />
              <Figure
                label="If invested instead"
                value={formatCurrency(audit.tenYearOpportunityCost)}
                hint="After 10 years at 12% a year"
              />
            </div>
          </div>
          <CardBody scroll className="pt-2">
            <ul className="divide-y divide-line">
              {audit.subscriptions.map((sub) => (
                <SubscriptionRow key={sub.id} sub={sub} onAsk={openCopilot} />
              ))}
            </ul>
          </CardBody>
        </>
      )}
    </Card>
  );
}
