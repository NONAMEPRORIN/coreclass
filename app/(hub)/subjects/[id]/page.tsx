import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SubjectForm } from "@/components/subjects/subject-form";
import { SubjectActions } from "@/components/subjects/subject-actions";
import { requireUser } from "@/lib/auth";
import { getSubject, getSubjectOptions } from "@/lib/queries/subjects";
import { canManageSubject } from "@/lib/permissions";
import { DAY_NAMES, dueMeta, formatDateTime, subjectColor } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export default function SubjectDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SubjectDetail params={params} />
    </Suspense>
  );
}

async function SubjectDetail({ params }: { params: Params }) {
  await connection();
  const user = await requireUser();
  const { id } = await params;
  const [data, options] = await Promise.all([getSubject(id), getSubjectOptions()]);
  if (!data) notFound();

  const { subject, assignments, timetable, memberCount } = data;
  const classes = options.classes;
  const teachers = options.teachers.map((teacher) => ({ id: teacher.id, full_name: teacher.full_name }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={subject.name}
        eyebrow={subject.code}
        breadcrumbs={[{ label: "รายวิชา", href: "/subjects" }, { label: subject.name }]}
        description={`ห้อง ${subject.class?.name ?? "—"} • ${memberCount} นักเรียน • ${assignments.length} งาน`}
        actions={
          canManageSubject(user, subject) ? (
            <div className="flex items-center gap-2">
              <SubjectForm
                classes={classes}
                teachers={teachers}
                subject={subject}
                isAdmin={user.role === "admin"}
                triggerLabel="แก้ไขวิชา"
                variant="secondary"
              />
              <SubjectActions subject={subject} classes={classes} teachers={teachers} isAdmin={user.role === "admin"} />
            </div>
          ) : null
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลรายวิชา</CardTitle>
              <span className="size-4 border border-ink" style={{ backgroundColor: subjectColor(subject.color) }} />
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <p className="whitespace-pre-line text-sm leading-7 text-ink-soft">
                {subject.description || "ยังไม่มีคำอธิบายรายวิชา"}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="border border-line bg-surface-muted p-3">
                  <p className="text-[11px] text-muted">ครูผู้สอน</p>
                  <div className="mt-2 flex items-center gap-2">
                    {subject.teacher ? (
                      <>
                        <Avatar name={subject.teacher.full_name} src={subject.teacher.avatar_url} size="xs" />
                        <span className="truncate text-sm font-medium text-ink">{subject.teacher.full_name}</span>
                      </>
                    ) : (
                      <span className="text-sm text-muted">ยังไม่กำหนด</span>
                    )}
                  </div>
                </div>
                <div className="border border-line bg-surface-muted p-3">
                  <p className="text-[11px] text-muted">ห้องเรียน • นักเรียน</p>
                  <p className="mt-2 text-sm font-medium text-ink">
                    {subject.class?.name ?? "—"} • {memberCount} คน
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>งานในรายวิชา</CardTitle>
              <span className="text-[11px] font-semibold text-muted">{assignments.length} งาน</span>
            </CardHeader>
            <CardContent className="pt-4">
              {assignments.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList className="size-6" />}
                  title="ยังไม่มีงานในวิชานี้"
                  description="เมื่อมีการมอบหมายงาน รายการจะแสดงที่นี่"
                />
              ) : (
                <div className="divide-y divide-line/70">
                  {assignments.map((assignment) => {
                    const due = dueMeta(assignment.due_date);
                    return (
                      <Link
                        key={assignment.id}
                        href={`/assignments/${assignment.id}`}
                        className="flex items-center gap-3 py-3 transition hover:bg-surface-muted"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                          <ClipboardList className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{assignment.title}</p>
                          <p className="text-[11px] text-muted">กำหนดส่ง {formatDateTime(assignment.due_date)}</p>
                        </div>
                        <Badge tone={due.tone === "danger" ? "danger" : due.tone === "warning" ? "warning" : "neutral"}>
                          {due.label}
                        </Badge>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>ตารางเรียนวิชานี้</CardTitle>
              <CalendarDays className="size-4 text-muted" />
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              {timetable.length === 0 ? (
                <p className="text-sm text-muted">ยังไม่มีคาบเรียนในตาราง</p>
              ) : (
                timetable.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2 text-sm">
                    <span className="font-medium text-ink">{DAY_NAMES[entry.day_of_week]}</span>
                    <span className="text-muted">
                      {entry.start_time.slice(0, 5)}–{entry.end_time.slice(0, 5)}
                    </span>
                    <span className="text-xs font-semibold text-ink-soft">{entry.room ?? "—"}</span>
                  </div>
                ))
              )}
              <Link href="/timetable" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">
                <CalendarDays className="size-3.5" /> ดูตารางเรียนเต็ม
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>สรุปรายวิชา</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4 text-sm">
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">นักเรียน</span>
                <span className="font-semibold text-ink">{memberCount} คน</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">คาบเรียน</span>
                <span className="font-semibold text-ink">{timetable.length} คาบ</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">งานทั้งหมด</span>
                <span className="font-semibold text-ink">{assignments.length} งาน</span>
              </div>
              <Link
                href="/subjects"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <ArrowLeft className="size-3.5" /> กลับไปหน้ารายวิชา
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

