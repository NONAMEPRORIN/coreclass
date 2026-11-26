"use client";

import { useMemo, useState } from "react";
import { Receipt } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { ChargeAdjustForm, FeePaymentForm } from "@/components/treasury/fee-forms";
import { ChargeBadge } from "@/components/treasury/status-badges";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";
import type { TreasuryCollectionRow, TreasuryOpenCharge } from "@/types/treasury";

export function CollectionBoard({
  classId,
  rows,
  students,
  openCharges,
  allowPartial,
  isAuthority,
}: {
  classId: string;
  rows: TreasuryCollectionRow[];
  students: { id: string; full_name: string; avatar_url: string | null }[];
  openCharges: TreasuryOpenCharge[];
  allowPartial: boolean;
  isAuthority: boolean;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (search && !row.full_name.toLowerCase().includes(search)) return false;
      return true;
    });
  }, [rows, query, status]);

  const collected = filtered.reduce((sum, row) => sum + row.amount_paid, 0);
  const outstanding = filtered.reduce((sum, row) => sum + Math.max(0, row.balance), 0);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ค้นหาชื่อนักเรียน…"
          aria-label="ค้นหาชื่อนักเรียน"
          className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70 hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/10 lg:max-w-xs"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="กรองสถานะ"
          className="h-11 rounded-xl border border-line bg-white px-3 pr-8 text-sm font-medium text-ink-soft shadow-sm outline-none transition hover:border-slate-300 focus:border-brand"
        >
          <option value="">ทุกสถานะ</option>
          <option value="paid">ชำระแล้ว</option>
          <option value="partial">ชำระบางส่วน</option>
          <option value="unpaid">ยังไม่ชำระ</option>
          <option value="overdue">ค้างชำระ</option>
          <option value="waived">ยกเว้น</option>
        </select>
        <div className="flex flex-wrap gap-4 text-xs text-muted lg:ml-auto">
          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
            เก็บได้ {baht(collected)}
          </span>
          <span className="rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
            ค้าง {baht(outstanding)}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="size-6" />}
          title="ไม่พบรายการ"
          description="ลองปรับคำค้นหาหรือตัวกรองสถานะ"
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                <th className="px-4 py-3">สมาชิก</th>
                <th className="px-4 py-3">สัปดาห์</th>
                <th className="px-4 py-3">ต้องชำระ</th>
                <th className="px-4 py-3">ชำระแล้ว</th>
                <th className="px-4 py-3">คงเหลือ</th>
                <th className="px-4 py-3">สถานะ</th>
                <th className="px-4 py-3">ผู้บันทึก / วันที่</th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.charge_id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={row.full_name} src={row.avatar_url} size="xs" />
                      <span className="font-semibold text-ink">{row.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    <p className="font-medium">สัปดาห์ที่ {row.week_no}</p>
                    <p className="text-[11px] text-muted">ครบกำหนด {formatDate(row.due_on)}</p>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{baht(row.amount_due)}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-700">{baht(row.amount_paid)}</td>
                  <td className="px-4 py-3 font-semibold text-ink">{baht(Math.max(0, row.balance))}</td>
                  <td className="px-4 py-3">
                    <ChargeBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {row.recorded_by ? (
                      <>
                        <p>{row.recorded_by}</p>
                        <p>{row.paid_on ? formatDate(row.paid_on) : "-"}</p>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {["unpaid", "partial", "adjusted"].includes(row.status) ? (
                        <FeePaymentForm
                          classId={classId}
                          students={students}
                          openCharges={openCharges}
                          allowPartial={allowPartial}
                          defaultStudentId={row.student_id}
                          defaultChargeId={row.charge_id}
                          triggerLabel="รับเงิน"
                          triggerVariant="soft"
                        />
                      ) : null}
                      {isAuthority && ["unpaid", "partial", "adjusted"].includes(row.status) ? (
                        <>
                          <ChargeAdjustForm
                            mode="waive"
                            charge={{
                              id: row.charge_id,
                              studentName: row.full_name,
                              weekNo: row.week_no,
                              amountDue: row.amount_due,
                              amountPaid: row.amount_paid,
                            }}
                          />
                          <ChargeAdjustForm
                            mode="adjust"
                            charge={{
                              id: row.charge_id,
                              studentName: row.full_name,
                              weekNo: row.week_no,
                              amountDue: row.amount_due,
                              amountPaid: row.amount_paid,
                            }}
                          />
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
