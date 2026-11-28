import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CalendarClock, CheckCheck, SlidersHorizontal, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ActionButton } from "@/components/ui/action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ProposalStatusBadge, VoteBadge } from "@/components/treasury/status-badges";
import { RateProposalForm } from "@/components/treasury/governance-forms";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { requireUser } from "@/lib/auth";
import {
  getTreasurySettings,
  listFeeRates,
  listRateProposals,
  resolveTreasuryContext,
} from "@/lib/queries/treasury";
import { voteFeeRate } from "@/lib/actions/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "อัตราค่าใช้จ่าย" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function RatesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Rates searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Rates({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<SlidersHorizontal className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }
  if (!context.canManage) redirect("/financial-ledger");

  const [proposals, rates, settings] = await Promise.all([
    listRateProposals(context.classId),
    listFeeRates(context.classId),
    getTreasurySettings(context.classId),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const current = rates.find((rate) => rate.effective_from <= today) ?? rates[rates.length - 1] ?? null;
  const upcoming =
    rates
      .filter((rate) => rate.effective_from > today)
      .sort((a, b) => a.effective_from.localeCompare(b.effective_from))[0] ?? null;
  const pending = proposals.filter((proposal) => proposal.status === "pending");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Weekly Fee Rate"
        title="อัตราค่าใช้จ่ายรายสัปดาห์"
        description="ผู้ดูแลการเงินเสนอได้ ต้องได้เห็นชอบ 2 ใน 3 และมีผลตามวันที่มีผลโดยไม่ย้อนหลัง"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {context.isOfficer ? (
              <RateProposalForm
                classId={context.classId}
                currentRate={current?.amount ?? settings?.default_fee_amount ?? 0}
              />
            ) : null}
          </>
        }
      />

      <TreasurySubnav />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">อัตราที่ใช้อยู่</p>
          <p className="mt-1 text-2xl font-bold text-ink">
            {baht(current?.amount ?? settings?.default_fee_amount ?? 0)}
          </p>
          <p className="mt-1 text-xs text-muted">
            {current ? `มีผลตั้งแต่ ${formatDate(current.effective_from)}` : "ใช้อัตราเริ่มต้นจากการตั้งค่า"}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">อัตราถัดไป</p>
          <p className="mt-1 text-2xl font-bold text-ink">{upcoming ? baht(upcoming.amount) : "—"}</p>
          <p className="mt-1 text-xs text-muted">
            {upcoming ? `มีผล ${formatDate(upcoming.effective_from)}` : "ยังไม่มีอัตราที่อนุมัติล่วงหน้า"}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">รอลงคะแนน</p>
          <p className="mt-1 text-2xl font-bold text-ink">{pending.length}</p>
          <p className="mt-1 text-xs text-muted">ผู้เสนอลงคะแนนได้ และต้องได้ 2 ใน 3</p>
        </Card>
      </div>

      <SectionCard title="ข้อเสนออัตราค่าใช้จ่าย" description="แสดงราคาเดิม–ใหม่ เหตุผล และผลการลงคะแนน">
        {proposals.length === 0 ? (
          <EmptyState icon={<SlidersHorizontal className="size-6" />} title="ยังไม่มีข้อเสนอ" />
        ) : (
          <div className="space-y-4">
            {proposals.map((proposal) => (
              <ProposalCard key={proposal.id} proposal={proposal} viewerId={user.id} isOfficer={context.isOfficer} />
            ))}
          </div>
        )}
      </SectionCard>
      <SectionCard title="ประวัติอัตราที่มีผล" description="เก็บทุกครั้งที่อนุมัติ พร้อมวันที่มีผล">
        {rates.length === 0 ? (
          <EmptyState icon={<SlidersHorizontal className="size-6" />} title="ยังไม่มีอัตราที่อนุมัติ" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-3 py-2">อัตรา</th>
                  <th className="px-3 py-2">วันที่มีผล</th>
                  <th className="px-3 py-2">บันทึกเมื่อ</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((rate) => (
                  <tr key={rate.id} className="border-b border-line/70 last:border-0">
                    <td className="px-3 py-2 font-semibold text-ink">{baht(rate.amount)} / สัปดาห์</td>
                    <td className="px-3 py-2 text-xs text-muted">{formatDate(rate.effective_from)}</td>
                    <td className="px-3 py-2 text-xs text-muted">{formatDate(rate.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function ProposalCard({
  proposal,
  viewerId,
  isOfficer,
}: {
  proposal: Awaited<ReturnType<typeof listRateProposals>>[number];
  viewerId: string;
  isOfficer: boolean;
}) {
  const myVote = proposal.votes.find((vote) => vote.voter_id === viewerId)?.vote ?? null;

  return (
    <div className="border-2 border-ink p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ProposalStatusBadge status={proposal.status} />
            <Badge tone="neutral">{formatDate(proposal.effective_from)}</Badge>
          </div>
          <p className="mt-2 text-sm font-semibold text-ink">
            {baht(proposal.previous_amount ?? 0)} → {baht(proposal.amount)} / สัปดาห์
          </p>
          <p className="mt-1 text-xs text-muted">{proposal.reason}</p>
        </div>
        <div className="text-right text-[11px] text-muted">
          <p>
            เห็นชอบ {proposal.approve_count}/2 · คัดค้าน {proposal.reject_count}
          </p>
          <p>โดย {proposal.proposer?.full_name ?? "—"}</p>
        </div>
      </div>

      {proposal.votes.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {proposal.votes.map((vote) => (
            <li
              key={vote.voter_id}
              className="flex items-center gap-1.5 border border-line bg-surface-muted px-2 py-1 text-[11px] text-ink-soft"
            >
              <Avatar name={vote.voter?.full_name ?? "?"} size="xs" />
              {vote.voter?.full_name ?? "—"}
              <VoteBadge vote={vote.vote} />
            </li>
          ))}
        </ul>
      ) : null}

      {proposal.status === "pending" && isOfficer ? (
        myVote ? (
          <p className="mt-3 text-xs text-muted">
            คุณลงคะแนนแล้ว: {myVote === "approve" ? "เห็นชอบ" : "ไม่เห็นชอบ"}
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
            <ActionButton
              action={voteFeeRate}
              payload={{ proposal_id: proposal.id, vote: "approve" }}
              variant="primary"
              size="sm"
              confirmTitle="ยืนยันเห็นชอบอัตราใหม่"
              confirmDescription={`${baht(proposal.amount)} มีผล ${formatDate(proposal.effective_from)}`}
              icon={<CheckCheck className="size-4" />}
            >
              เห็นชอบ
            </ActionButton>
            <ActionButton
              action={voteFeeRate}
              payload={{ proposal_id: proposal.id, vote: "reject" }}
              variant="danger"
              size="sm"
              confirmTitle="ยืนยันไม่เห็นชอบอัตราใหม่"
              icon={<X className="size-4" />}
            >
              ไม่เห็นชอบ
            </ActionButton>
          </div>
        )
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
          <CalendarClock className="size-3.5" />
          {proposal.decided_at ? `พิจารณาเมื่อ ${formatDateTime(proposal.decided_at)}` : "รอผลลงคะแนน"}
        </p>
      )}
    </div>
  );
}
