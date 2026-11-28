import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, CheckCheck, ShieldCheck, UserCog, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ChangeStatusBadge } from "@/components/treasury/status-badges";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { TreasurySubnav } from "@/components/treasury/treasury-subnav";
import { requireUser } from "@/lib/auth";
import { getOfficerPageData, resolveTreasuryContext } from "@/lib/queries/treasury";
import { decideOfficerChange } from "@/lib/actions/treasury";
import { CHANGE_KIND_META } from "@/lib/treasury-ui";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "ผู้ดูแลการเงิน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function OfficersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Officers searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Officers({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveTreasuryContext(user, first(params.class));
  if (!context.classId) {
    return <EmptyState icon={<UserCog className="size-6" />} title="ยังไม่พบห้องเรียน" />;
  }
  if (!context.canManage) redirect("/financial-ledger?denied=treasury");

  const data = await getOfficerPageData(context.classId);
  const pending = data.requests.filter((request) => request.status === "pending");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Treasurer Governance"
        title="ผู้ดูแลการเงินของห้อง"
        description="ประวัติวาระของผู้ดูแลการเงิน — การแต่งตั้งและถอดถอนทำได้ที่หน้า Role & Rank Management เท่านั้น"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {context.canManage || context.isAuthority ? (
              <ButtonLink href="/admin/ranks" variant="primary" size="sm">
                <UserCog className="size-4" /> จัดการตำแหน่ง
              </ButtonLink>
            ) : null}
          </>
        }
      />

      <TreasurySubnav />

      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => {
          const officer = data.active[index];
          return officer ? (
            <Card key={officer.id} className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={officer.user?.full_name ?? "?"} src={officer.user?.avatar_url} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{officer.user?.full_name}</p>
                  <p className="text-[11px] text-muted">มีผล {formatDate(officer.effective_from)}</p>
                </div>
              </div>
              <Badge tone="success" className="mt-3">
                <BadgeCheck className="size-3" /> ผู้ดูแลการเงิน
              </Badge>
              <p className="mt-2 text-[11px] text-muted">
                แต่งตั้งโดย {officer.appointed?.full_name ?? "—"}
                {officer.approved?.full_name ? ` · อนุมัติโดย ${officer.approved.full_name}` : ""}
              </p>
            </Card>
          ) : (
            <Card
              key={`seat-${index}`}
              className="flex min-h-[140px] flex-col items-center justify-center border-dashed p-5 text-center"
            >
              <UserCog className="size-6 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-ink-soft">ตำแหน่งว่าง</p>
              <p className="mt-1 text-[11px] text-muted">แต่งตั้งได้ไม่เกิน 3 คน</p>
            </Card>
          );
        })}
      </div>

      <SectionCard title="คำขอที่รออนุมัติ" description="ผู้เสนอไม่สามารถอนุมัติคำขอของตนเองได้">
        {pending.length === 0 ? (
          <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ไม่มีคำขอที่รออนุมัติ</p>
        ) : (
          <ul className="space-y-3">
            {pending.map((request) => (
              <li key={request.id} className="border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="warning">{CHANGE_KIND_META[request.kind]}</Badge>
                      <span className="text-sm font-semibold text-ink">{request.target?.full_name ?? "—"}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted">{request.reason}</p>
                    <p className="mt-1 text-[11px] text-muted">
                      เสนอโดย {request.requester?.full_name ?? "—"} · มีผล {formatDate(request.effective_from)} ·{" "}
                      {formatDateTime(request.created_at)}
                    </p>
                  </div>
                  {context.isAuthority && request.requested_by !== user.id ? (
                    <div className="flex gap-2">
                      <ActionButton
                        action={decideOfficerChange}
                        payload={{ request_id: request.id, approve: "true" }}
                        variant="primary"
                        size="sm"
                        confirmTitle="อนุมัติการเปลี่ยนผู้ดูแล"
                        confirmDescription={`${request.target?.full_name ?? ""} จะมีผลตั้งแต่ ${formatDate(
                          request.effective_from,
                        )}`}
                        icon={<CheckCheck className="size-4" />}
                      >
                        อนุมัติ
                      </ActionButton>
                      <ActionButton
                        action={decideOfficerChange}
                        payload={{ request_id: request.id, approve: "false" }}
                        variant="secondary"
                        size="sm"
                        confirmTitle="ปฏิเสธคำขอ"
                        icon={<X className="size-4" />}
                      >
                        ปฏิเสธ
                      </ActionButton>
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted">
                      {request.requested_by === user.id
                        ? "รอผู้อื่นอนุมัติ"
                        : "เฉพาะครูที่ปรึกษา/ผู้ดูแลระบบ"}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 flex items-start gap-2 border border-line bg-surface-muted p-3 text-[11px] leading-5 text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
          ระบบบังคับใช้ที่ฐานข้อมูล: ผู้ดูแลไม่เกิน 3 คน, ห้ามแต่งตั้งตัวเอง, ต้องเป็นนักเรียนที่ใช้งานอยู่ในห้อง,
          และผู้เสนอต้องไม่ใช่ผู้อนุมัติ
        </p>
      </SectionCard>
      <SectionCard title="ประวัติการแต่งตั้งและคำขอ" description="เก็บวันที่มีผล ผู้เสนอ ผู้อนุมัติ และเหตุผลทุกครั้ง">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                <th className="px-3 py-2">ผู้ดูแล</th>
                <th className="px-3 py-2">ประเภท</th>
                <th className="px-3 py-2">วันที่มีผล</th>
                <th className="px-3 py-2">สถานะ</th>
                <th className="px-3 py-2">ผู้เสนอ / ผู้อนุมัติ</th>
                <th className="px-3 py-2">เหตุผล</th>
              </tr>
            </thead>
            <tbody>
              {data.history.map((term) => (
                <tr key={term.id} className="border-b border-line/70">
                  <td className="px-3 py-2 font-medium text-ink">{term.user?.full_name ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-muted">วาระผู้ดูแล</td>
                  <td className="px-3 py-2 text-xs text-muted">
                    {formatDate(term.effective_from)} – {term.effective_to ? formatDate(term.effective_to) : "ปัจจุบัน"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone="neutral">สิ้นสุดวาระ</Badge>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">
                    {term.appointed?.full_name ?? "—"} / {term.approved?.full_name ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">—</td>
                </tr>
              ))}
              {data.requests.map((request) => (
                <tr key={request.id} className="border-b border-line/70 last:border-0">
                  <td className="px-3 py-2 font-medium text-ink">{request.target?.full_name ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-muted">{CHANGE_KIND_META[request.kind]}</td>
                  <td className="px-3 py-2 text-xs text-muted">{formatDate(request.effective_from)}</td>
                  <td className="px-3 py-2">
                    <ChangeStatusBadge status={request.status} />
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">
                    {request.requester?.full_name ?? "—"} / {request.decider?.full_name ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">{request.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.history.length === 0 && data.requests.length === 0 ? (
          <p className="mt-3 border border-line bg-surface-muted p-3 text-sm text-muted">ยังไม่มีประวัติการเปลี่ยนแปลง</p>
        ) : null}
      </SectionCard>
    </div>
  );
}
