import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, CheckCircle2, CircleDollarSign, Scale, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ReconcileForm } from "@/components/treasury/governance-forms";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { requireUser } from "@/lib/auth";
import {
  getReconciliationData,
  getTreasurySummary,
  resolveTreasuryContext,
} from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "กระทบยอดเงินสด" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ReconcilePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reconcile searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Reconcile({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<Scale className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }
  if (!context.canManage) redirect("/financial-ledger?denied=treasury");

  const [data, summary] = await Promise.all([
    getReconciliationData(context.classId),
    getTreasurySummary(context.classId),
  ]);

  const last = data.rows[0] ?? null;
  const unresolved = data.rows.filter((row) => row.difference !== 0 && !row.resolved_at);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reconciliation & Controls"
        title="กระทบยอดเงินสดและการควบคุม"
        description="ตรวจเงินสดจริงเทียบกับยอดตามระบบ พร้อมแจ้งเตือนรายการเบิกที่อาจเกี่ยวข้องกันเพื่อให้ตรวจสอบ (ไม่ใช่การกล่าวหา)"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            <ReconcileForm classId={context.classId} systemBalance={summary?.balance ?? 0} />
          </>
        }
      />

      <TreasurySubnav />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="ยอดตามระบบ"
          value={baht(summary?.balance ?? 0)}
          icon={<Wallet className="size-5" />}
          tone="brand"
          hint="Opening + รายรับ − รายจ่าย ± ปรับปรุง"
        />
        <StatCard
          label="ผลตรวจล่าสุด"
          value={last ? (last.difference === 0 ? "ตรงกัน" : baht(last.difference)) : "—"}
          icon={<Scale className="size-5" />}
          tone={last && last.difference !== 0 ? "rose" : "emerald"}
          hint={last ? `${formatDate(last.checked_on)} · ${last.checker?.full_name ?? "—"}` : "ยังไม่มีการตรวจ"}
        />
        <StatCard
          label="ส่วนต่างที่ยังไม่แก้ไข"
          value={unresolved.length}
          icon={<AlertTriangle className="size-5" />}
          tone="amber"
          hint="ต้องระบุการดำเนินการแก้ไข"
        />
        <StatCard
          label="รายการแจ้งเตือน"
          value={data.alerts.length}
          icon={<CircleDollarSign className="size-5" />}
          tone="violet"
          hint="ตรวจสอบเพิ่มเติมตามความเหมาะสม"
        />
      </div>

      <SectionCard
        title="รายการเบิกที่ควรตรวจสอบเพิ่มเติม"
        description="ระบบตรวจความเกี่ยวข้องจากวันเดียวกัน ผู้ขอคนเดียวกัน วัตถุประสงค์ใกล้เคียง หรือจำนวนเงินใกล้เคียง"
      >
        {data.alerts.length === 0 ? (
          <div className="flex items-start gap-2 border border-line bg-surface-muted p-4 text-sm text-muted">
            <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" />
            ไม่พบรายการที่เข้าเกณฑ์แจ้งเตือนในช่วง 90 วันที่ผ่านมา
          </div>
        ) : (
          <ul className="space-y-3">
            {data.alerts.map((alert) => (
              <li key={`${alert.request_a}-${alert.request_b}`} className="border-2 border-ink/20 bg-brand-soft/60 p-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {alert.title_a} ({baht(alert.amount_a)}) ↔ {alert.title_b} ({baht(alert.amount_b)})
                    </p>
                    <p className="mt-1 text-[11px] text-muted">วันที่ {formatDate(alert.request_day)}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {alert.reasons.map((reason) => (
                        <span
                          key={reason}
                          className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200"
                        >
                          {reason}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] leading-5 text-muted">
                      เป็นเพียงสัญญาณให้ตรวจสอบ ไม่ได้หมายความว่าทุจริต — ให้ตรวจเอกสารและสอบถามผู้เกี่ยวข้องก่อนสรุป
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
      <Card>
        <div className="border-b border-line p-5">
          <h2 className="text-base font-semibold text-ink">ประวัติการตรวจนับเงินสด</h2>
          <p className="mt-1 text-sm text-muted">ยอดตามระบบ ยอดเงินสดจริง ส่วนต่าง และการดำเนินการแก้ไข</p>
        </div>
        {data.rows.length === 0 ? (
          <EmptyState icon={<Scale className="size-6" />} title="ยังไม่มีการตรวจนับ" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-4 py-3">วันที่ตรวจ</th>
                  <th className="px-4 py-3">ผู้ตรวจ</th>
                  <th className="px-4 py-3">ยอดตามระบบ</th>
                  <th className="px-4 py-3">เงินสดจริง</th>
                  <th className="px-4 py-3">ส่วนต่าง</th>
                  <th className="px-4 py-3">บันทึก / การแก้ไข</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id} className="border-b border-line/70 last:border-0">
                    <td className="px-4 py-3 text-xs text-muted">{formatDate(row.checked_on)}</td>
                    <td className="px-4 py-3 text-xs text-muted">{row.checker?.full_name ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-soft">{baht(row.system_balance)}</td>
                    <td className="px-4 py-3 text-ink-soft">{baht(row.cash_counted)}</td>
                    <td
                      className={
                        row.difference === 0
                          ? "px-4 py-3 font-semibold text-emerald-700"
                          : "px-4 py-3 font-semibold text-rose-600"
                      }
                    >
                      {row.difference === 0 ? "ตรงกัน" : baht(row.difference)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      <p>{row.notes ?? "—"}</p>
                      {row.resolution_note ? (
                        <p className="mt-1 text-emerald-700">แก้ไข: {row.resolution_note}</p>
                      ) : row.difference !== 0 ? (
                        <p className="mt-1 text-amber-700">ยังไม่ระบุการแก้ไข</p>
                      ) : null}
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
