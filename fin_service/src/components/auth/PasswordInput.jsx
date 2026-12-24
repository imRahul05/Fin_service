import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const control =
  "h-10 w-full rounded-md border border-line-strong bg-surface pl-3 pr-11 text-sm text-ink placeholder:text-ink-3 shadow-xs outline-none transition-colors focus:border-accent focus:ring-3 focus:ring-ring disabled:opacity-60 aria-invalid:border-neg";

/** Password box with a show or hide button. Takes the same props as an input. */
export default function PasswordInput({ className, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={cn("relative", className)}>
      <input type={visible ? "text" : "password"} className={control} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-ink-3 transition-colors hover:text-ink"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
  );
}
