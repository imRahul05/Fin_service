import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Plus, ReceiptText, Search } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/financialUtils";
import { formatShortDate } from "./labels";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "spending", label: "Spending" },
  { value: "income", label: "Income" },
  { value: "investment", label: "Investing" },
];

const kindOf = (tx) => (tx.type === "income" ? "income" : tx.type === "investment" ? "investment" : "spending");

function Amount({ tx }) {
  const kind = kindOf(tx);
  const sign = kind === "income" ? "+" : kind === "spending" ? "−" : "";
  return (
    <span className={cn("text-sm font-medium tabular-nums", kind === "income" ? "text-pos" : "text-ink")}>
      {sign}
      {formatCurrency(Math.abs(Number(tx.amount) || 0))}
    </span>
  );
}

/**
 * Searchable transaction list. Search and filter stay put; the list scrolls
 * inside the card (capped on phones, filling the card on desktop).
 */
export default function TransactionsCard({ transactions = [], className }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const sorted = useMemo(
    () => [...transactions].filter(Boolean).sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    [transactions],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((tx) => {
      if (filter !== "all" && kindOf(tx) !== filter) return false;
      if (!q) return true;
      return [tx.title, tx.merchant, tx.category, tx.paymentMode].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [sorted, query, filter]);

  return (
    <Card fill className={cn("@container", className)}>
      {sorted.length === 0 ? (
        <>
          <CardHeader title="Transactions" description="Nothing logged yet" />
          <CardBody>
            <EmptyState
              icon={ReceiptText}
              title="No transactions yet"
              description="Log spending or scan a receipt to see it here."
              action={
                <Button asChild variant="secondary">
                  <Link to="/finance-input">Add a transaction</Link>
                </Button>
              }
            />
          </CardBody>
        </>
      ) : (
        <>
          <h2 className="sr-only">Transactions</h2>
          <div className="flex shrink-0 flex-col gap-3 px-5 pt-4">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search transactions"
                  aria-label="Search transactions"
                  className="pl-9"
                />
              </div>
              <Button asChild variant="secondary" className="shrink-0">
                <Link to="/finance-input" aria-label="Add a transaction">
                  <Plus aria-hidden="true" />
                  <span className="hidden @xs:inline">Add</span>
                </Link>
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Segmented value={filter} onChange={setFilter} options={FILTERS} aria-label="Transaction type" size="sm" />
              <p className="shrink-0 text-xs tabular-nums text-ink-3" aria-live="polite">
                {visible.length === sorted.length ? `${sorted.length} in all` : `${visible.length} of ${sorted.length}`}
              </p>
            </div>
          </div>

          <div className="mt-3 max-h-[440px] min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line fit:max-h-none">
            {visible.length === 0 ? (
              <p className="px-5 py-10 text-center text-[13px] text-ink-3">No transactions match. Try another word or filter.</p>
            ) : (
              <ul className="divide-y divide-line">
                {visible.map((tx, i) => (
                  <li key={tx.id || i} className="flex items-center justify-between gap-4 px-5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{tx.title || tx.merchant || "Transaction"}</p>
                      <p className="truncate text-xs text-ink-3">
                        {[formatShortDate(tx.date), tx.category, tx.paymentMode].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <Amount tx={tx} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
