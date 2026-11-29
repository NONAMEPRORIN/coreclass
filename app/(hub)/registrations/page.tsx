import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClipboardCheck, Inbox } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { RegistrationActions } from "@/components/registrations/registration-actions";
import { requireStaff } from "@/lib/auth";
import { listRegistrationRequests } from "@/lib/queries/registrations";
import { formatDateTime, REGISTRATION_STATUS_META } from "@/lib/utils";

export const metadata: Metadata = { title: "คำขอลงทะเบียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function RegistrationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RegistrationsView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function RegistrationsView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireStaff();
  const params = await searchParams;
  const rawStatus = first(params.status);
  const status = rawStatus === "all" || rawStatus === "approved" || rawStatus === "rejected" ? rawStatus : "pending";

  const result = await listRegistrationRequests(user, {
    q: first(params.q),
    status: status === "all" ? undefined : status,
    classId: first(params.class),
    page: Number(first(params.page) ?? 1) || 1,
  });

  const allCount = result.counts.pending + result.counts.approved + result.counts.rejected;
  const tabs = [
    { value: "pending", label: "รออนุมัติ", count: result.counts.pending },
    { value: "all", label: "ทั้งหมด", count: allCount },
    { value: "approved", label: "อนุมัติแล้ว", count: result.counts.approved },
    { value: "rejected", label: "ไม่อนุมัติ", count: result.counts.rejected },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="คำขอลงทะเบียน"
        eyebrow="Registration review"
        description={
          user.role === "admin"
            ? "ตรวจสอบและอนุมัติผู้สมัครใหม่ทั้งระบบ พร้อมประวัติผู้ตัดสินใจและเหตุผล"
            : "ตรวจสอบเฉพาะผู้สมัครที่ขอเข้าห้องเรียนซึ่งคุณเป็นครูประจำชั้น"
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = status === tab.value;
          return (
            <Link
              key={tab.value}
              href={`/registrations?status=${tab.value}`}
              className={`inline-flex h-10 items-center gap-2 rounded-md border-2 px-3.5 text-[12px] font-semibold transition ${
                active ? "border-ink bg-brand text-ink" : "border-ink/25 bg-white text-ink-soft hover:border-ink"
              }`}
            >
              {tab.label}
              <span className={`rounded border px-1.5 py-0.5 text-[10px] ${active ? "border-ink bg-white" : "border-ink/20 bg-surface-muted"}`}>
                {tab.count}
              </span>
            </Link>
          );
        })}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput placeholder="ค้นหาชื่อ อีเมล หรือห้องเรียน…" className="lg:max-w-xs" />
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <FilterSelect
              param="class"
              label="ทุกห้องเรียน"
              options={result.classes.map((room) => ({ value: room.id, label: room.name }))}
            />
          </div>
        </div>

        {result.rows.length === 0 ? (
          <EmptyState
            icon={<Inbox className="size-6" />}
            title={status === "pending" ? "ไม่มีคำขอรออนุมัติ" : "ไม่พบคำขอลงทะเบียน"}
            description="เมื่อมีนักเรียนสมัครเข้ามา คำขอจะแสดงที่นี่ตามสิทธิ์ของบัญชีคุณ"
          />
        ) : (
          <div className="divide-y divide-line/70">
            {result.rows.map((request) => {
              const meta = REGISTRATION_STATUS_META[request.status];
              const name = request.applicant?.full_name ?? request.applicant_name;
              const email = request.applicant?.email ?? request.applicant_email;
              const className = request.requested_class?.name ?? request.requested_class_name ?? "ยังไม่ระบุห้อง";
              return (
                <article key={request.id} id={`request-${request.id}`} className="scroll-mt-24 p-4 transition hover:bg-surface-muted/60 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <Avatar name={name} src={request.applicant?.avatar_url ?? null} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm font-bold text-ink">{name}</h2>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[12px] text-muted">{email}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <ClipboardCheck className="size-3.5" /> {className}
                        </span>
                        <span>ส่งคำขอ {formatDateTime(request.created_at)}</span>
                      </div>

                      {request.status !== "pending" ? (
                        <div className="mt-2 border-l-[3px] border-line bg-surface-muted/70 px-3 py-2 text-[11.5px] leading-5 text-ink-soft">
                          {request.status === "approved" ? "อนุมัติ" : "ไม่อนุมัติ"}โดย{" "}
                          <strong className="font-semibold text-ink">
                            {request.reviewer?.full_name ?? request.decided_by_name ?? "ไม่ทราบ"}
                          </strong>
                          {request.decided_at ? ` · ${formatDateTime(request.decided_at)}` : ""}
                          {request.status === "rejected" && request.rejection_reason ? (
                            <span className="mt-1 block text-rose-700">เหตุผล: {request.rejection_reason}</span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="shrink-0 sm:pt-0.5">
                      <RegistrationActions request={request} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          basePath="/registrations"
          params={{ status, q: first(params.q), class: first(params.class) }}
        />
      </Card>
    </div>
  );
}
