import { cn, percent } from "@/lib/utils";

const TONES = {
  brand: "bg-brand",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  sky: "bg-sky-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
} as const;

export function Progress({
  value,
  tone = "brand",
  className,
}: {
  value: number;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  const safe = Math.min(100, Math.max(0, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", TONES[tone])}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function Donut({
  value,
  total,
  size = 132,
  label,
  sublabel,
  color = "#4f46e5",
}: {
  value: number;
  total: number;
  size?: number;
  label?: string;
  sublabel?: string;
  color?: string;
}) {
  const pct = percent(value, total);
  const radius = (size - 14) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#eef0f7" strokeWidth={12} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tracking-tight text-ink">{label ?? `${pct}%`}</span>
        {sublabel ? <span className="mt-0.5 text-[11px] text-muted">{sublabel}</span> : null}
      </div>
    </div>
  );
}

export function MiniBars({ values, color = "#4f46e5" }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-16 items-end gap-1.5">
      {values.map((value, index) => (
        <div
          key={index}
          className="flex-1 rounded-t-md transition-all duration-500"
          style={{
            height: `${Math.max(8, (value / max) * 100)}%`,
            backgroundColor: color,
            opacity: 0.35 + (value / max) * 0.65,
          }}
        />
      ))}
    </div>
  );
}
