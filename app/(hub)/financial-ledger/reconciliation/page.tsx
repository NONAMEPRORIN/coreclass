import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, ArrowLeft, CheckCircle2, Scale, ShieldCheck, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { FinanceSubnav } from "@/components/finance/finance-subnav";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { requireUser } from "@/lib/auth";
import { getReconciliationSummary } from "@/lib/queries/finance";
import { resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reconciliation Details" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ReconciliationPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reconciliation searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Reconciliation({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }

  const data = await getReconciliationSummary(context.classId);
  const latest = data.latest;
  const matched = data.rows.filter((row) => row.difference === 0).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="Reconciliation Details"
        description="ผลการตรวจสอบยอดเงินตามระบบเทียบกับเงินสดจริง — เปิดเผยเฉพาะสรุปที่สมาชิกควรเห็น ไม่เปิดเผยบันทึกภายในหรือข้อมูลส่วนบุคคลของผู้ตรวจ"
        breadcrumbs={[{ label: "Financial Ledger", href: "/financial-ledger" }, { label: "Reconciliation Details" }]}
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            <Link
              href="/financial-ledger"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
            >
              <ArrowLeft className="size-3.5" /> กลับภาพรวม
            </Link>
          </>
        }
      />

      <FinanceSubnav showPayments={user.role === "student"} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="ตรวจสอบล่าสุด"
          value={latest ? formatDate(latest.checked_on) : "ยังไม่มี"}
          icon={<Scale className="size-5" />}
          tone="brand"
          hint={latest ? (latest.resolved ? "ตรวจสอบและแก้ไขแล้ว" : "อยู่ระหว่างการตรวจสอบ") : "ยังไม่มีการบันทึก"}
        />
        <StatCard
          label="ครั้งที่ยอดตรงกัน"
          value={`${matched}/${data.rows.length}`}
          icon={<CheckCircle2 className="size-5" />}
          tone="emerald"
          hint="ยอดตามระบบเท่ากับเงินสดที่ตรวจพบ"
        />
        <StatCard
          label="ผลต่างที่ยังไม่ปิด"
          value={data.unresolved}
          icon={<AlertTriangle className="size-5" />}
          tone={data.unresolved > 0 ? "amber" : "emerald"}
          hint="อยู่ระหว่างการตรวจสอบ ไม่ใช่ข้อสรุปความผิด"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="สรุปผลตรวจสอบล่าสุด"
          description="ยอดตามระบบคำนวณจากรายการที่ post แล้วเท่านั้น"
        >
          {latest ? (
            <div className="border border-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">ตรวจเมื่อ {formatDate(latest.checked_on)}</p>
                <Badge tone={latest.resolved ? "success" : "warning"}>
                  {latest.resolved ? "ตรวจสอบและแก้ไขแล้ว" : "อยู่ระหว่างการตรวจสอบ"}
                </Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "ยอดตามระบบ", value: latest.system_balance, tone: "text-ink" },
                  { label: "เงินสดจริง", value: latest.cash_counted, tone: "text-ink" },
                  {
                    label: "ผลต่าง",
                    value: latest.difference,
                    tone: latest.difference === 0 ? "text-emerald-700" : "text-rose-600",
                  },
                ].map((item) => (
                  <div key={item.label} className="border border-line bg-surface-muted p-2.5">
                    <p className="text-[10px] leading-4 text-muted">{item.label}</p>
                    <p className={`mt-0.5 text-base font-bold ${item.tone}`}>{baht(item.value)}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-6 text-muted">
                {latest.notes ?? "ไม่มีการบันทึกคำอธิบายเพิ่มเติม"}
                {latest.resolved_at ? ` · ปิดผลต่างเมื่อ ${formatDate(latest.resolved_at)}` : ""}
              </p>
            </div>
          ) : (
            <EmptyState
              icon={<Scale className="size-6" />}
              title="ยังไม่มีการตรวจสอบยอดเงิน"
              description="เมื่อเหรัญญิกบันทึกผลการตรวจนับเงินสด ข้อมูลสรุปจะแสดงที่นี่"
            />
          )}
          <p className="mt-3 flex items-start gap-1.5 border border-line bg-surface-muted p-3 text-[11px] leading-5 text-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
            หากมีผลต่าง ระบบจะแสดงสถานะอย่างเป็นกลางและติดตามการแก้ไข — ไม่เปิดเผยบันทึกภายในหรือหลักฐานส่วนตัวของผู้เกี่ยวข้อง
          </p>
        </SectionCard>

        <SectionCard title="ประวัติการตรวจสอบ" description="ย้อนหลังสูงสุด 20 ครั้ง">
          {data.rows.length === 0 ? (
            <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ยังไม่มีประวัติ</p>
          ) : (
            <ul className="space-y-2">
              {data.rows.slice(0, 8).map((row) => (
                <li key={row.id} className="border border-line px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink">{formatDate(row.checked_on)}</span>
                    <Badge tone={row.difference === 0 ? "success" : row.resolved ? "info" : "warning"}>
                      {row.difference === 0 ? "ตรงกัน" : row.resolved ? "แก้ไขแล้ว" : baht(row.difference)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    ระบบ {baht(row.system_balance)} · เงินสด {baht(row.cash_counted)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {context.canManage ? (
            <Link
              href="/treasury/reconcile"
              className="mt-3 inline-flex text-xs font-semibold text-brand hover:underline"
            >
              ไปที่ Reconciliation &amp; Controls →
            </Link>
          ) : null}
        </SectionCard>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                <th className="px-4 py-3">วันที่ตรวจ</th>
                <th className="px-4 py-3 text-right">ยอดตามระบบ</th>
                <th className="px-4 py-3 text-right">เงินสดที่ตรวจพบ</th>
                <th className="px-4 py-3 text-right">ผลต่าง</th>
                <th className="px-4 py-3">สถานะ</th>
                <th className="px-4 py-3">คำอธิบาย</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-muted">
                    ยังไม่มีข้อมูลการตรวจสอบ
                  </td>
                </tr>
              ) : (
                data.rows.map((row) => (
                  <tr key={row.id} className="border-b border-line/70 last:border-0">
                    <td className="px-4 py-3 text-xs text-muted">{formatDate(row.checked_on)}</td>
                    <td className="px-4 py-3 text-right text-ink-soft">{baht(row.system_balance)}</td>
                    <td className="px-4 py-3 text-right text-ink-soft">{baht(row.cash_counted)}</td>
                    <td
                      className={
                        row.difference === 0
                          ? "px-4 py-3 text-right font-semibold text-emerald-700"
                          : "px-4 py-3 text-right font-semibold text-rose-600"
                      }
                    >
                      {row.difference === 0 ? "ตรงกัน" : baht(row.difference)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={row.resolved ? "success" : "warning"}>
                        {row.resolved ? "ตรวจสอบและแก้ไขแล้ว" : "อยู่ระหว่างการตรวจสอบ"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{row.notes ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
