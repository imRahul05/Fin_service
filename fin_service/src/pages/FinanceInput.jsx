import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ScanLine } from "lucide-react";
import { useFinances } from "@/hooks/useFinances";
import { aggregateFinancials, formatCurrency } from "@/utils/financialUtils";
import { AppPage } from "@/components/ui/app-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { SECTIONS, RECEIPT_CATEGORY_TARGET, normaliseFinances } from "@/components/finances/sections";
import SectionCard from "@/components/finances/SectionCard";
import FinancialSummary, { SummaryStrip } from "@/components/finances/FinancialSummary";
import ReceiptScannerModal from "@/components/finances/ReceiptScannerModal";

const SECTION_IDS = SECTIONS.map((s) => s.id);
const sameValues = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function sumSection(values) {
  return Object.values(values || {}).reduce((sum, v) => sum + (Number.isFinite(Number(v)) ? Number(v) : 0), 0);
}

function LoadingState() {
  return (
    <div className="flex flex-col gap-4 fit:h-full" aria-busy="true" aria-label="Loading your finances">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-10 w-full max-w-lg" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-6 fit:min-h-0 fit:flex-1">
        <Card className="space-y-5 p-5">
          <Skeleton className="h-5 w-40" />
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        </Card>
        <Skeleton className="hidden h-96 rounded-lg lg:block" />
      </div>
    </div>
  );
}

export default function FinanceInput() {
  const { finances, loading, saving, saveFinances, addTransaction } = useFinances();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();

  // Edits live in `draft`; null means "showing what is saved".
  const saved = useMemo(() => normaliseFinances(finances), [finances]);
  const [draft, setDraft] = useState(null);
  const values = draft ?? saved;
  const dirty = draft !== null && !sameValues(draft, saved);
  const totals = useMemo(() => aggregateFinancials(values), [values]);

  const tabParam = params.get("tab");
  const activeTab = SECTION_IDS.includes(tabParam) ? tabParam : SECTION_IDS[0];
  const scannerOpen = params.get("scan") === "1";

  const updateParams = useCallback(
    (changes) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(changes)) {
            if (v === null) next.delete(k);
            else next.set(k, v);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setField = (sectionKey, name, value) =>
    setDraft((prev) => {
      const base = prev ?? saved;
      return { ...base, [sectionKey]: { ...base[sectionKey], [name]: value } };
    });

  const handleSave = async (event) => {
    event?.preventDefault();
    if (!dirty || saving) return;
    try {
      const ok = await saveFinances({ ...(finances || {}), ...values, goals: finances?.goals || "" });
      if (!ok) throw new Error("save failed");
      setDraft(null);
      toast({ title: "Changes saved", description: "Your overview and insights now use these numbers." });
    } catch {
      toast({ tone: "error", title: "Couldn't save your changes", description: "Check your connection and try again." });
    }
  };

  const handleReceipt = async (tx, { addToMonthly }) => {
    try {
      await addTransaction(tx);
    } catch {
      toast({ tone: "error", title: "Couldn't add the transaction", description: "Check your connection and try again." });
      return false;
    }
    const target = addToMonthly ? RECEIPT_CATEGORY_TARGET[tx.category] : null;
    if (target) {
      setField(target.key, target.name, (values[target.key]?.[target.name] || 0) + tx.amount);
      updateParams({ tab: SECTIONS.find((s) => s.key === target.key)?.id ?? null });
    }
    toast({
      title: `Added ${tx.merchant}, ${formatCurrency(tx.amount)}`,
      description: target
        ? `${target.label} is up by ${formatCurrency(tx.amount)}. Save changes to keep it.`
        : "You'll find it with your other transactions.",
    });
    return true;
  };

  if (loading) return <LoadingState />;

  return (
    <Tabs value={activeTab} onValueChange={(tab) => updateParams({ tab })} className="fit:h-full">
      <AppPage
        title="Your finances"
        description="Monthly income and costs, plus what you own and owe. Your overview and insights use these numbers."
        className={dirty ? "pb-16 lg:pb-0" : undefined}
        actions={
          <Button variant="secondary" onClick={() => updateParams({ scan: "1" })}>
            <ScanLine aria-hidden="true" />
            Scan receipt
          </Button>
        }
        toolbar={
          <>
            <SummaryStrip totals={totals} className="lg:hidden" />
            <TabsList aria-label="Sections" className="justify-between gap-2 sm:justify-start sm:gap-6">
              {SECTIONS.map((s) => (
                <TabsTrigger key={s.id} value={s.id}>
                  {s.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </>
        }
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-6 fit:min-h-0 fit:flex-1 fit:grid-rows-[minmax(0,1fr)]">
          {/* On desktop the section card scrolls inside; its title, subtotal and back / next stay in view. */}
          <form onSubmit={handleSave} noValidate className="flex min-w-0 flex-col fit:min-h-0">
            {SECTIONS.map((section, i) => (
              <TabsContent key={section.id} value={section.id} className="flex flex-col fit:min-h-0">
                <SectionCard
                  section={section}
                  values={values[section.key]}
                  total={sumSection(values[section.key])}
                  onFieldChange={setField}
                  previous={SECTIONS[i - 1]}
                  next={SECTIONS[i + 1]}
                  onGo={(tab) => updateParams({ tab })}
                />
              </TabsContent>
            ))}
            {/* Lets Enter in any field save the form. */}
            <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
          </form>

          <FinancialSummary
            totals={totals}
            dirty={dirty}
            saving={saving}
            onSave={handleSave}
            onDiscard={() => setDraft(null)}
            className="hidden lg:sticky lg:top-24 lg:flex lg:self-start fit:max-h-full"
          />
        </div>
      </AppPage>

      {dirty && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-surface px-4 py-2.5 shadow-lg md:bottom-0 md:left-60 lg:hidden">
          <div className="mx-auto flex max-w-[1240px] items-center gap-2">
            <p className="mr-auto text-[13px] font-medium text-ink">Unsaved changes</p>
            <Button variant="ghost" size="sm" onClick={() => setDraft(null)} disabled={saving}>
              Discard
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} loading={saving}>
              {saving ? "Saving" : "Save changes"}
            </Button>
          </div>
        </div>
      )}

      <ReceiptScannerModal isOpen={scannerOpen} onClose={() => updateParams({ scan: null })} onAddTransaction={handleReceipt} />
    </Tabs>
  );
}
