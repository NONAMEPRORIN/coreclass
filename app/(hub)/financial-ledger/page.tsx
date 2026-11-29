import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  HandCoins,
  PiggyBank,
  ReceiptText,
  ShieldCheck,
  TrendingUp,
  Vote,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { FinanceSubnav } from "@/components/finance/finance-subnav";
import { BalanceTrendChart, CollectionTrendChart, MonthlyFlowChart } from "@/components/finance/charts";
import { StudentPaymentSummary } from "@/components/finance/payment-summary";
import { LedgerBadge } from "@/components/treasury/status-badges";
import { requireUser } from "@/lib/auth";
import { getFinancialLedgerView } from "@/lib/queries/finance";
import { resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { cn, formatDate, formatDateTime, percent } from "@/lib/utils";

export const metadata: Metadata = { title: "Financial Ledger" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const RANGES = [3, 6, 12];

export default function FinancialLedgerPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FinancialLedger searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function FinancialLedger({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  if (!context.classId) {
    return (
      <EmptyState
        icon={<Wallet className="size-6" />}
        title="ยังไม่พบห้องเรียนสำหรับดูข้อมูลการเงิน"
        description="บัญชีของคุณยังไม่ถูกกำหนดห้องเรียน กรุณาติดต่อผู้ดูแลระบบ"
      />
    );
  }

  const requestedRange = Number(first(params.range) ?? 6);
  const range = RANGES.includes(requestedRange) ? requestedRange : 6;
  const isStudent = user.role === "student";
  const data = await getFinancialLedgerView(context.classId, user.id, range, isStudent);

  if (!data.summary) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ไม่พบข้อมูลการเงินของห้องนี้" />;
  }

  const { summary, expenses, votes, reconciliation } = data;
  const className = context.classes.find((room) => room.id === context.classId)?.name ?? "";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title={`บัญชีการเงินห้อง ${className}`}
        description="ตรวจสอบภาพรวมการเงินของห้องเรียนจากรายการที่บันทึกจริง — เงินที่ยังไม่ได้รับไม่นับเป็นรายรับ และการอนุมัติไม่ถือเป็นการจ่ายเงิน"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {isStudent ? (
              <ButtonLink href="/financial-ledger/my-payments" variant="secondary" size="sm">
                การชำระของฉัน
              </ButtonLink>
            ) : null}
            {context.canManage ? (
              <ButtonLink href="/treasury" size="sm">
                Class Treasury
              </ButtonLink>
            ) : null}
          </>
        }
      />

      <FinanceSubnav showPayments={isStudent} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Current Balance"
          value={baht(summary.balance)}
          icon={<PiggyBank className="size-5" />}
          tone="emerald"
          hint={`ยอดยกมา ${baht(summary.opening_balance)}`}
        />
        <StatCard
          label="Total Income"
          value={baht(summary.total_income)}
          icon={<HandCoins className="size-5" />}
          tone="sky"
          hint="นับเฉพาะเงินที่รับจริงและลงบัญชีแล้ว"
        />
        <StatCard
          label="Total Expenses"
          value={baht(summary.total_expense)}
          icon={<ReceiptText className="size-5" />}
          tone="rose"
          hint={`อนุมัติแล้วยังไม่จ่าย ${baht(summary.approved_unpaid)}`}
        />
        <StatCard
          label="Collection Rate"
          value={`${summary.collection_rate}%`}
          icon={<TrendingUp className="size-5" />}
          tone="violet"
          hint={`เก็บได้ ${baht(summary.charges_paid)} จาก ${baht(summary.charges_total)}`}
        />
      </div>

      <div className="flex flex-col gap-3 border-y border-line py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <BarChart3 className="mt-0.5 size-4 shrink-0 text-ink" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Current Weekly Fee</p>
            <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
              {baht(data.currentRate)} <span className="font-medium text-muted">/ สัปดาห์</span>
            </p>
            <p className="text-[11px] text-muted">
              {data.upcomingRate
                ? `อัตราถัดไป ${baht(data.upcomingRate.amount)} มีผล ${formatDate(data.upcomingRate.effective_from)}`
                : "ไม่มีอัตราที่รอมีผล"}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 sm:border-l sm:border-line sm:pl-4">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-ink" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Last Updated</p>
            <p className="mt-0.5 text-sm font-bold text-ink">
              {data.lastUpdated ? formatDateTime(data.lastUpdated) : "ยังไม่มีข้อมูล"}
            </p>
            <p className="text-[11px] text-muted">อ้างอิงรายการบัญชี/การตรวจสอบล่าสุด</p>
          </div>
        </div>
      </div>

      <SectionCard
        title="ภาพรวมการเงินรายเดือน"
        description="กราฟทั้งหมดดึงจากรายการที่ post แล้วจริง หากช่วงเวลาที่เลือกยังไม่มีรายการจะแสดง Empty State"
        action={
          <div className="flex items-center gap-1">
            {RANGES.map((option) => (
              <Link
                key={option}
                href={`/financial-ledger?class=${context.classId}&range=${option}`}
                className={cn(
                  "rounded border px-2.5 py-1 text-[10.5px] font-bold transition",
                  range === option
                    ? "border-ink bg-brand text-ink"
                    : "border-transparent text-muted hover:border-ink/20 hover:bg-surface-muted hover:text-ink",
                )}
              >
                {option} เดือน
              </Link>
            ))}
          </div>
        }
      >
        {data.trend.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="size-6" />}
            title="ยังไม่มีข้อมูลในช่วงเวลานี้"
            description="เมื่อมีการบันทึกรับเงินหรือจ่ายเงินจริง กราฟจะแสดงข้อมูลจากบัญชีทันที"
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">รายรับและรายจ่ายรายเดือน</h3>
                <MonthlyFlowChart months={data.trend} />
              </div>
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">ยอดเงินคงเหลือแต่ละเดือน</h3>
                <BalanceTrendChart months={data.trend} />
              </div>
            </div>
            <div className="border-t border-line pt-4">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">แนวโน้มการเก็บเงิน</h3>
              <CollectionTrendChart months={data.trend} />
            </div>
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="สรุปคำขอใช้เงิน (Expense Transparency)"
          description="สถานะแยกชัดเจน — PENDING / TREASURER_APPROVED / STUDENT_VOTING / APPROVED / REJECTED / PAID / CANCELLED"
          action={
            <Link href="/financial-ledger/expenses" className="text-xs font-semibold text-brand hover:underline">
              ดูรายละเอียดทั้งหมด →
            </Link>
          }
        >
          <div className="grid grid-cols-2 border border-line sm:grid-cols-4">
            {[
              { label: "รอผู้ดูแลอนุมัติ", value: expenses.stats.pending_approval },
              { label: "รอโหวตนักเรียน", value: expenses.stats.pending_vote },
              { label: "อนุมัติแล้วยังไม่จ่าย", value: expenses.stats.approved_unpaid },
              { label: "จ่ายเงินจริงแล้ว", value: expenses.stats.paid },
            ].map((item) => (
              <div key={item.label} className="border-b border-r border-line p-3 last:border-r-0">
                <p className="text-[9.5px] leading-4 text-muted">{item.label}</p>
                <p className="mt-1 text-xl font-bold text-ink tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5 text-[10.5px]">
            <span className="border border-line bg-surface-muted px-2.5 py-1 text-ink-soft">
              ยอดที่ขอทั้งหมด {baht(expenses.stats.requested_amount)}
            </span>
            <span className="border border-line bg-surface-muted px-2.5 py-1 text-ink-soft">
              อนุมัติแล้วยังไม่จ่าย {baht(expenses.stats.approved_unpaid_amount)}
            </span>
            <span className="border border-ink bg-ink px-2.5 py-1 font-semibold text-[#FFF8E8]">
              จ่ายจริง {baht(expenses.stats.paid_amount)}
            </span>
            {expenses.stats.rejected > 0 ? (
              <span className="border border-coral/50 bg-coral-soft px-2.5 py-1 font-semibold text-rose-700">
                ไม่ผ่าน {expenses.stats.rejected}
              </span>
            ) : null}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-5 text-muted">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-ink" />
            ระบบจะนับเป็นรายจ่ายก็ต่อเมื่อเหรัญญิกยืนยันการจ่ายเงินจริงพร้อมหลักฐานแล้วเท่านั้น
          </p>
        </SectionCard>

        <SectionCard
          title="สรุปผลโหวตนักเรียน"
          description="แสดงผลรวมเท่านั้น — คะแนนรายบุคคลเป็นความลับ"
          action={
            <Link href="/financial-ledger/voting" className="text-xs font-semibold text-brand hover:underline">
              ดูทั้งหมด →
            </Link>
          }
        >
          {votes.open.length === 0 ? (
            <p className="border border-line bg-surface-muted p-4 text-[12px] text-muted">ยังไม่มีรายการที่เปิดให้โหวต</p>
          ) : (
            <ul className="space-y-3">
              {votes.open.slice(0, 3).map((vote) => {
                const required = Math.floor(vote.membership_snapshot / 2) + 1;
                return (
                  <li key={vote.id} className="border border-line p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{vote.title}</p>
                      <span className="shrink-0 text-sm font-bold text-ink">{baht(vote.amount)}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      ผู้มีสิทธิ์ {vote.membership_snapshot} คน · เห็นชอบ {vote.student_approved}/{required} · ไม่เห็นชอบ{" "}
                      {vote.student_rejected} · งดออกเสียง {vote.student_abstained}
                    </p>
                    <div className="mt-2 h-2 overflow-hidden border border-ink/25 bg-surface-muted">
                      <div
                        className="h-full bg-brand"
                        style={{ width: `${Math.min(100, percent(vote.student_approved, required))}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={vote.my_vote ? "success" : "neutral"}>
                        <Vote className="size-3" />
                        {vote.my_vote === "approve"
                          ? "คุณเห็นชอบแล้ว"
                          : vote.my_vote === "reject"
                            ? "คุณไม่เห็นชอบแล้ว"
                            : vote.my_vote === "abstain"
                              ? "คุณงดออกเสียง"
                              : "ยังไม่ได้ลงคะแนน"}
                      </Badge>
                      <Link
                        href={`/financial-ledger/expenses/${vote.id}`}
                        className="text-[11px] font-semibold text-brand hover:underline"
                      >
                        ไปลงคะแนน →
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="My Payment Status"
        description="ข้อมูลการชำระเงินส่วนบุคคล — แสดงเฉพาะบัญชีที่เข้าสู่ระบบ ไม่ส่งข้อมูลเพื่อนร่วมห้องมายังเบราว์เซอร์"
        action={
          isStudent ? (
            <Link href="/financial-ledger/my-payments" className="text-xs font-semibold text-brand hover:underline">
              ดูประวัติการชำระของฉัน →
            </Link>
          ) : null
        }
      >
        {isStudent && data.myBoard ? (
          <StudentPaymentSummary history={{ board: data.myBoard, payments: [] }} rowLimit={4} />
        ) : (
          <p className="border border-line bg-surface-muted p-4 text-[12px] leading-6 text-muted">
            ข้อมูลการชำระเงินรายบุคคลจะแสดงเฉพาะเจ้าของบัญชี (นักเรียน) — ครูและผู้ดูแลระบบเห็นเฉพาะยอดรวมของห้อง
            และไม่สามารถเข้าถึงรายชื่อผู้ค้างชำระได้
          </p>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Reconciliation Summary"
          description="ผลสรุปการตรวจสอบยอดเงินที่เปิดเผยต่อสมาชิกในห้อง"
          action={
            <Link href="/financial-ledger/reconciliation" className="text-xs font-semibold text-brand hover:underline">
              ดูประวัติ →
            </Link>
          }
        >
          {reconciliation.latest ? (
            <>
              <div className="border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-semibold text-ink">
                    ตรวจล่าสุด {formatDate(reconciliation.latest.checked_on)}
                  </p>
                  <Badge tone={reconciliation.latest.resolved ? "success" : "warning"}>
                    {reconciliation.latest.resolved ? "ตรวจสอบและแก้ไขแล้ว" : "อยู่ระหว่างการตรวจสอบ"}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "ยอดตามระบบ", value: reconciliation.latest.system_balance, tone: "text-ink" },
                    { label: "เงินสดที่ตรวจพบ", value: reconciliation.latest.cash_counted, tone: "text-ink" },
                    {
                      label: "ผลต่าง",
                      value: reconciliation.latest.difference,
                      tone: reconciliation.latest.difference === 0 ? "text-emerald-700" : "text-rose-600",
                    },
                  ].map((item) => (
                    <div key={item.label} className="border border-line bg-surface-muted p-2">
                      <p className="text-[9.5px] leading-4 text-muted">{item.label}</p>
                      <p className={`mt-0.5 text-[12px] font-bold tabular-nums ${item.tone}`}>{baht(item.value)}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-5 text-muted">
                  {reconciliation.latest.notes ?? "ไม่มีการบันทึกคำอธิบายเพิ่มเติม"}
                </p>
              </div>
              {reconciliation.unresolved > 0 ? (
                <p className="mt-3 border border-ink/20 bg-brand-soft p-3 text-[10.5px] leading-5 text-ink">
                  มีผลต่างที่ยังอยู่ระหว่างการตรวจสอบ {reconciliation.unresolved} รายการ — ข้อมูลนี้เป็นสถานะการตรวจสอบ
                  ยังไม่ใช่ข้อสรุปว่าเกิดความผิดปกติ
                </p>
              ) : null}
            </>
          ) : (
            <p className="border border-line bg-surface-muted p-4 text-[12px] text-muted">ยังไม่มีการบันทึกผลการตรวจสอบยอดเงิน</p>
          )}
          {context.canManage ? (
            <Link
              href="/treasury/reconcile"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              ไปที่หน้าตรวจสอบบัญชี (Treasurer) <ArrowRight className="size-3.5" />
            </Link>
          ) : null}
        </SectionCard>

        <SectionCard
          title="รายการบัญชีล่าสุด"
          description="เฉพาะรายการที่ post แล้ว — รายการที่บันทึกแล้วแก้ไขไม่ได้ ต้องใช้ REVERSAL"
          action={
            <Link href="/financial-ledger/transactions" className="text-xs font-semibold text-brand hover:underline">
              ดูทั้งหมด →
            </Link>
          }
        >
          {data.entries.length === 0 ? (
            <p className="border border-line bg-surface-muted p-4 text-[12px] text-muted">ยังไม่มีรายการบัญชี</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {data.entries.slice(0, 6).map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 py-2.5">
                  <LedgerBadge type={entry.entry_type} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{entry.description}</p>
                    <p className="text-[11px] text-muted">
                      {entry.category} · {formatDate(entry.entry_date)}
                    </p>
                  </div>
                  <span
                    className={
                      entry.entry_type === "income"
                        ? "text-sm font-bold text-emerald-700"
                        : entry.entry_type === "expense"
                          ? "text-sm font-bold text-rose-600"
                          : "text-sm font-bold text-ink"
                    }
                  >
                    {entry.entry_type === "expense" ? "−" : entry.entry_type === "income" ? "+" : ""}
                    {baht(Math.abs(Number(entry.amount)))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="flex items-start gap-2 border-2 border-ink/15 bg-white p-4 text-[10.5px] leading-5 text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ink" />
        กฎบัญชีที่ระบบยึดถือ: Opening Balance + Posted Income − Posted Expenses + Posted Adjustments ·
        เงินที่ยังไม่ได้รับไม่ใช่รายรับ · ใบขอเบิกที่ยังไม่จ่ายไม่ใช่รายจ่าย · ทุกการแก้ไขต้องมีประวัติและอ้างอิงรายการเดิม
      </div>
    </div>
  );
}
