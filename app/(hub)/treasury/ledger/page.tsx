import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, Lock, PiggyBank, ReceiptText, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { LedgerBadge } from "@/components/treasury/status-badges";
import { LedgerAdjustmentForm, ReverseLedgerForm } from "@/components/treasury/governance-forms";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { requireUser } from "@/lib/auth";
import { getLedgerData, getTreasurySummary, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "สมุดบัญชีกองทุน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const TYPES = [
  { value: "", label: "ทั้งหมด" },
  { value: "income", label: "รายรับ" },
  { value: "expense", label: "รายจ่าย" },
  { value: "adjustment", label: "ปรับปรุง" },
  { value: "reversal", label: "กลับรายการ" },
];

export default function LedgerPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Ledger searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Ledger({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<BookOpen className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }

  const type = first(params.type) ?? "";
  const [entries, summary, allEntries] = await Promise.all([
    getLedgerData(context.classId, { canManage: context.canManage, type }),
    getTreasurySummary(context.classId),
    type ? getLedgerData(context.classId, { canManage: context.canManage }) : Promise.resolve(null),
  ]);

  const months = Array.from(new Set((allEntries ?? entries).map((entry) => entry.entry_date.slice(0, 7))))
    .sort()
    .reverse()
    .slice(0, 6)
    .map((month) => {
      const rows = (allEntries ?? entries).filter((entry) => entry.entry_date.startsWith(month));
      const income = rows.filter((r) => r.entry_type === "income").reduce((sum, r) => sum + r.amount, 0);
      const expense = rows.filter((r) => r.entry_type === "expense").reduce((sum, r) => sum + r.amount, 0);
      const adjustment = rows.filter((r) => r.entry_type === "adjustment").reduce((sum, r) => sum + r.amount, 0);
      const reversal = rows.filter((r) => r.entry_type === "reversal").reduce((sum, r) => sum + r.amount, 0);
      return { month, income, expense, adjustment, reversal, net: income - expense + adjustment + reversal };
    });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="สมุดบัญชีกองทุนห้องเรียน"
        description="Opening Balance + Posted Income − Posted Expenses + Posted Adjustments — รายการที่บันทึกแล้วลบไม่ได้ ต้องใช้ REVERSAL"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {context.isAuthority ? <LedgerAdjustmentForm classId={context.classId} /> : null}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="ยอดคงเหลือ"
          value={baht(summary?.balance ?? 0)}
          icon={<PiggyBank className="size-5" />}
          tone="emerald"
          hint={`ยอดยกมา ${baht(summary?.opening_balance ?? 0)}`}
        />
        <StatCard
          label="รายรับที่บันทึกแล้ว"
          value={baht(summary?.total_income ?? 0)}
          icon={<Wallet className="size-5" />}
          tone="sky"
          hint="จากการรับเงินจริง"
        />
        <StatCard
          label="รายจ่ายที่จ่ายจริง"
          value={baht(summary?.total_expense ?? 0)}
          icon={<ReceiptText className="size-5" />}
          tone="rose"
          hint="ผ่านอนุมัติและยืนยันการจ่าย"
        />
        <StatCard
          label="อนุมัติแล้วยังไม่จ่าย"
          value={baht(summary?.approved_unpaid ?? 0)}
          icon={<Lock className="size-5" />}
          tone="amber"
          hint="ไม่ถือเป็นรายจ่ายจนกว่าจะจ่ายจริง"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {TYPES.map((option) => (
          <Link
            key={option.value}
            href={`/treasury/ledger?class=${context.classId}${option.value ? `&type=${option.value}` : ""}`}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              type === option.value
                ? "bg-brand text-white shadow-sm"
                : "bg-white text-ink-soft ring-1 ring-line hover:text-brand",
            )}
          >
            {option.label}
          </Link>
        ))}
      </div>

      {months.length > 0 ? (
        <Card>
          <div className="border-b border-line p-5">
            <h2 className="text-base font-semibold text-ink">รายงานรายเดือน</h2>
            <p className="mt-1 text-sm text-muted">สรุปจากรายการที่บันทึกแล้ว เผยแพร่แก่สมาชิกห้องตามหลักความโปร่งใส</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-[11px] font-bold uppercase tracking-wide text-muted">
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

      <SectionCard
        title="รายการบัญชี"
        description={
          context.canManage
            ? "มุมมองผู้ดูแล: แสดงผู้บันทึกและหลักฐานการจ่าย"
            : "มุมมองสมาชิก: แสดงรายการตามหลักความโปร่งใส โดยไม่เปิดเผยหลักฐานส่วนตัว"
        }
      >
        {entries.length === 0 ? (
          <EmptyState icon={<BookOpen className="size-6" />} title="ไม่พบรายการบัญชี" />
        ) : (
          <LedgerTable entries={entries} isAuthority={context.isAuthority} canManage={context.canManage} />
        )}
        <p className="mt-4 rounded-xl bg-canvas p-3 text-[11px] leading-5 text-muted">
          เงินที่นักเรียนยังไม่ชำระไม่ถือเป็นรายรับ · คำขอเบิกที่ยังไม่อนุมัติไม่ถือเป็นรายจ่าย · และการอนุมัติไม่ถือเป็นการจ่ายเงิน
        </p>
      </SectionCard>
    </div>
  );
}

function LedgerTable({
  entries,
  isAuthority,
  canManage,
}: {
  entries: Awaited<ReturnType<typeof getLedgerData>>;
  isAuthority: boolean;
  canManage: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-sm">
        <thead>
          <tr className="border-b border-line bg-canvas/60 text-left text-[11px] font-bold uppercase tracking-wide text-muted">
            <th className="px-3 py-2">วันที่</th>
            <th className="px-3 py-2">ประเภท</th>
            <th className="px-3 py-2">รายการ</th>
            <th className="px-3 py-2 text-right">จำนวน</th>
            <th className="px-3 py-2">สถานะ</th>
            {canManage ? <th className="px-3 py-2">หลักฐาน / ผู้บันทึก</th> : null}
            {isAuthority ? <th className="px-3 py-2 text-right">จัดการ</th> : null}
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
              {canManage ? (
                <td className="px-3 py-2 text-[11px] text-muted">
                  {entry.proof_note || entry.proof_url ? (
                    <p className="max-w-[220px] truncate">{entry.proof_note ?? entry.proof_url}</p>
                  ) : (
                    <p>—</p>
                  )}
                  {entry.creator?.full_name ? <p>โดย {entry.creator.full_name}</p> : null}
                </td>
              ) : null}
              {isAuthority ? (
                <td className="px-3 py-2 text-right">
                  {entry.status === "posted" && !entry.reverses_entry_id ? (
                    <ReverseLedgerForm
                      entry={{ id: entry.id, description: entry.description, amount: Math.abs(entry.amount) }}
                    />
                  ) : null}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
