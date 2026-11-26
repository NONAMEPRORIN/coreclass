import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarClock, CircleCheck, CircleDollarSign, Lock, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { ChargeBadge } from "@/components/treasury/status-badges";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { requireUser } from "@/lib/auth";
import { getStudentFeeBoard, listClassStudents, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht, CHARGE_STATUS_META } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "บอร์ดการชำระเงิน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function FeeBoardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FeeBoard searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function FeeBoard({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }

  const isStudent = user.role === "student";
  const students = isStudent ? [] : await listClassStudents(context.classId);
  const targetId = isStudent ? user.id : first(params.student) ?? students[0]?.id ?? null;

  if (!targetId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่มีนักเรียนในห้องนี้" />;
  }

  const board = await getStudentFeeBoard(targetId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Weekly Fee Board"
        title="บอร์ดการชำระเงินรายสัปดาห์"
        description={
          isStudent
            ? "ประวัติการชำระเงินของคุณเท่านั้น — เพื่อนร่วมห้องไม่สามารถเห็นข้อมูลนี้ได้"
            : "มุมมองสำหรับครู/ผู้ดูแลระบบเพื่อตรวจสอบประวัติการชำระเงินของนักเรียน"
        }
        actions={<TreasuryClassSwitcher classes={context.classes} current={context.classId} />}
      />

      {!isStudent ? (
        <Card className="p-4">
          <form method="get" className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-ink-soft" htmlFor="student">
              เลือกนักเรียน
              <Select id="student" name="student" defaultValue={targetId} className="mt-1 min-w-[220px]">
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name}
                  </option>
                ))}
              </Select>
            </label>
            <Button type="submit" size="sm">
              แสดงบอร์ด
            </Button>
            <p className="text-xs text-muted">ข้อมูลการชำระเงินของนักเรียนแต่ละคนถูกจำกัดสิทธิ์ตามบทบาท</p>
          </form>
        </Card>
      ) : (
        <div className="flex items-start gap-2 rounded-xl border border-line bg-white p-3 text-xs text-muted">
          <Lock className="mt-0.5 size-4 shrink-0 text-slate-400" />
          ระบบแสดงเฉพาะประวัติของคุณ และไม่เปิดเผยข้อมูลการชำระเงินของสมาชิกคนอื่น
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="ยอดที่ต้องชำระทั้งหมด"
          value={baht(board.totalDue)}
          icon={<CircleDollarSign className="size-5" />}
          tone="brand"
          hint={`${board.rows.length} สัปดาห์`}
        />
        <StatCard
          label="ชำระแล้ว"
          value={baht(board.totalPaid)}
          icon={<CircleCheck className="size-5" />}
          tone="emerald"
          hint={`${board.paidWeeks} สัปดาห์ที่ชำระครบ`}
        />
        <StatCard
          label="ยอดคงค้าง"
          value={baht(board.outstanding)}
          icon={<CalendarClock className="size-5" />}
          tone="rose"
          hint={`${board.openWeeks} สัปดาห์ที่ยังไม่ครบ`}
        />
        <StatCard
          label="ยกเว้นค่าบำรุง"
          value={`${board.waivedWeeks} สัปดาห์`}
          icon={<Wallet className="size-5" />}
          tone="sky"
          hint="ต้องมีผู้อนุมัติและเหตุผล"
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
          <h2 className="text-base font-semibold text-ink">รายละเอียดรายสัปดาห์</h2>
          <div className="flex flex-wrap gap-2 text-[11px] text-muted">
            {(["paid", "partial", "unpaid", "overdue", "waived", "adjusted"] as const).map((status) => (
              <span key={status} className="inline-flex items-center gap-1">
                <span className={`size-1.5 rounded-full ${CHARGE_STATUS_META[status].dot}`} />
                {CHARGE_STATUS_META[status].label}
              </span>
            ))}
          </div>
        </div>
        {board.rows.length === 0 ? (
          <EmptyState
            icon={<Wallet className="size-6" />}
            title="ยังไม่มีภาระการชำระเงิน"
            description="ผู้ดูแลการเงินยังไม่ได้สร้างรอบสัปดาห์สำหรับห้องนี้"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-4 py-3">สัปดาห์</th>
                  <th className="px-4 py-3">รอบ / ครบกำหนด</th>
                  <th className="px-4 py-3">ต้องชำระ</th>
                  <th className="px-4 py-3">ชำระแล้ว</th>
                  <th className="px-4 py-3">คงเหลือ</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-4 py-3">วันที่จ่ายจริง</th>
                  <th className="px-4 py-3">ผู้บันทึกรับเงิน</th>
                  <th className="px-4 py-3">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {board.rows.map((row) => (
                  <tr key={row.week_id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                    <td className="px-4 py-3 font-semibold text-ink">สัปดาห์ที่ {row.week_no}</td>
                    <td className="px-4 py-3 text-xs text-muted">
                      <p>{formatDate(row.starts_on)}</p>
                      <p>ครบกำหนด {formatDate(row.due_on)}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{baht(row.amount_due)}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">{baht(row.amount_paid)}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{baht(Math.max(0, row.balance))}</td>
                    <td className="px-4 py-3">
                      <ChargeBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {row.paid_on ? formatDate(row.paid_on) : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{row.recorded_by ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {row.waiver_reason ? `ยกเว้น: ${row.waiver_reason}` : row.note ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
