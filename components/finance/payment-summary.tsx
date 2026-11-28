import { CalendarClock, CircleCheck, CircleDollarSign, Wallet } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { ChargeBadge } from "@/components/treasury/status-badges";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";
import type { StudentPaymentHistory } from "@/types/treasury";

/** สรุปการชำระเงินของผู้ใช้เอง — ใช้ได้เฉพาะข้อมูลของเจ้าของบัญชี */
export function StudentPaymentSummary({
  history,
  showRows = true,
  rowLimit = 6,
}: {
  history: StudentPaymentHistory;
  showRows?: boolean;
  rowLimit?: number;
}) {
  const { board } = history;
  const rows = [...board.rows].reverse().slice(0, rowLimit);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="สัปดาห์ที่ต้องชำระ"
          value={`${board.rows.length} สัปดาห์`}
          icon={<CalendarClock className="size-5" />}
          tone="sky"
          hint={`ชำระครบแล้ว ${board.paidWeeks} สัปดาห์`}
        />
        <StatCard
          label="ยอดที่ต้องจ่าย"
          value={baht(board.totalDue)}
          icon={<CircleDollarSign className="size-5" />}
          tone="brand"
          hint={`จ่ายแล้ว ${baht(board.totalPaid)}`}
        />
        <StatCard
          label="ยอดคงค้างของฉัน"
          value={baht(board.outstanding)}
          icon={<Wallet className="size-5" />}
          tone={board.outstanding > 0 ? "rose" : "emerald"}
          hint={`${board.openWeeks} สัปดาห์ที่ยังไม่ครบ`}
        />
        <StatCard
          label="สถานะการชำระ"
          value={board.outstanding > 0 ? "ยังมียอดค้าง" : "ครบถ้วน"}
          icon={<CircleCheck className="size-5" />}
          tone={board.outstanding > 0 ? "amber" : "emerald"}
          hint={board.waivedWeeks > 0 ? `ยกเว้น ${board.waivedWeeks} สัปดาห์` : "ไม่มีการยกเว้น"}
        />
      </div>

      {showRows ? (
        board.rows.length === 0 ? (
          <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ยังไม่มีรอบการชำระเงินของคุณ</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-3 py-2">สัปดาห์</th>
                  <th className="px-3 py-2">ครบกำหนด</th>
                  <th className="px-3 py-2 text-right">ต้องชำระ</th>
                  <th className="px-3 py-2 text-right">จ่ายแล้ว</th>
                  <th className="px-3 py-2">สถานะ</th>
                  <th className="px-3 py-2">วันที่รับเงิน</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.week_id} className="border-b border-line/70 last:border-0">
                    <td className="px-3 py-2 font-medium text-ink">สัปดาห์ที่ {row.week_no}</td>
                    <td className="px-3 py-2 text-xs text-muted">{formatDate(row.due_on)}</td>
                    <td className="px-3 py-2 text-right text-ink-soft">{baht(row.amount_due)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-emerald-700">{baht(row.amount_paid)}</td>
                    <td className="px-3 py-2">
                      <ChargeBadge status={row.status} />
                    </td>
                    <td className="px-3 py-2 text-xs text-muted">{row.paid_on ? formatDate(row.paid_on) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </div>
  );
}
