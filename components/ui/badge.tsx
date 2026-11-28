import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

const TONES: Record<BadgeTone, string> = {
  neutral: "border-line bg-surface-muted text-ink-soft",
  brand: "border-ink bg-brand text-ink",
  success: "border-ink bg-ink text-[#FFF8E8]",
  warning: "border-ink/20 bg-brand-soft text-ink",
  danger: "border-coral/50 bg-coral-soft text-rose-700",
  info: "border-accent/30 bg-accent-soft text-accent",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-bold tracking-[0.01em]",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Dot({ className }: { className?: string }) {
  return <span className={cn("size-1.5 border border-ink", className)} />;
}
