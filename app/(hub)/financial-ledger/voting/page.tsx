import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CheckCircle2, Clock3, Lock, Users, Vote, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { FinanceSubnav } from "@/components/finance/finance-subnav";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { VoteBadge } from "@/components/treasury/status-badges";
import { requireUser } from "@/lib/auth";
import { getVotingBoard } from "@/lib/queries/finance";
import { resolveTreasuryContext } from "@/lib/queries/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate, formatDateTime, percent } from "@/lib/utils";
import type { TreasuryOpenVote } from "@/types/treasury";

export const metadata: Metadata = { title: "Voting Details" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function VotingPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Voting searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function VoteCard({ vote }: { vote: TreasuryOpenVote }) {
  const required = Math.floor(vote.membership_snapshot / 2) + 1;
  const voted = vote.student_approved + vote.student_rejected + vote.student_abstained;
  const passed = vote.student_approved >= required;

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-ink">{vote.title}</h3>
          <p className="mt-0.5 text-[11px] text-muted">
            ผู้มีสิทธิ์ {vote.membership_snapshot} คน · ลงคะแนนแล้ว {voted} คน · เกณฑ์ผ่าน {required} เสียง
          </p>
          {vote.created_at ? (
            <p className="mt-0.5 text-[10px] text-muted">ยื่นคำขอ {formatDate(vote.created_at)}</p>
          ) : null}
        </div>
        <span className="text-base font-bold text-ink">{baht(vote.amount)}</span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "APPROVE", value: vote.student_approved, tone: "text-emerald-700 bg-emerald-50" },
          { label: "REJECT", value: vote.student_rejected, tone: "text-rose-700 bg-rose-50" },
          { label: "ABSTAIN", value: vote.student_abstained, tone: "text-slate-600 bg-slate-100" },
        ].map((item) => (
          <div key={item.label} className={`rounded-lg p-2 ${item.tone}`}>
            <p className="text-[10px] font-semibold">{item.label}</p>
            <p className="text-base font-bold">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-canvas">
        <div
          className={passed ? "h-full rounded-full bg-emerald-500" : "h-full rounded-full bg-sky-500"}
          style={{ width: `${Math.min(100, percent(vote.student_approved, required))}%` }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-muted">
        เห็นชอบ {vote.student_approved}/{required} เสียง ({percent(vote.student_approved, vote.membership_snapshot)}%
        ของผู้มีสิทธิ์) · ต้องมากกว่า 50% ของผู้มีสิทธิ์ ไม่ใช่ของผู้มาโหวต
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {vote.my_vote ? <VoteBadge vote={vote.my_vote} /> : <Badge tone="neutral">ยังไม่ได้ลงคะแนน</Badge>}
          {vote.student_vote_deadline ? (
            <span className="text-[11px] text-muted">ถึง {formatDateTime(vote.student_vote_deadline)}</span>
          ) : null}
        </div>
        <Link
          href={`/financial-ledger/expenses/${vote.id}`}
          className="text-[11px] font-semibold text-brand hover:underline"
        >
          {vote.status === "pending_student_vote" ? "ไปลงคะแนน / ดูรายละเอียด →" : "ดูรายละเอียด →"}
        </Link>
      </div>
    </div>
  );
}

async function Voting({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<Wallet className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }

  const board = await getVotingBoard(context.classId, user.id);
  const votedCount = user.role === "student" ? board.open.filter((vote) => vote.my_vote).length : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="Voting Details"
        description="ผลโหวตนักเรียนแบบรวมเพื่อความโปร่งใส — ระบบไม่เปิดเผยว่าผู้ใดลงคะแนนอย่างไร"
        breadcrumbs={[{ label: "Financial Ledger", href: "/financial-ledger" }, { label: "Voting Details" }]}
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
        <StatCard
          label="รายการที่เปิดโหวต"
          value={board.open.length}
          icon={<Vote className="size-5" />}
          tone="sky"
          hint="นักเรียนที่มีสิทธิ์สามารถลงคะแนนได้"
        />
        <StatCard
          label="คุณลงคะแนนแล้ว"
          value={user.role === "student" ? `${votedCount}/${board.open.length}` : "—"}
          icon={<CheckCircle2 className="size-5" />}
          tone="emerald"
          hint="ลงคะแนนได้เพียงครั้งเดียวต่อรายการ"
        />
        <StatCard
          label="รายการที่ปิดรอบแล้ว"
          value={board.closed.length}
          icon={<Clock3 className="size-5" />}
          tone="violet"
          hint="แสดงผลรวมย้อนหลัง"
        />
      </div>

      <SectionCard
        title="รายการที่เปิดให้โหวต"
        description="หากรายการยังเปิดอยู่และคุณมีสิทธิ์ สามารถเข้าไปลงคะแนนได้จากรายการนี้"
      >
        {board.open.length === 0 ? (
          <EmptyState
            icon={<Vote className="size-6" />}
            title="ยังไม่มีรายการที่เปิดให้โหวต"
            description="เมื่อมีคำขอใช้เงินเกิน 500 บาทและผ่านการอนุมัติของผู้ดูแลแล้ว รายการจะปรากฏที่นี่"
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {board.open.map((vote) => (
              <VoteCard key={vote.id} vote={vote} />
            ))}
          </div>
        )}
        <p className="mt-4 flex items-start gap-1.5 rounded-xl bg-canvas p-3 text-[11px] leading-5 text-muted">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
          คะแนนของแต่ละคนถูกเก็บเป็นความลับ — ระบบแสดงเฉพาะยอดรวม APPROVE / REJECT / ABSTAIN
          และสถานะการลงคะแนนของบัญชีคุณเอง
        </p>
      </SectionCard>

      <Card>
        <div className="border-b border-line p-5">
          <h2 className="text-base font-semibold text-ink">ผลโหวตที่ปิดรอบแล้ว</h2>
          <p className="mt-1 text-sm text-muted">เรียงจากรายการล่าสุด — แสดงผลรวมและสถานะของคำขอ</p>
        </div>
        {board.closed.length === 0 ? (
          <EmptyState icon={<Users className="size-6" />} title="ยังไม่มีผลโหวตที่ปิดรอบ" />
        ) : (
          <div className="space-y-3 p-5">
            {board.closed.map((vote) => {
              const required = Math.floor(vote.membership_snapshot / 2) + 1;
              return (
                <Link
                  key={vote.id}
                  href={`/financial-ledger/expenses/${vote.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 transition hover:border-brand/30 hover:bg-brand-soft/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{vote.title}</p>
                    <p className="text-[11px] text-muted">
                      เห็นชอบ {vote.student_approved}/{required} · ไม่เห็นชอบ {vote.student_rejected} · งดออกเสียง{" "}
                      {vote.student_abstained} · ผู้มีสิทธิ์ {vote.membership_snapshot}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted">
                    {vote.my_vote ? <VoteBadge vote={vote.my_vote} /> : null}
                    <span>{baht(vote.amount)}</span>
                    {vote.student_vote_deadline ? <span>ถึง {formatDate(vote.student_vote_deadline)}</span> : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
