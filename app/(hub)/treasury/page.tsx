import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Banknote, HandCoins, PiggyBank, ReceiptText, Scale, SlidersHorizontal, TrendingUp, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { TreasurySettingsForm } from "@/components/treasury/fee-forms";
import { requireUser } from "@/lib/auth";
import { getTreasuryOverview, resolveTreasuryContext } from "@/lib/queries/treasury";
import { getClassFeeBoard, getReconciliationSummary } from "@/lib/queries/finance";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Class Treasury" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function TreasuryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TreasuryDashboard searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function TreasuryDashboard({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  // Class Treasury เป็นพื้นที่ปฏิบัติงานของ Treasurer เท่านั้น (Admin/Teacher/Student ไม่ได้สิทธิ์อัตโนมัติ)
  if (!context.classId) {
    return (
      <EmptyState
        icon={<Wallet className="size-6" />}
        title="ยังไม่พบห้องเรียนสำหรับ Class Treasury"
        description="บัญชีของคุณยังไม่ถูกกำหนดห้องเรียน กรุณาติดต่อผู้ดูแลระบบ"
      />
    );
  }
  if (!context.canManage) redirect("/financial-ledger?denied=treasury");

  const data = await getTreasuryOverview(user, context);
  if (!data || !data.summary) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ไม่พบข้อมูลกองทุน" />;
  }

  const [feeBoard, reconciliation] = await Promise.all([
    getClassFeeBoard(context.classId),
    getReconciliationSummary(context.classId),
  ]);

  const { summary } = data;
  const today = new Date().toISOString().slice(0, 10);
  const currentRate =
    data.rates.find((rate) => rate.effective_from <= today)?.amount ?? data.settings?.default_fee_amount ?? 0;
  const upcomingRate =
    data.rates
      .filter((rate) => rate.effective_from > today)
      .sort((a, b) => a.effective_from.localeCompare(b.effective_from))[0] ?? null;
  const pendingApproval = data.pending.filter((request) => request.status === "pending_approval").length;
  const pendingVote = data.pending.filter((request) => request.status === "pending_student_vote").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Class Treasury"
        title={`ศูนย์ปฏิบัติการการเงินห้อง ${data.className}`}
        description="พื้นที่ทำงานของเหรัญญิกเท่านั้น — Admin และ Teacher ไม่ได้สิทธิ์อัตโนมัติ ระบบบังคับสิทธิ์ที่ RPC และ RLS ทุกครั้ง"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            <TreasurySettingsForm classId={context.classId} settings={data.settings} />
            <ButtonLink href="/financial-ledger" variant="secondary" size="sm">
              Financial Ledger
            </ButtonLink>
          </>
        }
      />

      <TreasurySubnav />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="ยอดเงินคงเหลือ"
          value={baht(summary.balance)}
          icon={<PiggyBank className="size-5" />}
          tone="emerald"
          hint={`ยอดยกมา ${baht(summary.opening_balance)}`}
        />
        <StatCard
          label="รายรับจากการเก็บจริง"
          value={baht(summary.total_income)}
          icon={<HandCoins className="size-5" />}
          tone="sky"
          hint="นับเฉพาะเงินที่รับจริงแล้ว"
        />
        <StatCard
          label="รายจ่ายที่จ่ายจริง"
          value={baht(summary.total_expense)}
          icon={<ReceiptText className="size-5" />}
          tone="rose"
          hint={`อนุมัติแล้วยังไม่จ่าย ${baht(summary.approved_unpaid)}`}
        />
        <StatCard
          label="อัตราการเก็บเงิน"
          value={`${summary.collection_rate}%`}
          icon={<TrendingUp className="size-5" />}
          tone="violet"
          hint={`เก็บได้ ${baht(summary.charges_paid)} จาก ${baht(summary.charges_total)}`}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          {
            href: "/treasury/fees",
            icon: HandCoins,
            title: "Weekly Fee Board",
            description: "รายชื่อนักเรียนทั้งห้อง สถานะการชำระ และยอดค้างรายคน",
            metric: `${baht(feeBoard.summary.total_collected)} / ${baht(feeBoard.summary.total_expected)}`,
            hint: `ค้าง ${baht(feeBoard.summary.total_outstanding)} · ${feeBoard.summary.unpaid_students} คน`,
          },
          {
            href: "/treasury/collections",
            icon: Banknote,
            title: "Collection Desk",
            description: "บันทึกรับเงินสด เลือกหลายสัปดาห์ และสร้างรายการ INCOME อัตโนมัติ",
            metric: `${summary.open_charges} รายการค้าง`,
            hint: summary.week_count > 0 ? `${summary.week_count} รอบสัปดาห์ที่สร้างแล้ว` : "ยังไม่มีรอบสัปดาห์",
          },
          {
            href: "/treasury/expenses",
            icon: ReceiptText,
            title: "Expense Management",
            description: "สร้างคำขอ อนุมัติ 2/3 หรือ 3/3 โหวตนักเรียน และยืนยันการจ่ายจริง",
            metric: `${pendingApproval + pendingVote} รายการรออนุมัติ`,
            hint: `อนุมัติแล้วยังไม่จ่าย ${baht(summary.approved_unpaid)}`,
          },
          {
            href: "/treasury/rates",
            icon: SlidersHorizontal,
            title: "Weekly Fee Rate",
            description: "เสนออัตราใหม่พร้อมเหตุผล อนุมัติ 2 ใน 3 และไม่ปรับย้อนหลัง",
            metric: `${baht(currentRate)} / สัปดาห์`,
            hint: upcomingRate
              ? `อัตราถัดไป ${baht(upcomingRate.amount)} · ${formatDate(upcomingRate.effective_from)}`
              : "ไม่มีอัตรารอมีผล",
          },
          {
            href: "/treasury/reconcile",
            icon: Scale,
            title: "Reconciliation & Controls",
            description: "ตรวจนับเงินสดเทียบยอดระบบ บันทึกผลต่าง และติดตามการแก้ไข",
            metric: reconciliation.latest
              ? reconciliation.latest.difference === 0
                ? "ยอดตรงกัน"
                : baht(reconciliation.latest.difference)
              : "ยังไม่ตรวจ",
            hint: reconciliation.latest
              ? `ตรวจล่าสุด ${formatDate(reconciliation.latest.checked_on)}`
              : "เริ่มตรวจครั้งแรกได้เลย",
          },
        ].map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.href}
              href={section.href}
              className="group rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-pop"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="size-5" />
                </span>
                <span className="text-[11px] font-semibold text-brand group-hover:underline">เปิดหน้า →</span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-ink">{section.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">{section.description}</p>
              <p className="mt-3 text-lg font-bold text-ink">{section.metric}</p>
              <p className="text-[11px] text-muted">{section.hint}</p>
            </Link>
          );
        })}

        <Link
          href="/treasury/officers"
          className="group rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-pop"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Users className="size-5" />
            </span>
            <span className="text-[11px] font-semibold text-brand group-hover:underline">เปิดหน้า →</span>
          </div>
          <h3 className="mt-3 text-base font-semibold text-ink">Treasurer Governance</h3>
          <p className="mt-1 text-sm leading-6 text-muted">
            ประวัติการแต่งตั้ง/ถอดถอนผู้ดูแลการเงิน และคำขอที่รอการอนุมัติ
          </p>
          <p className="mt-3 text-lg font-bold text-ink">{summary.officer_count}/3 คน</p>
          <p className="text-[11px] text-muted">ผู้ดูแลที่มีผลอยู่ในปัจจุบัน</p>
        </Link>
      </div>
    </div>
  );
}
