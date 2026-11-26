import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  BadgeCheck,
  Banknote,
  HandCoins,
  PiggyBank,
  ReceiptText,
  Scale,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySettingsForm } from "@/components/treasury/fee-forms";
import { TreasuryTransparency } from "@/components/treasury/transparency";
import { ExpenseBadge, LedgerBadge } from "@/components/treasury/status-badges";
import { requireUser } from "@/lib/auth";
import { getTransparencyData, getTreasuryOverview, resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate } from "@/lib/utils";
import type { TreasuryExpenseStatus } from "@/types/treasury";

export const metadata: Metadata = { title: "กองทุนห้องเรียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function TreasuryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TreasuryOverview searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function TreasuryOverview({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));

  if (!context.classId) {
    return (
      <EmptyState
        icon={<Wallet className="size-6" />}
        title="ยังไม่พบห้องเรียนสำหรับกองทุน"
        description="บัญชีของคุณยังไม่ถูกกำหนดห้องเรียน กรุณาติดต่อผู้ดูแลระบบ"
      />
    );
  }

  const data = await getTreasuryOverview(user, context);
  if (!data || !data.summary) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ไม่พบข้อมูลกองทุน" />;
  }

  const transparency = await getTransparencyData(context.classId, user.id);

  const { summary } = data;
  const currentRate = data.rates[0]?.amount ?? data.settings?.default_fee_amount ?? 0;
  const today = new Date().toISOString().slice(0, 10);
  const upcomingRate = data.rates.find((rate) => rate.effective_from > today);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Class Treasury"
        title={`กองทุนห้องเรียน ${data.className}`}
        description="ระบบบริหารการเงินห้องเรียนที่มีการควบคุม ตรวจสอบย้อนหลังได้ และแยกขั้นตอนอนุมัติกับการจ่ายเงินจริง"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {data.isAuthority ? (
              <TreasurySettingsForm classId={context.classId} settings={data.settings} />
            ) : null}
            <ButtonLink href="/treasury/fees" variant="secondary" size="sm">
              บอร์ดของฉัน
            </ButtonLink>
          </>
        }
      />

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

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5">
            <div>
              <h2 className="text-base font-semibold text-ink">คณะผู้ดูแลการเงิน</h2>
              <p className="mt-1 text-sm text-muted">สูงสุด 3 คน ไม่มีลำดับชั้น มีวาระและวันที่มีผลชัดเจน</p>
            </div>
            <Link href="/treasury/officers" className="text-xs font-semibold text-brand hover:underline">
              ดูประวัติการแต่งตั้ง →
            </Link>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => {
              const officer = data.officers[index];
              return officer ? (
                <div key={officer.id} className="rounded-xl border border-line bg-canvas/40 p-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={officer.user?.full_name ?? "?"} src={officer.user?.avatar_url} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{officer.user?.full_name}</p>
                      <p className="text-[11px] text-muted">มีผล {formatDate(officer.effective_from)}</p>
                    </div>
                  </div>
                  <Badge tone="success" className="mt-2">
                    <BadgeCheck className="size-3" /> ผู้ดูแลการเงิน
                  </Badge>
                </div>
              ) : (
                <div
                  key={`seat-${index}`}
                  className="flex min-h-[92px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-canvas/20 text-center"
                >
                  <Users className="size-5 text-slate-300" />
                  <p className="mt-1 text-[11px] text-muted">ว่าง</p>
                </div>
              );
            })}
          </div>
          <div className="border-t border-line px-5 py-3 text-xs text-muted">
            สมาชิกที่มีสิทธิ์ {summary.membership} คน · ผู้ดูแล {summary.officer_count}/3 คน
          </div>
        </Card>

        <SectionCard
          title="รอการดำเนินการ"
          description="คำขอเบิกที่ยังไม่จบขั้นตอน"
          action={
            <Link href="/treasury/expenses" className="text-xs font-semibold text-brand hover:underline">
              ทั้งหมด →
            </Link>
          }
        >
          {data.pending.length === 0 ? (
            <p className="rounded-xl bg-canvas p-4 text-sm text-muted">ไม่มีคำขอที่ค้างอยู่ในขณะนี้</p>
          ) : (
            <ul className="space-y-2.5">
              {data.pending.map((request) => (
                <li key={request.id}>
                  <Link
                    href={`/treasury/expenses/${request.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 transition hover:border-brand/30 hover:bg-brand-soft/40"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">{request.title}</span>
                      <span className="text-[11px] text-muted">{baht(request.amount)}</span>
                    </span>
                    <ExpenseBadge status={request.status as TreasuryExpenseStatus} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 rounded-xl border border-line bg-canvas/50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">อัตราค่าใช้จ่ายปัจจุบัน</p>
            <p className="mt-1 text-xl font-bold text-ink">{baht(currentRate)} / สัปดาห์</p>
            {upcomingRate ? (
              <p className="mt-1 text-xs text-amber-700">
                อัตราใหม่ {baht(upcomingRate.amount)} มีผล {formatDate(upcomingRate.effective_from)}
              </p>
            ) : null}
          </div>
        </SectionCard>
      </div>

      <TreasuryTransparency data={transparency} canManage={data.canManage} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
            <div>
              <h2 className="text-base font-semibold text-ink">บัญชีล่าสุด</h2>
              <p className="mt-1 text-sm text-muted">รายรับ–รายจ่ายที่บันทึกแล้ว (ลบไม่ได้ ต้องใช้รายการกลับรายการ)</p>
            </div>
            <Link href="/treasury/ledger" className="text-xs font-semibold text-brand hover:underline">
              ดูสมุดบัญชี →
            </Link>
          </div>
          {data.ledger.length === 0 ? (
            <EmptyState icon={<ReceiptText className="size-6" />} title="ยังไม่มีรายการบัญชี" />
          ) : (
            <div className="divide-y divide-line/70">
              {data.ledger.map((entry) => (
                <div key={entry.id} className="flex items-center gap-3 px-5 py-3">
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
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="border-b border-line p-5">
            <h2 className="text-base font-semibold text-ink">หลักการควบคุม</h2>
            <p className="mt-1 text-sm text-muted">ทุกธุรกรรมตรวจสิทธิ์ที่ฐานข้อมูล</p>
          </div>
          <ul className="space-y-2.5 p-5 text-sm text-ink-soft">
            {[
              "ผู้ดูแลการเงิน 3 คน ไม่มีลำดับชั้น และห้ามแต่งตั้งตัวเอง",
              "รายจ่าย ≤ 500 บาท ต้องอนุมัติ 2/3",
              "รายจ่าย > 500 บาท ต้อง 3/3 และเสียงนักเรียน > 50%",
              "อนุมัติแล้วยังไม่ใช่การจ่ายเงิน ต้องยืนยันแยกพร้อมหลักฐาน",
              "นักเรียนเห็นประวัติการชำระเงินของตนเองเท่านั้น",
              "ผลโหวตรายบุคคลเป็นความลับ เผยแพร่เฉพาะผลรวม",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 border-t border-line p-4">
            {data.canManage ? (
              <>
                <ButtonLink href="/treasury/collections" size="sm" variant="secondary">
                  <Banknote className="size-4" /> เก็บเงิน
                </ButtonLink>
                <ButtonLink href="/treasury/reconcile" size="sm" variant="secondary">
                  <Scale className="size-4" /> กระทบยอด
                </ButtonLink>
              </>
            ) : (
              <ButtonLink href="/treasury/fees" size="sm" variant="secondary">
                <Banknote className="size-4" /> ดูบอร์ดการชำระเงินของฉัน
              </ButtonLink>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
