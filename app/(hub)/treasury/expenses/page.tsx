import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Clock3, FileText, ReceiptText, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { CreateExpenseForm } from "@/components/treasury/expense-forms";
import { ExpenseBadge } from "@/components/treasury/status-badges";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { requireUser } from "@/lib/auth";
import { listExpenses, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "คำขอเบิกจ่าย" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const FILTERS: { value: string; label: string }[] = [
  { value: "", label: "ทั้งหมด" },
  { value: "pending_approval", label: "รอผู้ดูแล" },
  { value: "pending_student_vote", label: "รอโหวตนักเรียน" },
  { value: "approved", label: "อนุมัติแล้ว" },
  { value: "paid", label: "จ่ายแล้ว" },
  { value: "rejected", label: "ไม่อนุมัติ" },
];

export default function ExpensesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Expenses searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Expenses({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }
  if (!context.canManage) redirect("/financial-ledger/expenses");

  const expenses = await listExpenses(context.classId);
  const status = first(params.status) ?? "";
  const filtered = status ? expenses.filter((expense) => expense.status === status) : expenses;

  const pendingApproval = expenses.filter((expense) => expense.status === "pending_approval").length;
  const pendingVote = expenses.filter((expense) => expense.status === "pending_student_vote").length;
  const approvedUnpaid = expenses
    .filter((expense) => expense.status === "approved")
    .reduce((sum, expense) => sum + expense.amount, 0);
  const paidTotal = expenses
    .filter((expense) => expense.status === "paid")
    .reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Expense Requests"
        title="คำขอเบิกจ่ายของห้อง"
        description="อนุมัติ 2 ใน 3 หรือ 3 ใน 3 พร้อมเสียงนักเรียนมากกว่า 50% สำหรับรายจ่ายเกิน 500 บาท"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {context.canManage ? <CreateExpenseForm classId={context.classId} /> : null}
          </>
        }
      />

      <TreasurySubnav />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="รอผู้ดูแลอนุมัติ" value={pendingApproval} icon={<Clock3 className="size-5" />} tone="amber" hint="ต้องได้เสียงตามเกณฑ์" />
        <StatCard label="รอโหวตนักเรียน" value={pendingVote} icon={<Users className="size-5" />} tone="sky" hint="นับเฉพาะเสียงเห็นชอบ" />
        <StatCard label="อนุมัติแล้วยังไม่จ่าย" value={baht(approvedUnpaid)} icon={<FileText className="size-5" />} tone="rose" hint="ยืนยันการจ่ายจริงแยก" />
        <StatCard label="จ่ายจริงแล้ว" value={baht(paidTotal)} icon={<ReceiptText className="size-5" />} tone="emerald" hint="บันทึกเป็นรายจ่ายแล้ว" />
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`/treasury/expenses?class=${context.classId}${filter.value ? `&status=${filter.value}` : ""}`}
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

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="size-6" />}
            title="ยังไม่มีคำขอเบิก"
            description={
              context.canManage
                ? "เริ่มสร้างคำขอเบิกแรกของห้องได้เลย"
                : "เมื่อผู้ดูแลการเงินสร้างคำขอ จะแสดงที่นี่"
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((expense) => (
            <Link
              key={expense.id}
              href={`/financial-ledger/expenses/${expense.id}`}
              className="group border-[3px] border-ink bg-surface p-5 shadow-[2px_2px_0_#111111] transition hover:border-ink hover:shadow-[3px_3px_0_#111111]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <ExpenseBadge status={expense.status} />
                  <h3 className="mt-2 truncate text-base font-semibold text-ink">{expense.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{expense.purpose}</p>
                </div>
                <p className="shrink-0 text-lg font-bold text-ink">{baht(expense.amount)}</p>
              </div>
              <p className="mt-3 text-[11px] text-muted">
                โดย {expense.requester?.full_name ?? "—"} · {expense.category} · ผู้ดูแลเห็นชอบ{" "}
                {expense.treasurer_approved}/{expense.amount > 500 ? 3 : 2}
              </p>
              <p className="mt-2 text-right text-xs font-semibold text-brand group-hover:underline">
                ดูรายละเอียด →
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
