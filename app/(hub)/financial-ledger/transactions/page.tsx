import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, BookOpen, Filter, ReceiptText, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FinanceSubnav } from "@/components/finance/finance-subnav";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { LedgerBadge } from "@/components/treasury/status-badges";
import { requireUser } from "@/lib/auth";
import { getLedgerData, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Transaction History" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const TYPES = [
  { value: "", label: "ทั้งหมด" },
  { value: "income", label: "INCOME" },
  { value: "expense", label: "EXPENSE" },
  { value: "adjustment", label: "ADJUSTMENT" },
  { value: "reversal", label: "REVERSAL" },
];

export default function TransactionsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Transactions searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Transactions({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<BookOpen className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }

  const type = first(params.type) ?? "";
  const from = first(params.from) ?? "";
  const to = first(params.to) ?? "";
  const entries = await getLedgerData(context.classId, { canManage: false, type, from, to });
  const allEntries = type || from || to ? await getLedgerData(context.classId, { canManage: false }) : entries;

  const months = Array.from(new Set(allEntries.map((entry) => entry.entry_date.slice(0, 7))))
    .sort()
    .reverse()
    .slice(0, 6)
    .map((month) => {
      const rows = allEntries.filter((entry) => entry.entry_date.startsWith(month));
      const income = rows.filter((row) => row.entry_type === "income").reduce((sum, row) => sum + row.amount, 0);
      const expense = rows.filter((row) => row.entry_type === "expense").reduce((sum, row) => sum + row.amount, 0);
      const adjustment = rows
        .filter((row) => row.entry_type === "adjustment")
        .reduce((sum, row) => sum + row.amount, 0);
      const reversal = rows.filter((row) => row.entry_type === "reversal").reduce((sum, row) => sum + row.amount, 0);
      return { month, income, expense, adjustment, reversal, net: income - expense + adjustment + reversal };
    });

  const filteredIncome = entries
    .filter((entry) => entry.entry_type === "income")
    .reduce((sum, entry) => sum + entry.amount, 0);
  const filteredExpense = entries
    .filter((entry) => entry.entry_type === "expense")
    .reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="Transaction History"
        description="ประวัติธุรกรรมทั้งหมดที่บันทึกเข้าบัญชีของห้อง — แสดงวันที่ ประเภท รายละเอียด จำนวนเงิน และสถานะ โดยไม่เปิดเผยข้อมูลส่วนบุคคลของผู้ชำระ"
        breadcrumbs={[{ label: "Financial Ledger", href: "/financial-ledger" }, { label: "Transaction History" }]}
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
        <Card className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">รายการในมุมมองนี้</p>
          <p className="mt-1 text-2xl font-bold text-ink">{entries.length}</p>
          <p className="mt-1 text-[11px] text-muted">สูงสุด 200 รายการล่าสุด</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">INCOME</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{baht(filteredIncome)}</p>
          <p className="mt-1 text-[11px] text-muted">เฉพาะเงินที่รับจริง</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">EXPENSE</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">{baht(filteredExpense)}</p>
          <p className="mt-1 text-[11px] text-muted">เฉพาะที่ยืนยันการจ่ายจริง</p>
        </Card>
      </div>

      <Card className="p-4">
        <form method="get" className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <input type="hidden" name="class" value={context.classId} />
          <input type="hidden" name="type" value={type} />
          <label className="text-xs font-semibold text-ink-soft" htmlFor="from">
            จากวันที่
            <Input id="from" name="from" type="date" defaultValue={from} className="mt-1" />
          </label>
          <label className="text-xs font-semibold text-ink-soft" htmlFor="to">
            ถึงวันที่
            <Input id="to" name="to" type="date" defaultValue={to} className="mt-1" />
          </label>
          <Button type="submit" size="sm">
            <Filter className="size-4" /> กรองช่วงเวลา
          </Button>
          {from || to || type ? (
            <Link
              href={`/financial-ledger/transactions?class=${context.classId}`}
              className="text-xs font-semibold text-muted hover:underline"
            >
              ล้างตัวกรอง
            </Link>
          ) : null}
        </form>
      </Card>

      <div className="flex flex-wrap gap-2">
        {TYPES.map((option) => (
          <Link
            key={option.value}
            href={`/financial-ledger/transactions?class=${context.classId}${option.value ? `&type=${option.value}` : ""}${
              from ? `&from=${from}` : ""
            }${to ? `&to=${to}` : ""}`}
            className={cn(
              "rounded-md border-2 px-3 py-1.5 text-xs font-semibold transition",
              type === option.value
                ? "border-ink bg-brand text-ink shadow-[2px_2px_0_#111111]"
                : "border-ink/20 bg-white text-ink-soft hover:border-ink hover:bg-brand-soft",
            )}
          >
            {option.label}
          </Link>
        ))}
      </div>

      {months.length > 0 ? (
        <Card>
          <div className="border-b border-line p-5">
            <h2 className="text-base font-semibold text-ink">สรุปรายเดือน</h2>
            <p className="mt-1 text-sm text-muted">คำนวณจากรายการที่ post แล้ว เผยแพร่แก่สมาชิกห้องตามหลักความโปร่งใส</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-[13px]">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-4 py-2">เดือน</th>
                  <th className="px-4 py-2 text-right">รายรับ</th>
                  <th className="px-4 py-2 text-right">รายจ่าย</th>
                  <th className="px-4 py-2 text-right">ปรับปรุง</th>
                  <th className="px-4 py-2 text-right">กลับรายการ</th>
                  <th className="px-4 py-2 text-right">สุทธิ</th>
                </tr>
              </thead>
              <tbody>
                {months.map((month) => (
                  <tr key={month.month} className="border-b border-line/70 last:border-0">
                    <td className="px-4 py-2 font-medium text-ink">
                      {new Intl.DateTimeFormat("th-TH", {
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      }).format(new Date(`${month.month}-01T00:00:00Z`))}
                    </td>
                    <td className="px-4 py-2 text-right text-emerald-700">{baht(month.income)}</td>
                    <td className="px-4 py-2 text-right text-rose-600">{baht(month.expense)}</td>
                    <td className="px-4 py-2 text-right text-ink-soft">{baht(month.adjustment)}</td>
                    <td className="px-4 py-2 text-right text-ink-soft">{baht(month.reversal)}</td>
                    <td className="px-4 py-2 text-right font-semibold text-ink">{baht(month.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <SectionCard title="รายการบัญชี" description="INCOME / EXPENSE / ADJUSTMENT / REVERSAL — เฉพาะรายการที่ post แล้ว">
        {entries.length === 0 ? (
          <EmptyState
            icon={<ReceiptText className="size-6" />}
            title="ไม่พบรายการบัญชี"
            description="ลองปรับช่วงเวลาหรือประเภทรายการ"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-[13px]">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-3 py-2">วันที่</th>
                  <th className="px-3 py-2">ประเภท</th>
                  <th className="px-3 py-2">รายละเอียด</th>
                  <th className="px-3 py-2 text-right">จำนวนเงิน</th>
                  <th className="px-3 py-2">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-line/70 last:border-0">
                    <td className="px-3 py-2 text-xs text-muted">{formatDate(entry.entry_date)}</td>
                    <td className="px-3 py-2">
                      <LedgerBadge type={entry.entry_type} />
                    </td>
                    <td className="px-3 py-2">
                      <p className="font-medium text-ink">{entry.description}</p>
                      <p className="text-[11px] text-muted">{entry.category}</p>
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2 text-right font-semibold",
                        entry.amount < 0 || entry.entry_type === "expense" ? "text-rose-600" : "text-emerald-700",
                      )}
                    >
                      {entry.entry_type === "expense" || entry.amount < 0 ? "−" : "+"}
                      {baht(Math.abs(entry.amount))}
                    </td>
                    <td className="px-3 py-2">
                      {entry.status === "reversed" ? (
                        <span className="text-[11px] font-semibold text-amber-700">ถูกกลับรายการ</span>
                      ) : (
                        <span className="text-[11px] text-muted">บันทึกแล้ว</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 flex items-start gap-1.5 border border-line bg-surface-muted p-3 text-[11px] leading-5 text-muted">
          <Wallet className="mt-0.5 size-3.5 shrink-0 text-muted" />
          รายการที่ post แล้วจะไม่ถูกแก้ไขโดยตรง — การแก้ไขต้องทำผ่าน Adjustment หรือ Reversal พร้อมเหตุผลและอ้างอิงรายการเดิม
        </p>
      </SectionCard>
    </div>
  );
}
