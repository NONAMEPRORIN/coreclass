import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Banknote, CalendarDays, CircleDollarSign, Download, ReceiptText, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { CollectionBoard } from "@/components/treasury/collection-board";
import { FeePaymentForm, GenerateWeeksForm } from "@/components/treasury/fee-forms";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { requireUser } from "@/lib/auth";
import { getCollectionData, getTreasurySettings, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "แดชบอร์ดเก็บเงิน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function CollectionsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Collections searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Collections({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  if (!context.classId) {
    return <EmptyState icon={<Banknote className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }
  if (!context.canManage) redirect("/financial-ledger?denied=treasury");

  const [data, settings] = await Promise.all([
    getCollectionData(context.classId, first(params.week)),
    getTreasurySettings(context.classId),
  ]);

  const rows = data.rows;
  const due = rows.reduce((sum, row) => sum + row.amount_due, 0);
  const collected = rows.reduce((sum, row) => sum + row.amount_paid, 0);
  const outstanding = rows.reduce((sum, row) => sum + Math.max(0, row.balance), 0);
  const paidCount = rows.filter((row) => row.status === "paid").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Collection Desk"
        title="แดชบอร์ดเก็บเงินรายสัปดาห์"
        description="บันทึกการรับเงินสดจากนักเรียน เลือกได้หลายสัปดาห์พร้อมกัน ระบบบันทึกผู้รับเงินและปรับบัญชีให้อัตโนมัติ"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {data.selected ? (
              <a
                href={`/treasury/collections/export?class=${context.classId}&week=${data.selected.id}`}
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                <Download className="size-4" /> ส่งออก CSV
              </a>
            ) : null}
            <GenerateWeeksForm classId={context.classId} />
            <FeePaymentForm
              classId={context.classId}
              students={data.students}
              openCharges={data.openCharges}
              allowPartial={settings?.allow_partial_payment ?? false}
              triggerLabel="บันทึกการรับเงิน"
              triggerVariant="primary"
            />
          </>
        }
      />

      <TreasurySubnav />

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-muted">
            <CalendarDays className="size-4" /> รอบสัปดาห์
          </span>
          {data.weeks.length === 0 ? (
            <span className="text-xs text-muted">ยังไม่มีรอบ — กด “สร้างรอบสัปดาห์” เพื่อเริ่มต้น</span>
          ) : (
            data.weeks.map((week) => (
              <Link
                key={week.id}
                href={`/treasury/collections?class=${context.classId}&week=${week.id}`}
                className={cn(
                  "rounded-md border-2 px-3 py-1.5 text-xs font-semibold transition",
                  data.selected?.id === week.id
                    ? "border-ink bg-brand text-ink shadow-[2px_2px_0_#111111]"
                    : "border-ink/20 bg-white text-ink-soft hover:border-ink hover:bg-brand-soft",
                )}
              >
                สัปดาห์ {week.week_no}
              </Link>
            ))
          )}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="ยอดที่ต้องเก็บในรอบนี้"
          value={baht(due)}
          icon={<CircleDollarSign className="size-5" />}
          tone="brand"
          hint={data.selected ? `ครบกำหนด ${formatDate(data.selected.due_on)}` : "ยังไม่เลือกรอบ"}
        />
        <StatCard
          label="เก็บได้แล้ว"
          value={baht(collected)}
          icon={<Banknote className="size-5" />}
          tone="emerald"
          hint={`${paidCount}/${rows.length} คนชำระครบ`}
        />
        <StatCard
          label="ยอดค้างในรอบนี้"
          value={baht(outstanding)}
          icon={<ReceiptText className="size-5" />}
          tone="rose"
          hint="ยังไม่ชำระหรือชำระบางส่วน"
        />
        <StatCard
          label="อัตราเก็บเงินรอบนี้"
          value={`${due === 0 ? 0 : Math.round((collected / due) * 100)}%`}
          icon={<TrendingUp className="size-5" />}
          tone="violet"
          hint={data.selected ? `สมาชิก ${data.selected.membership_snapshot} คน` : ""}
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
          <div>
            <h2 className="text-base font-semibold text-ink">รายชื่อสมาชิกและการชำระ</h2>
            <p className="mt-0.5 text-xs text-muted">
              {data.selected
                ? `รอบสัปดาห์ที่ ${data.selected.week_no} · ${formatDate(data.selected.starts_on)} – ${formatDate(data.selected.due_on)}`
                : "ยังไม่มีรอบสัปดาห์"}
            </p>
          </div>
          {settings?.allow_partial_payment ? (
            <Badge tone="info">เปิดให้ชำระบางส่วน</Badge>
          ) : (
            <Badge tone="neutral">ต้องชำระเต็มจำนวน</Badge>
          )}
        </div>
        <CollectionBoard
          classId={context.classId}
          rows={rows}
          students={data.students}
          openCharges={data.openCharges}
          allowPartial={settings?.allow_partial_payment ?? false}
          isAuthority={context.isAuthority}
        />
      </Card>

      <Card>
        <div className="border-b border-line p-4">
          <h2 className="text-base font-semibold text-ink">ประวัติการรับเงินล่าสุด</h2>
          <p className="mt-0.5 text-xs text-muted">ผู้รับเงิน วันที่รับจริง และจำนวนเงินที่บันทึก</p>
        </div>
        {data.payments.length === 0 ? (
          <EmptyState icon={<ReceiptText className="size-6" />} title="ยังไม่มีประวัติการรับเงิน" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-4 py-3">นักเรียน</th>
                  <th className="px-4 py-3">จำนวน</th>
                  <th className="px-4 py-3">วันที่รับจริง</th>
                  <th className="px-4 py-3">ผู้รับเงิน</th>
                  <th className="px-4 py-3">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-line/70 last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{payment.student?.full_name ?? "—"}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">{baht(payment.amount)}</td>
                    <td className="px-4 py-3 text-xs text-muted">{formatDate(payment.paid_on)}</td>
                    <td className="px-4 py-3 text-xs text-muted">{payment.receiver?.full_name ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted">{payment.note ?? "—"}</td>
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
