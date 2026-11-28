import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Banknote, Lock, ReceiptText, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { StudentPaymentSummary } from "@/components/finance/payment-summary";
import { FeePaymentForm } from "@/components/treasury/fee-forms";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { requireUser } from "@/lib/auth";
import { getStudentAccount } from "@/lib/queries/finance";
import { getTreasurySettings, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";
import type { TreasuryChargeStatus, TreasuryOpenCharge } from "@/types/treasury";

export const metadata: Metadata = { title: "Student Payment History" };

type Params = Promise<{ studentId: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function StudentAccountPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StudentAccount params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function chargeStatus(status: string): TreasuryChargeStatus {
  if (status === "paid" || status === "partial" || status === "waived" || status === "adjusted") return status;
  return "unpaid";
}

async function StudentAccount({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const user = await requireUser();
  const { studentId } = await params;
  const query = await searchParams;
  const context = await resolveTreasuryContext(user, first(query.class));

  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }
  if (!context.canManage) redirect("/financial-ledger?denied=treasury");

  const [account, settings] = await Promise.all([
    getStudentAccount(context.classId, studentId),
    getTreasurySettings(context.classId),
  ]);
  if (!account) notFound();

  const openCharges: TreasuryOpenCharge[] = account.board.rows
    .filter((row) => ["unpaid", "partial", "adjusted", "overdue"].includes(row.status))
    .map((row) => ({
      id: row.week_id,
      student_id: account.student.id,
      amount_due: row.amount_due,
      amount_paid: row.amount_paid,
      status: chargeStatus(row.status),
      week_no: row.week_no,
      starts_on: row.starts_on,
      due_on: row.due_on,
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Weekly Fee Board"
        title={account.student.full_name}
        description="ประวัติการชำระเงินรายบุคคล — เฉพาะเหรัญญิกของห้องเท่านั้นที่เข้าถึงข้อมูลนี้ได้"
        breadcrumbs={[
          { label: "Class Treasury", href: "/treasury" },
          { label: "Weekly Fee Board", href: "/treasury/fees" },
          { label: account.student.full_name },
        ]}
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            <Link
              href={`/treasury/fees?class=${context.classId}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
            >
              <ArrowLeft className="size-3.5" /> กลับบอร์ดค่าห้อง
            </Link>
            <FeePaymentForm
              classId={context.classId}
              students={[{ id: account.student.id, full_name: account.student.full_name }]}
              openCharges={openCharges}
              allowPartial={settings?.allow_partial_payment ?? false}
              defaultStudentId={account.student.id}
              triggerVariant="primary"
            />
          </>
        }
      />

      <TreasurySubnav />

      <StudentPaymentSummary history={account} rowLimit={60} />

      <SectionCard
        title="ประวัติการรับเงิน"
        description="การจัดสรรเงินไปยังสัปดาห์ต่าง ๆ และผู้รับเงิน"
        action={<ReceiptText className="size-4 text-muted" />}
      >
        {account.payments.length === 0 ? (
          <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ยังไม่มีประวัติการชำระเงิน</p>
        ) : (
          <div className="space-y-3">
            {account.payments.map((payment) => (
              <div key={payment.id} className="border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">รับเงิน {baht(payment.amount)}</p>
                  <p className="text-[11px] text-muted">
                    {formatDate(payment.paid_on)} · ผู้รับเงิน {payment.receiver?.full_name ?? "—"}
                  </p>
                </div>
                {payment.allocations.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {payment.allocations.map((allocation) => (
                      <span
                        key={allocation.charge_id}
                        className="border border-line bg-surface-muted px-2 py-1 text-[11px] text-ink-soft"
                      >
                        สัปดาห์ที่ {allocation.week_no} · {baht(allocation.amount)}
                      </span>
                    ))}
                  </div>
                ) : null}
                {payment.note ? <p className="mt-2 text-[11px] text-muted">หมายเหตุ: {payment.note}</p> : null}
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 flex items-start gap-1.5 border border-line bg-surface-muted p-3 text-[11px] leading-5 text-muted">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
          ข้อมูลนี้เป็นข้อมูลส่วนบุคคลของนักเรียน — ห้ามเผยแพร่ต่อบุคคลที่ไม่มีสิทธิ์
        </p>
      </SectionCard>

      <p className="flex items-start gap-2 border border-line bg-white p-4 text-[11px] leading-6 text-muted">
        <Banknote className="mt-0.5 size-4 shrink-0 text-emerald-600" />
        การบันทึกการรับเงินจะสร้างรายการ INCOME ใน Ledger และบันทึกผู้รับเงินโดยอัตโนมัติ — ไม่สามารถบันทึกซ้ำในสัปดาห์เดียวกันได้
      </p>
    </div>
  );
}
