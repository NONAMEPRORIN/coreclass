import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CheckCircle2, Clock3, FileText, ReceiptText, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { FinanceSubnav } from "@/components/finance/finance-subnav";
import { ExpenseBadge } from "@/components/treasury/status-badges";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { requireUser } from "@/lib/auth";
import { getExpenseTransparency } from "@/lib/queries/finance";
import { resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { cn, formatDate, formatDateTime, percent } from "@/lib/utils";
import type { TreasuryExpenseStatus } from "@/types/treasury";

export const metadata: Metadata = { title: "Expense Transparency" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const FILTERS: { value: string; label: string }[] = [
  { value: "", label: "ทั้งหมด" },
  { value: "pending_approval", label: "รอผู้ดูแลอนุมัติ" },
  { value: "pending_student_vote", label: "อยู่ระหว่างโหวต" },
  { value: "approved", label: "อนุมัติแล้วยังไม่จ่าย" },
  { value: "paid", label: "จ่ายเงินจริงแล้ว" },
  { value: "rejected", label: "ไม่ผ่านการอนุมัติ" },
  { value: "cancelled", label: "ยกเลิก" },
];

export default function ExpensesTransparencyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ExpensesTransparency searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function ExpensesTransparency({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }

  const status = first(params.status) ?? "";
  const data = await getExpenseTransparency(context.classId);
  const rows = status ? data.rows.filter((row) => row.status === status) : data.rows;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="Expense Transparency"
        description="รายละเอียดคำขอใช้เงินของห้อง — แยกขั้นตอนการอนุมัติ การโหวต และการจ่ายเงินจริงออกจากกันอย่างชัดเจน"
        breadcrumbs={[{ label: "Financial Ledger", href: "/financial-ledger" }, { label: "Expense Transparency" }]}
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="รอผู้ดูแลอนุมัติ"
          value={data.stats.pending_approval}
          icon={<Clock3 className="size-5" />}
          tone="amber"
          hint="ยังไม่ถือเป็นรายจ่าย"
        />
        <StatCard
          label="อยู่ระหว่างโหวตนักเรียน"
          value={data.stats.pending_vote}
          icon={<Users className="size-5" />}
          tone="sky"
          hint="ต้องได้มากกว่า 50% ของผู้มีสิทธิ์"
        />
        <StatCard
          label="อนุมัติแล้วยังไม่จ่าย"
          value={baht(data.stats.approved_unpaid_amount)}
          icon={<FileText className="size-5" />}
          tone="violet"
          hint={`${data.stats.approved_unpaid} รายการ`}
        />
        <StatCard
          label="จ่ายเงินจริงแล้ว"
          value={baht(data.stats.paid_amount)}
          icon={<ReceiptText className="size-5" />}
          tone="emerald"
          hint={`${data.stats.paid} รายการ`}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`/financial-ledger/expenses?class=${context.classId}${filter.value ? `&status=${filter.value}` : ""}`}
            className={cn(
              "rounded-md border-2 px-3 py-1.5 text-xs font-semibold transition",
              status === filter.value
                ? "border-ink bg-brand text-ink shadow-[2px_2px_0_#111111]"
                : "border-ink/20 bg-white text-ink-soft hover:border-ink hover:bg-brand-soft",
            )}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="size-6" />}
            title="ไม่พบคำขอใช้เงิน"
            description="เมื่อเหรัญญิกสร้างคำขอใช้เงิน รายการจะแสดงที่นี่พร้อมสถานะการอนุมัติ"
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((expense) => {
            const requiredVotes = Math.floor(expense.membership_snapshot / 2) + 1;
            const treasurerThreshold = expense.amount > 500 ? 3 : 2;
            const voted = expense.student_approved + expense.student_rejected + expense.student_abstained;
            return (
              <Link
                key={expense.id}
                href={`/financial-ledger/expenses/${expense.id}`}
                className="group border-[3px] border-ink bg-surface p-5 shadow-[2px_2px_0_#111111] transition hover:border-ink hover:shadow-[3px_3px_0_#111111]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <ExpenseBadge status={expense.status as TreasuryExpenseStatus} />
                    <h3 className="mt-2 truncate text-base font-semibold text-ink">{expense.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{expense.purpose}</p>
                  </div>
                  <p className="shrink-0 text-lg font-bold text-ink">{baht(expense.amount)}</p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted sm:grid-cols-4">
                  <span className="border border-line bg-surface-muted px-2 py-1">
                    ผู้ดูแล {expense.treasurer_approved}/{treasurerThreshold}
                  </span>
                  <span className="border border-line bg-surface-muted px-2 py-1">
                    เห็นชอบ {expense.student_approved}/{requiredVotes}
                  </span>
                  <span className="border border-line bg-surface-muted px-2 py-1">
                    โหวตแล้ว {voted}/{expense.membership_snapshot}
                  </span>
                  <span className="border border-line bg-surface-muted px-2 py-1">
                    {expense.requires_student_vote
                      ? `${percent(expense.student_approved, expense.membership_snapshot)}%`
                      : "ไม่ต้องโหวต"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                  <span>
                    ยื่นเมื่อ {formatDate(expense.created_at)} · โดย {expense.requester?.full_name ?? "—"}
                  </span>
                  {expense.status === "paid" && expense.decided_at ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="size-3.5" /> จ่ายจริงแล้ว
                    </span>
                  ) : expense.student_vote_deadline && expense.status === "pending_student_vote" ? (
                    <span>โหวตถึง {formatDateTime(expense.student_vote_deadline)}</span>
                  ) : expense.status === "approved" ? (
                    <span className="font-semibold text-violet-700">รอยืนยันการจ่ายเงิน</span>
                  ) : null}
                </div>
                <p className="mt-2 text-right text-xs font-semibold text-brand group-hover:underline">
                  ดูรายละเอียด / ลงคะแนน →
                </p>
              </Link>
            );
          })}
        </div>
      )}

      <p className="border border-line bg-white p-4 text-[11px] leading-6 text-muted">
        สถานะ PAID จะแสดงเฉพาะเมื่อเหรัญญิกยืนยันการจ่ายเงินจริงพร้อมหลักฐานแล้วเท่านั้น — การอนุมัติคำขอไม่ถือเป็นการจ่ายเงิน
        และระบบจะไม่สร้างรายการ EXPENSE ในบัญชีจนกว่าจะยืนยันการจ่ายจริง
      </p>
    </div>
  );
}
