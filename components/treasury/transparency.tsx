import Link from "next/link";
import { BarChart3, CheckCircle2, ShieldCheck, Vote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SectionCard } from "@/components/ui/card";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";
import type { TreasuryTransparencyData } from "@/types/treasury";

/**
 * การเปิดเผยข้อมูลการเงินให้นักเรียนทุกคน:
 * สรุปการกระทบยอด + รายการที่ควรตรวจสอบ + โหวตที่เปิดอยู่ + สรุปรายเดือน
 */
export function TreasuryTransparency({
  data,
  canManage,
}: {
  data: TreasuryTransparencyData;
  canManage: boolean;
}) {
  const latest = data.reconciliations[0] ?? null;
  const maxMonth = Math.max(1, ...data.months.map((month) => Math.max(month.income, month.expense)));

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="ความโปร่งใส: การกระทบยอดเงินสด"
          description="สมาชิกทุกคนเห็นผลสรุปการตรวจสอบได้ โดยไม่เปิดเผยบันทึกภายในหรือข้อมูลส่วนบุคคลของผู้ตรวจ"
          action={
            canManage ? (
              <Link href="/treasury/reconcile" className="text-xs font-semibold text-brand hover:underline">
                ประวัติทั้งหมด →
              </Link>
            ) : null
          }
        >
          {latest ? (
            <div className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-ink">ตรวจล่าสุด {formatDate(latest.checked_on)}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{latest.notes ?? "ไม่มีการบันทึกเพิ่มเติม"}</p>
                </div>
                <Badge tone={latest.resolved ? "success" : "warning"}>
                  {latest.resolved ? "ตรวจสอบและแก้ไขแล้ว" : "รอการตรวจสอบ"}
                </Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "ยอดตามระบบ", value: latest.system_balance, tone: "text-ink" },
                  { label: "เงินสดจริง", value: latest.cash_counted, tone: "text-ink" },
                  {
                    label: "ส่วนต่าง",
                    value: latest.difference,
                    tone: latest.difference === 0 ? "text-emerald-700" : "text-rose-600",
                  },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg bg-canvas p-2">
                    <p className="text-[10px] uppercase tracking-wide text-muted">{item.label}</p>
                    <p className={`mt-0.5 text-sm font-bold ${item.tone}`}>
                      {item.label === "ส่วนต่าง" && item.value > 0 ? "+" : ""}
                      {baht(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-canvas p-4 text-sm text-muted">ยังไม่มีการบันทึกการตรวจนับเงินสด</p>
          )}

          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <ShieldCheck className="size-3.5 text-amber-500" /> รายการที่ระบบแนะนำให้ตรวจสอบเพิ่มเติม
            </p>
            {data.alerts.length === 0 ? (
              <p className="mt-2 text-xs text-muted">ไม่พบรายการที่เข้าเกณฑ์ใน 180 วันล่าสุด</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.alerts.slice(0, 3).map((alert) => (
                  <li key={`${alert.request_a}-${alert.request_b}`} className="rounded-lg border border-line/70 p-2.5">
                    <p className="text-xs font-medium text-ink">
                      {alert.title_a} ({baht(alert.amount_a)}) · {alert.title_b} ({baht(alert.amount_b)})
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {formatDate(alert.request_day)} · {alert.reasons.join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[11px] leading-4 text-muted">
              ข้อมูลนี้เป็นเพียงการชี้จุดที่ควรตรวจสอบ ไม่ได้ระบุว่ามีการทุจริต และไม่เปิดเผยผู้ขอหรือผู้มีส่วนได้ส่วนเสีย
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="โหวตที่เปิดอยู่"
          description="นักเรียนเห็นจำนวนผู้มีสิทธิ์ ผลรวมคะแนน และสถานะการลงคะแนนของตนเอง"
        >
          {data.openVotes.length === 0 ? (
            <p className="rounded-xl bg-canvas p-4 text-sm text-muted">ยังไม่มีรายการที่เปิดให้โหวต</p>
          ) : (
            <ul className="space-y-3">
              {data.openVotes.map((vote) => (
                <li key={vote.id} className="rounded-xl border border-line p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{vote.title}</p>
                    <span className="text-sm font-bold text-ink">{baht(vote.amount)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    ผู้มีสิทธิ์ {vote.membership_snapshot} คน · เห็นชอบ {vote.student_approved} · ไม่เห็นชอบ{" "}
                    {vote.student_rejected} · งดออกเสียง {vote.student_abstained}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    เหรัญญิกเห็นชอบ {vote.treasurer_approved}
                    {vote.treasurer_rejected ? ` · ไม่เห็นชอบ ${vote.treasurer_rejected}` : ""} · ต้องได้ &gt; 50%
                    ของผู้มีสิทธิ์
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {vote.student_vote_deadline ? (
                      <Badge tone="warning">ถึง {formatDate(vote.student_vote_deadline)}</Badge>
                    ) : null}
                    <Badge tone={vote.my_vote ? "success" : "neutral"}>
                      <Vote className="size-3" />
                      {vote.my_vote === "approve"
                        ? "คุณเห็นชอบแล้ว"
                        : vote.my_vote === "reject"
                          ? "คุณไม่เห็นชอบแล้ว"
                          : vote.my_vote === "abstain"
                            ? "คุณงดออกเสียง"
                            : "คุณยังไม่ได้ลงคะแนน"}
                    </Badge>
                    <Link
                      href={`/treasury/expenses/${vote.id}`}
                      className="text-[11px] font-semibold text-brand hover:underline"
                    >
                      ไปลงคะแนน →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="รายรับ–รายจ่ายรายเดือน"
        description="อ้างอิงเฉพาะรายการที่ลงบัญชีแล้ว (6 เดือนล่าสุด) — เงินที่ยังไม่ได้รับจริงไม่นับเป็นรายรับ"
        action={<BarChart3 className="size-4 text-muted" />}
      >
        {data.months.length === 0 ? (
          <p className="rounded-xl bg-canvas p-4 text-sm text-muted">ยังไม่มีรายการบัญชีใน 6 เดือนล่าสุด</p>
        ) : (
          <div className="space-y-3">
            {data.months.map((month) => (
              <div key={month.month}>
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>
                    {new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" }).format(
                      new Date(`${month.month}-01T00:00:00Z`),
                    )}
                  </span>
                  <span className={month.net >= 0 ? "font-semibold text-emerald-700" : "font-semibold text-rose-600"}>
                    สุทธิ {baht(month.net)}
                  </span>
                </div>
                <div className="mt-1 space-y-1">
                  {[
                    { label: "รายรับ", value: month.income, bar: "bg-emerald-500", text: "text-emerald-700" },
                    { label: "รายจ่าย", value: month.expense, bar: "bg-rose-500", text: "text-rose-600" },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center gap-2">
                      <span className={`w-14 text-[10px] ${row.text}`}>{row.label}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                        <div
                          className={`h-full rounded-full ${row.bar}`}
                          style={{ width: `${Math.max((row.value / maxMonth) * 100, row.value > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                      <span className="w-20 text-right text-[10px] text-ink-soft">{baht(row.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
          <CheckCircle2 className="size-3.5 text-emerald-600" />
          ยอดคงเหลือในภาพรวมอ้างอิง Posted Ledger Transactions จริงเท่านั้น
        </p>
      </SectionCard>
    </div>
  );
}
