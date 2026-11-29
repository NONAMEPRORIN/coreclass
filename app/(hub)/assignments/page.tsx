import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircle2, CircleDashed, ClipboardList, Timer } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { AssignmentCard } from "@/components/assignments/assignment-card";
import { AssignmentForm } from "@/components/assignments/assignment-form";
import { requireUser } from "@/lib/auth";
import { listAssignments, getAssignmentOptions } from "@/lib/queries/assignments";
import { canCreateAssignment, canManageAssignment } from "@/lib/permissions";

export const metadata: Metadata = { title: "งานที่ได้รับมอบหมาย" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AssignmentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AssignmentsView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function AssignmentsView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;

  const page = Number(first(params.page) ?? 1) || 1;
  const [result, options] = await Promise.all([
    listAssignments(user, {
      q: first(params.q),
      status: first(params.status),
      subjectId: first(params.subject),
      deadline: first(params.deadline),
      page,
    }),
    getAssignmentOptions(user),
  ]);

  const isStudent = user.role === "student";
  const description = isStudent
    ? `งานทั้งหมดของห้อง ${user.className ?? "ของคุณ"} พร้อมกำหนดส่งและสถานะล่าสุด`
    : "ติดตามงานทั้งหมดที่คุณมอบหมาย ดูความคืบหน้าของนักเรียน และจัดการกำหนดส่ง";

  return (
    <div className="space-y-6">
      <PageHeader
        title="งานที่ได้รับมอบหมาย"
        description={description}
        eyebrow="Assignments"
        actions={
          canCreateAssignment(user) && options.subjects.length > 0 ? (
            <AssignmentForm subjects={options.subjects} />
          ) : canCreateAssignment(user) ? (
            <p className="border-2 border-ink/20 bg-brand-soft px-3 py-2 text-[11px] font-semibold text-ink">
              ยังไม่มีวิชาที่คุณสอน — สร้างวิชาก่อนมอบหมายงาน
            </p>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={isStudent ? "งานทั้งหมด" : "งานที่ดูแล"}
          value={result.counts.all}
          icon={<ClipboardList className="size-5" />}
          hint={isStudent ? `ห้อง ${user.className ?? "-"}` : `ความคืบหน้ารวม ${result.completionRate}%`}
        />
        <StatCard
          label={isStudent ? "ยังไม่เริ่ม" : "ยังไม่มีความคืบหน้า"}
          value={result.counts.pending}
          icon={<CircleDashed className="size-5" />}
          tone="amber"
          hint="ต้องเริ่มดำเนินการ"
        />
        <StatCard
          label={isStudent ? "กำลังทำ" : "กำลังดำเนินการ"}
          value={result.counts.in_progress}
          icon={<Timer className="size-5" />}
          tone="sky"
          hint="อยู่ระหว่างดำเนินการ"
        />
        <StatCard
          label={isStudent ? "เสร็จแล้ว" : "เสร็จครบทุกคน"}
          value={result.counts.completed}
          icon={<CheckCircle2 className="size-5" />}
          tone="emerald"
          hint={
            isStudent
              ? `อัตราความสำเร็จ ${result.counts.all ? Math.round((result.counts.completed / result.counts.all) * 100) : 0}%`
              : "ปิดงานได้แล้ว"
          }
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput placeholder="ค้นหาชื่องาน วิชา หรือห้องเรียน…" className="sm:max-w-sm" />
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <FilterSelect
              param="status"
              label="ทุกสถานะ"
              options={[
                { value: "pending", label: isStudent ? "ยังไม่เริ่ม" : "ยังไม่มีความคืบหน้า" },
                { value: "in_progress", label: isStudent ? "กำลังทำ" : "กำลังดำเนินการ" },
                { value: "completed", label: isStudent ? "เสร็จแล้ว" : "เสร็จครบทุกคน" },
              ]}
            />
            {result.subjects.length > 0 ? (
              <FilterSelect
                param="subject"
                label="ทุกวิชา"
                options={result.subjects.map((subject) => ({
                  value: subject.id,
                  label: `${subject.code} · ${subject.name}`,
                }))}
              />
            ) : null}
            <FilterSelect
              param="deadline"
              label="ทุกกำหนดส่ง"
              options={[
                { value: "overdue", label: "เลยกำหนดแล้ว" },
                { value: "soon", label: "ใกล้ถึงกำหนด (3 วัน)" },
                { value: "upcoming", label: "ยังไม่ถึงกำหนด" },
              ]}
            />
          </div>
        </div>

        {result.rows.length === 0 ? (
          <EmptyState
            title={first(params.q) || first(params.status) || first(params.deadline) ? "ไม่พบงานที่ตรงกับเงื่อนไข" : "ยังไม่มีงานในระบบ"}
            description={
              first(params.q) || first(params.status) || first(params.deadline)
                ? "ลองล้างตัวกรองหรือใช้คำค้นหาอื่น"
                : isStudent
                  ? "เมื่อครูมอบหมายงาน งานจะปรากฏที่นี่พร้อมการแจ้งเตือน"
                  : "เริ่มต้นด้วยการสร้างงานแรกให้กับนักเรียนในห้องเรียนของคุณ"
            }
            action={
              !isStudent && options.subjects.length > 0 ? (
                <AssignmentForm subjects={options.subjects} triggerLabel="สร้างงานแรก" />
              ) : null
            }
          />
        ) : (
          <div>
            {result.rows.map((row) => (
              <AssignmentCard
                key={row.id}
                row={row}
                role={user.role}
                canManage={!isStudent && canManageAssignment(user, row)}
                subjects={options.subjects}
              />
            ))}
          </div>
        )}

        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          basePath="/assignments"
          params={{ q: first(params.q), status: first(params.status), subject: first(params.subject), deadline: first(params.deadline) }}
        />
      </Card>
    </div>
  );
}

