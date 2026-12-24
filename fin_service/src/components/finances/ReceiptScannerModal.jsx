import { useRef, useState } from "react";
import { ImageUp, RotateCcw } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { AiMark } from "@/components/ui/ai-panel";
import { cn } from "@/lib/utils";
import { parseReceiptOrUpiImage } from "@/services/AIService";
import { formatCurrency } from "@/utils/financialUtils";
import MoneyField from "./MoneyField";
import { ACCEPTED_TYPES, prepareReceiptImage } from "./receiptImage";
import { PAYMENT_MODES, RECEIPT_CATEGORIES, RECEIPT_CATEGORY_TARGET } from "./sections";

const today = () => new Date().toISOString().slice(0, 10);
const CONFIDENCE_TONE = { High: "pos", Medium: "warn", Low: "neg" };

function DropZone({ onFile, disabled }) {
  const inputRef = useRef(null);
  const [over, setOver] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFile(e.dataTransfer.files?.[0]);
      }}
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors",
        over ? "border-accent bg-accent-soft" : "border-line-strong bg-surface-2",
      )}
    >
      <span className="mb-3 flex size-10 items-center justify-center rounded-lg border border-line bg-surface text-ink-2">
        <ImageUp className="size-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-ink">Drop a receipt or payment screenshot here</p>
      <p className="mt-1 text-[13px] text-ink-3">JPG, PNG or WebP. Large photos are shrunk before sending.</p>
      <Button type="button" variant="secondary" size="sm" className="mt-4" disabled={disabled} onClick={() => inputRef.current?.click()}>
        Choose image
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-label="Receipt image"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function ConfirmForm({ data, onChange, addToMonthly, setAddToMonthly }) {
  const set = (key) => (e) => onChange({ ...data, [key]: e.target.value });
  const target = RECEIPT_CATEGORY_TARGET[data.category];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 rounded-md bg-ai-soft px-3 py-2.5">
        <AiMark className="bg-surface" />
        <p className="min-w-0 flex-1 text-[13px] text-ink-2">Filled in by AI from your image. Check the details before adding.</p>
        {data.confidence && (
          <Badge tone={CONFIDENCE_TONE[data.confidence] || "neutral"} className="hidden sm:inline-flex">
            {data.confidence} confidence
          </Badge>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Merchant" error={data.merchant.trim() ? undefined : "Enter who you paid."}>
          {(p) => <Input {...p} value={data.merchant} onChange={set("merchant")} maxLength={120} />}
        </Field>
        <MoneyField
          name="amount"
          label="Amount"
          value={data.amount}
          error={data.amount > 0 ? undefined : "Enter an amount above zero."}
          onChange={(_, amount) => onChange({ ...data, amount })}
        />
        <Field label="Category">
          {(p) => (
            <Select {...p} value={data.category} onChange={set("category")}>
              {RECEIPT_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Date">{(p) => <Input {...p} type="date" value={data.date} max={today()} onChange={set("date")} />}</Field>
        <Field label="Paid with">
          {(p) => (
            <Select {...p} value={data.paymentMode} onChange={set("paymentMode")}>
              {PAYMENT_MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Note" hint="Optional.">
          {(p) => <Input {...p} value={data.description} onChange={set("description")} maxLength={300} placeholder="What was it for?" />}
        </Field>
      </div>

      {target && (
        <div className="flex items-start justify-between gap-4 rounded-md border border-line px-3.5 py-3">
          <label htmlFor="receipt-add-monthly" className="min-w-0 cursor-pointer">
            <span className="block text-sm font-medium text-ink">Also add to monthly {target.label.toLowerCase()}</span>
            <span className="block text-[13px] text-ink-3">Raises that figure on this page by {formatCurrency(data.amount)}. Save to keep it.</span>
          </label>
          <Switch id="receipt-add-monthly" checked={addToMonthly} onCheckedChange={setAddToMonthly} className="mt-0.5" />
        </div>
      )}
    </div>
  );
}

/**
 * Reads a receipt or UPI screenshot with AI, lets the person correct the
 * result, then hands a transaction to `onAddTransaction(tx, { addToMonthly })`,
 * which should resolve to false if adding failed.
 */
export default function ReceiptScannerModal({ isOpen, onClose, onAddTransaction }) {
  const [image, setImage] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [reading, setReading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [addToMonthly, setAddToMonthly] = useState(false);

  const reset = () => {
    setImage(null);
    setData(null);
    setError("");
    setAddToMonthly(false);
  };

  const handleOpenChange = (open) => {
    if (open || reading || adding) return;
    reset();
    onClose();
  };

  const handleFile = async (file) => {
    if (!file) return;
    setError("");
    setData(null);
    setPreparing(true);
    try {
      setImage(await prepareReceiptImage(file));
    } catch (err) {
      setImage(null);
      setError(err.message || "That image could not be used.");
    } finally {
      setPreparing(false);
    }
  };

  const handleRead = async () => {
    if (!image) return;
    setReading(true);
    setError("");
    try {
      const result = await parseReceiptOrUpiImage(image.base64, image.mimeType);
      setData({
        merchant: result?.merchant || "",
        amount: Number(result?.amount) || 0,
        category: RECEIPT_CATEGORIES.includes(result?.category) ? result.category : "Other",
        date: result?.date || today(),
        paymentMode: PAYMENT_MODES.includes(result?.paymentMode) ? result.paymentMode : "UPI",
        description: result?.description || "",
        confidence: result?.confidence,
      });
    } catch (err) {
      setError(err.message || "The receipt could not be read. Try a clearer image.");
    } finally {
      setReading(false);
    }
  };

  const valid = Boolean(data && data.amount > 0 && data.merchant.trim());

  const handleAdd = async () => {
    if (!valid) return;
    const merchant = data.merchant.trim();
    const tx = {
      title: merchant,
      amount: Math.round(data.amount * 100) / 100,
      type: "expense",
      category: data.category,
      merchant,
      paymentMode: data.paymentMode,
      date: data.date || today(),
      description: data.description.trim(),
      source: "receipt",
    };
    setAdding(true);
    const ok = await onAddTransaction(tx, { addToMonthly: addToMonthly && Boolean(RECEIPT_CATEGORY_TARGET[data.category]) });
    setAdding(false);
    if (ok !== false) {
      reset();
      onClose();
    }
  };

  let footer = null;
  if (data) {
    footer = (
      <>
        <Button variant="ghost" onClick={reset} disabled={adding} className="mr-auto">
          <RotateCcw aria-hidden="true" />
          Start over
        </Button>
        <Button variant="primary" onClick={handleAdd} loading={adding} disabled={!valid}>
          Add {data.amount > 0 ? formatCurrency(data.amount) : "transaction"}
        </Button>
      </>
    );
  } else if (image) {
    footer = (
      <>
        <Button variant="ghost" onClick={reset} disabled={reading} className="mr-auto">
          Choose another
        </Button>
        <Button variant="ai" onClick={handleRead} loading={reading}>
          {reading ? "Reading receipt" : "Read receipt"}
        </Button>
      </>
    );
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={data ? "Check the details" : "Scan a receipt"}
      description={
        data
          ? "Edit anything that looks wrong, then add it to your transactions."
          : "Bills, receipts and UPI screenshots from GPay, PhonePe or Paytm."
      }
      footer={footer}
    >
      <div className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}

        {!image && <DropZone onFile={handleFile} disabled={preparing} />}
        {preparing && <p className="text-center text-[13px] text-ink-3">Preparing image</p>}

        {image && (
          <div className={cn("flex gap-4", data ? "items-center" : "flex-col")}>
            <div
              className={cn(
                "flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-surface-2",
                data ? "size-16" : "h-56 w-full",
              )}
            >
              <img src={image.previewUrl} alt="Selected receipt" className="max-h-full max-w-full object-contain" />
            </div>
            {data ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{data.merchant || "Unknown merchant"}</p>
                <p className="text-[13px] tabular-nums text-ink-3">
                  {formatCurrency(data.amount)} · {data.category}
                </p>
              </div>
            ) : (
              <p className="text-xs text-ink-3">
                {image.width} × {image.height} px, {Math.max(1, Math.round(image.sizeBytes / 1024))} KB
                {image.resized ? ", shrunk for upload" : ""}
              </p>
            )}
          </div>
        )}

        {data && <ConfirmForm data={data} onChange={setData} addToMonthly={addToMonthly} setAddToMonthly={setAddToMonthly} />}
      </div>
    </Dialog>
  );
}
