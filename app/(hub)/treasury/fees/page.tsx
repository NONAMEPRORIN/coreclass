import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, CircleCheck, CircleDollarSign, HandCoins, ReceiptText, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { FeePaymentForm, GenerateWeeksForm } from "@/components/treasury/fee-forms";
import { FeeBoardTable } from "@/components/treasury/fee-board-table";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { requireUser } from "@/lib/auth";
import { getClassFeeBoard } from "@/lib/queries/finance";
import { getCollectionData, getTreasurySettings, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Weekly Fee Board" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function FeeBoardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FeeBoard searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function FeeBoard({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }
  if (!context.canManage) {
    redirect(user.role === "student" ? "/financial-ledger/my-payments" : "/financial-ledger?denied=treasury");
  }

  const weekId = first(params.week);
  const [board, settings, collection] = await Promise.all([
    getClassFeeBoard(context.classId, weekId),
    getTreasurySettings(context.classId),
    getCollectionData(context.classId, weekId),
  ]);
  const selectedWeek = collection.selected ?? null;
  const className = context.classes.find((room) => room.id === context.classId)?.name ?? "";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Class Treasury"
        title={`Weekly Fee Board · ${className}`}
        description="รายชื่อนักเรียนทั้งห้องพร้อมสถานะการชำระ — ข้อมูลภายในสำหรับเหรัญญิกเท่านั้น"
        breadcrumbs={[{ label: "Class Treasury", href: "/treasury" }, { label: "Weekly Fee Board" }]}
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            <GenerateWeeksForm classId={context.classId} />
            <FeePaymentForm
              classId={context.classId}
              students={collection.students}
              openCharges={collection.openCharges}
              allowPartial={settings?.allow_partial_payment ?? false}
              triggerLabel="บันทึกการรับเงิน"
              triggerVariant="primary"
            />
          </>
        }
      />

      <TreasurySubnav />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Expected"
          value={baht(board.summary.total_expected)}
          icon={<CircleDollarSign className="size-5" />}
          tone="brand"
          hint={selectedWeek ? `เฉพาะสัปดาห์ที่ ${selectedWeek.week_no}` : `${board.summary.weeks} รอบสัปดาห์`}
        />
        <StatCard
          label="Total Collected"
          value={baht(board.summary.total_collected)}
          icon={<HandCoins className="size-5" />}
          tone="emerald"
          hint="นับเฉพาะเงินที่รับจริง"
        />
        <StatCard
          label="Total Outstanding"
          value={baht(board.summary.total_outstanding)}
          icon={<ReceiptText className="size-5" />}
          tone="rose"
          hint="ยังไม่ชำระหรือชำระบางส่วน"
        />
        <StatCard
          label="Paid Students"
          value={board.summary.paid_students}
          icon={<CircleCheck className="size-5" />}
          tone="sky"
          hint="ชำระครบหรือได้รับการยกเว้น"
        />
        <StatCard
          label="Unpaid Students"
          value={board.summary.unpaid_students}
          icon={<Wallet className="size-5" />}
          tone="amber"
          hint={`จากสมาชิก ${board.rows.length} คน`}
        />
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-muted">
            <CalendarDays className="size-4" /> เลือกสัปดาห์
          </span>
          <Link
            href={`/treasury/fees?class=${context.classId}`}
            className={cn(
              "rounded-md border-2 px-3 py-1.5 text-xs font-semibold transition",
              !weekId
                ? "border-ink bg-brand text-ink shadow-[2px_2px_0_#111111]"
                : "border-ink/20 bg-white text-ink-soft hover:border-ink hover:bg-brand-soft",
            )}
          >
            ทุกสัปดาห์
          </Link>
          {collection.weeks.length === 0 ? (
            <span className="text-xs text-muted">ยังไม่มีรอบ — กด “สร้างรอบสัปดาห์” เพื่อเริ่มต้น</span>
          ) : (
            collection.weeks.map((week) => (
              <Link
                key={week.id}
                href={`/treasury/fees?class=${context.classId}&week=${week.id}`}
                className={cn(
                  "rounded-md border-2 px-3 py-1.5 text-xs font-semibold transition",
                  weekId === week.id
                    ? "border-ink bg-brand text-ink shadow-[2px_2px_0_#111111]"
                    : "border-ink/20 bg-white text-ink-soft hover:border-ink hover:bg-brand-soft",
                )}
              >
                สัปดาห์ {week.week_no}
              </Link>
            ))
          )}
          {selectedWeek ? (
            <span className="text-[11px] text-muted lg:ml-auto">
              {formatDate(selectedWeek.starts_on)} – {formatDate(selectedWeek.due_on)} · สมาชิก{" "}
              {selectedWeek.membership_snapshot} คน
            </span>
          ) : null}
        </div>
      </Card>

      <Card>
        <div className="border-b border-line p-4">
          <h2 className="text-base font-semibold text-ink">รายชื่อสมาชิกและสถานะการชำระ</h2>
          <p className="mt-0.5 text-xs text-muted">
            ค้นหาชื่อ กรองสถานะ และเปิดดูประวัติรายคนได้ — ข้อมูลนี้ไม่แสดงต่อนักเรียนหรือครู
          </p>
        </div>
        <FeeBoardTable rows={board.rows} classId={context.classId} />
      </Card>

      <p className="border border-line bg-white p-4 text-[11px] leading-6 text-muted">
        ยอด “ต้องชำระ” คำนวณจากภาระค่าห้องที่สร้างไว้จริง · “ชำระแล้ว” มาจากการบันทึกรับเงินเท่านั้น ·
        เงินที่ยังไม่ได้รับไม่ถูกนับเป็นรายรับของกองทุน
      </p>
    </div>
  );
}
