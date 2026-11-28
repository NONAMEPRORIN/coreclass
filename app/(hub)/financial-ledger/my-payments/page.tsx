import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Lock, ReceiptText, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { FinanceSubnav } from "@/components/finance/finance-subnav";
import { StudentPaymentSummary } from "@/components/finance/payment-summary";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { requireUser } from "@/lib/auth";
import { getPaymentHistory } from "@/lib/queries/finance";
import { resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "My Payment History" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function MyPaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MyPayments searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function MyPayments({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  if (user.role !== "student") {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Financial Ledger"
          title="My Payment History"
          description="หน้านี้แสดงเฉพาะข้อมูลการชำระเงินของบัญชีนักเรียนเจ้าของข้อมูลเท่านั้น"
          breadcrumbs={[{ label: "Financial Ledger", href: "/financial-ledger" }, { label: "My Payment History" }]}
        />
        <EmptyState
          icon={<Lock className="size-6" />}
          title="ไม่มีข้อมูลการชำระเงินส่วนตัวสำหรับบทบาทนี้"
          description="ครูและผู้ดูแลระบบดูยอดรวมของห้องได้จาก Financial Ledger แต่ไม่สามารถเข้าถึงรายชื่อหรือสถานะการชำระเงินของนักเรียนรายบุคคล"
          action={
            <Link href="/financial-ledger" className="text-xs font-semibold text-brand hover:underline">
              กลับไป Financial Ledger →
            </Link>
          }
        />
      </div>
    );
  }

  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }

  const history = await getPaymentHistory(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="My Payment History"
        description="ประวัติการชำระเงินของคุณเท่านั้น — ระบบไม่ส่งข้อมูลการชำระเงินของเพื่อนร่วมห้องมายังเบราว์เซอร์ของคุณ"
        breadcrumbs={[{ label: "Financial Ledger", href: "/financial-ledger" }, { label: "My Payment History" }]}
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

      <FinanceSubnav showPayments />

      <StudentPaymentSummary history={history} rowLimit={60} />

      <SectionCard
        title="ประวัติการรับเงิน"
        description="วันที่รับเงิน ผู้รับเงิน และการจัดสรรเงินไปยังแต่ละสัปดาห์"
        action={<ReceiptText className="size-4 text-muted" />}
      >
        {history.payments.length === 0 ? (
          <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ยังไม่มีประวัติการชำระเงิน</p>
        ) : (
          <div className="space-y-3">
            {history.payments.map((payment) => (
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
                ) : (
                  <p className="mt-1 text-[11px] text-muted">ไม่พบรายละเอียดการจัดสรร</p>
                )}
                {payment.note ? <p className="mt-2 text-[11px] text-muted">หมายเหตุ: {payment.note}</p> : null}
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 flex items-start gap-1.5 border border-line bg-surface-muted p-3 text-[11px] leading-5 text-muted">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
          ข้อมูลนี้แสดงเฉพาะบัญชีของคุณ — หากพบความคลาดเคลื่อน กรุณาติดต่อเหรัญญิกของห้องโดยตรง
        </p>
      </SectionCard>

      <Card className="p-4 text-[11px] leading-6 text-muted">
        เงินที่นักเรียนยังไม่ชำระไม่ถูกนับเป็นรายรับของห้อง และการชำระบางส่วนจะถูกจัดสรรให้สัปดาห์ที่ครบกำหนดก่อนตามลำดับ
      </Card>
    </div>
  );
}
