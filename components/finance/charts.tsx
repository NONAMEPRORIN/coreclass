import { baht, formatTHB } from "@/lib/treasury-ui";
import type { FinanceTrendMonth } from "@/types/treasury";

function monthLabel(month: string) {
  return new Intl.DateTimeFormat("th-TH", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

/** กราฟแท่งรายรับ–รายจ่ายรายเดือน (ข้อมูลจริงจาก Posted Ledger เท่านั้น) */
export function MonthlyFlowChart({ months }: { months: FinanceTrendMonth[] }) {
  const max = Math.max(1, ...months.map((month) => Math.max(month.income, month.expense)));

  return (
    <div className="space-y-4">
      {months.map((month) => (
        <div key={month.month}>
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span className="font-medium text-ink-soft">{monthLabel(month.month)}</span>
            <span className={month.net >= 0 ? "font-semibold text-emerald-700" : "font-semibold text-rose-600"}>
              สุทธิ {baht(month.net)}
            </span>
          </div>
          <div className="mt-1.5 space-y-1">
            {[
              { label: "รายรับ", value: month.income, bar: "bg-emerald-500", text: "text-emerald-700" },
              { label: "รายจ่าย", value: month.expense, bar: "bg-rose-500", text: "text-rose-600" },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2">
                <span className={`w-14 shrink-0 text-[10px] ${row.text}`}>{row.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                  <div
                    className={`h-full rounded-full ${row.bar}`}
                    style={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 4 : 0)}%` }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right text-[10px] text-ink-soft">{baht(row.value)}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** แนวโน้มยอดเงินคงเหลือรายเดือน — คำนวณจากยอดยกมา + รายการที่ post แล้ว */
export function BalanceTrendChart({ months }: { months: FinanceTrendMonth[] }) {
  if (months.length === 0) return null;

  const width = 640;
  const height = 180;
  const padX = 10;
  const padTop = 20;
  const padBottom = 26;
  const values = months.map((month) => month.balance);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const span = Math.max(1, max - min);
  const x = (index: number) => padX + (index * (width - padX * 2)) / Math.max(1, months.length - 1);
  const y = (value: number) => padTop + (1 - (value - min) / span) * (height - padTop - padBottom);
  const points = months.map((month, index) => `${x(index)},${y(month.balance)}`).join(" ");
  const area = `${padX},${height - padBottom} ${points} ${x(months.length - 1)},${height - padBottom}`;

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`แนวโน้มยอดเงินคงเหลือ ${months.length} เดือนล่าสุด`}
        className="h-auto w-full"
      >
        <defs>
          <linearGradient id="finance-balance-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((ratio) => (
          <line
            key={ratio}
            x1={padX}
            x2={width - padX}
            y1={padTop + ratio * (height - padTop - padBottom)}
            y2={padTop + ratio * (height - padTop - padBottom)}
            stroke="#e2e8f0"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
        ))}
        <polygon points={area} fill="url(#finance-balance-fill)" />
        <polyline
          points={points}
          fill="none"
          stroke="#6366f1"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {months.map((month, index) => (
          <circle
            key={month.month}
            cx={x(index)}
            cy={y(month.balance)}
            r="3.5"
            fill="#ffffff"
            stroke="#6366f1"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div
        className="mt-1 grid text-[10px] text-muted"
        style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
      >
        {months.map((month) => (
          <span key={month.month} className="text-center">
            {monthLabel(month.month)}
          </span>
        ))}
      </div>
      <figcaption className="mt-2 flex items-center justify-between text-[11px] text-muted">
        <span>ต่ำสุด {baht(min)}</span>
        <span>สูงสุด {baht(max)}</span>
        <span className="font-semibold text-ink">ล่าสุด {baht(values[values.length - 1])}</span>
      </figcaption>
    </figure>
  );
}

/** แนวโน้มการเก็บเงิน: รายรับที่รับจริงรายเดือน */
export function CollectionTrendChart({ months }: { months: FinanceTrendMonth[] }) {
  const max = Math.max(1, ...months.map((month) => month.income));
  const total = months.reduce((sum, month) => sum + month.income, 0);

  return (
    <div>
      <div className="flex h-[140px] items-end gap-2">
        {months.map((month) => (
          <div key={month.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[9px] text-muted">{formatTHB(month.income)}</span>
            <div
              className="w-full max-w-10 rounded-t-md bg-sky-500/80"
              style={{ height: `${Math.max((month.income / max) * 92, month.income > 0 ? 4 : 0)}px` }}
              title={`${monthLabel(month.month)} · ${baht(month.income)}`}
            />
            <span className="text-[10px] text-muted">{monthLabel(month.month)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted">
        รับเงินจริงในช่วงที่เลือก <span className="font-semibold text-ink">{baht(total)}</span> · อ้างอิงจากรายการ INCOME
        ที่บันทึกแล้วเท่านั้น
      </p>
    </div>
  );
}
