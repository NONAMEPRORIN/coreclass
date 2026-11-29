import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BarChart3, ListChecks, Lock, Vote } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { PollForm } from "@/components/polls/poll-form";
import { PollCard } from "@/components/polls/poll-card";
import { requireUser } from "@/lib/auth";
import { listPolls } from "@/lib/queries/polls";
import { isStaff } from "@/lib/permissions";

export const metadata: Metadata = { title: "โพลห้องเรียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function PollsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PollsView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function PollsView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const status = first(params.status) === "closed" ? "closed" : first(params.status) === "all" ? "all" : "open";
  const data = await listPolls(user, {
    q: first(params.q),
    classId: first(params.class),
    status: status === "all" ? undefined : status,
  });
  const staff = isStaff(user);

  const tabs = [
    { value: "open", label: "เปิดรับโหวต", count: data.counts.open },
    { value: "all", label: "ทั้งหมด", count: data.counts.all },
    { value: "closed", label: "ปิดแล้ว", count: data.counts.closed },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="โพลห้องเรียน"
        eyebrow="Classroom polls"
        description="สำรวจความคิดเห็นในห้องเรียน แยกจากระบบโหวตการเงินโดยสิ้นเชิง — หนึ่งคนหนึ่งคะแนน และเลือกได้หนึ่งคำตอบ"
        actions={staff && data.classes.length > 0 ? <PollForm classes={data.classes} /> : null}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="โพลที่เปิดอยู่" value={data.counts.open} icon={<Vote className="size-5" />} tone="emerald" hint="รับคะแนนอยู่" />
        <StatCard label="โพลทั้งหมด" value={data.counts.all} icon={<BarChart3 className="size-5" />} tone="sky" hint="ตามสิทธิ์ที่มองเห็น" />
        <StatCard label="ปิดแล้ว" value={data.counts.closed} icon={<Lock className="size-5" />} tone="violet" hint="ยังดูผลย้อนหลังได้" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = status === tab.value;
          return (
            <Link
              key={tab.value}
              href={`/polls?status=${tab.value}${first(params.class) ? `&class=${first(params.class)}` : ""}`}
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
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput placeholder="ค้นหาชื่อโพลหรือห้องเรียน…" className="sm:max-w-sm" />
          {staff && data.classes.length > 0 ? (
            <div className="sm:ml-auto">
              <FilterSelect
                param="class"
                label="ทุกห้องเรียน"
                options={data.classes.map((room) => ({ value: room.id, label: room.name }))}
              />
            </div>
          ) : null}
        </div>

        {data.rows.length === 0 ? (
          <EmptyState
            icon={<ListChecks className="size-6" />}
            title={status === "open" ? "ยังไม่มีโพลที่เปิดอยู่" : "ไม่พบโพล"}
            description={staff ? "สร้างโพลเพื่อสำรวจความคิดเห็นของนักเรียนในห้อง" : "เมื่อครูสร้างโพล โพลจะปรากฏที่นี่"}
            action={staff && data.classes.length > 0 ? <PollForm classes={data.classes} /> : null}
          />
        ) : (
          <div className="grid gap-5 p-5 xl:grid-cols-2">
            {data.rows.map((row) => (
              <PollCard key={row.poll.id} row={row} user={user} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
