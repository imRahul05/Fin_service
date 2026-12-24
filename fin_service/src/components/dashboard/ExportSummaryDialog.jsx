import { useId, useState } from "react";
import { Copy, Download } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";

/**
 * Shows the plain-text summary and lets the person copy it or save it as a
 * .txt file. `buildText(includeAdvice)` returns the text; `fileName` names it.
 */
export default function ExportSummaryDialog({ open, onOpenChange, buildText, hasAdvice, fileName }) {
  const [includeAdvice, setIncludeAdvice] = useState(true);
  const { toast } = useToast();
  const switchId = useId();
  const text = open ? buildText(hasAdvice && includeAdvice) : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Summary copied" });
    } catch {
      toast({ title: "Couldn't copy", description: "Your browser blocked the clipboard. Use Download instead.", tone: "error" });
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: "Summary downloaded", description: fileName });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Export summary"
      description="Your key figures, FinScore and next steps as plain text."
      footer={
        <>
          <Button variant="secondary" onClick={copy}>
            <Copy aria-hidden="true" />
            Copy
          </Button>
          <Button variant="primary" onClick={download}>
            <Download aria-hidden="true" />
            Download .txt
          </Button>
        </>
      }
    >
      {hasAdvice && (
        <div className="mb-4 flex items-center justify-between gap-4 rounded-md border border-line px-3.5 py-3">
          <label htmlFor={switchId} className="text-sm text-ink-2">
            Include the AI advice
          </label>
          <Switch id={switchId} checked={includeAdvice} onCheckedChange={setIncludeAdvice} />
        </div>
      )}
      <pre className="max-h-[52dvh] overflow-auto rounded-md border border-line bg-surface-2 p-4 font-mono text-xs leading-5 whitespace-pre-wrap text-ink-2">
        {text}
      </pre>
    </Dialog>
  );
}
