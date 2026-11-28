import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  brand: "border-ink bg-brand text-ink",
  emerald: "border-ink bg-ink text-[#FFF8E8]",
  amber: "border-ink/20 bg-brand-soft text-ink",
  sky: "border-accent/20 bg-accent-soft text-accent",
  rose: "border-coral/30 bg-coral-soft text-rose-700",
  violet: "border-line bg-surface-muted text-ink",
} as const;

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "brand",
  className,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative min-w-0 overflow-hidden rounded-lg border-[3px] border-ink bg-surface p-4 shadow-[3px_3px_0_#111111]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
          <p className="mt-2 break-words text-[clamp(1.25rem,2vw,1.6rem)] font-bold leading-tight tracking-[-0.04em] text-ink tabular-nums">
            {value}
          </p>
          {hint ? <div className="mt-1.5 text-[11px] leading-4 text-muted">{hint}</div> : null}
        </div>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md border-2", TONES[tone])}>
          {icon}
        </span>
      </div>
    </div>
  );
}
