import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Variants map to intent, not decoration:
 * primary = the one main action in a region, secondary = everything else,
 * ghost = quiet toolbar actions, accent = links styled as buttons,
 * ai = asks the AI for something, danger = destroys data.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-ink text-ink-inverse shadow-xs hover:bg-ink/88",
        secondary: "border border-line-strong bg-surface text-ink shadow-xs hover:bg-surface-2",
        ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
        accent: "bg-accent text-white shadow-xs hover:bg-accent-hover",
        ai: "border border-ai-line bg-ai-soft text-ai hover:border-ai/40",
        danger: "border border-line-strong bg-surface text-neg hover:bg-neg-soft",
        "danger-solid": "bg-neg text-white hover:bg-neg/90",
        link: "h-auto px-0 text-accent underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-9 px-3.5 text-sm",
        lg: "h-11 px-5 text-[15px]",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export function Button({ className, variant, size, asChild = false, loading = false, children, disabled, ...props }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
          {children}
        </>
      )}
    </Comp>
  );
}

export default Button;
