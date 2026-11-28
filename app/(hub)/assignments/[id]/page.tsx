import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, BookOpen, CalendarClock, Clock3, Layers, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Donut, Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { AssignmentForm } from "@/components/assignments/assignment-form";
import { AssignmentActions } from "@/components/assignments/assignment-actions";
import { StatusControl } from "@/components/assignments/status-control";
import { requireUser } from "@/lib/auth";
import { getAssignment, getAssignmentOptions } from "@/lib/queries/assignments";
import { canManageAssignment } from "@/lib/permissions";
import { ASSIGNMENT_STATUS_META, dueMeta, formatDateTime, formatRelative, percent } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export default function AssignmentDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AssignmentDetail params={params} />
    </Suspense>
  );
}

async function AssignmentDetail({ params }: { params: Params }) {
  await connection();
  const user = await requireUser();
  const { id } = await params;
  const assignment = await getAssignment(id, user);
  if (!assignment) notFound();

  const options = await getAssignmentOptions(user);
  const canManage = canManageAssignment(user, assignment);
  const due = dueMeta(assignment.due_date);
  const summary = assignment.progress_summary;
  const isStudent = user.role === "student";
  const completed = percent(summary.completed, summary.total);

  return (
    <div className="space-y-6">
      <PageHeader
        title={assignment.title}
        eyebrow={assignment.subject ? `${assignment.subject.code} · ${assignment.subject.name}` : "งาน"}
        breadcrumbs={[{ label: "งานที่ได้รับมอบหมาย", href: "/assignments" }, { label: assignment.title }]}
        description={`ห้อง ${assignment.class?.name ?? "—"} • โดย ${assignment.creator?.full_name ?? "ไม่ระบุผู้สร้าง"}`}
        actions={
          canManage ? (
            <div className="flex items-center gap-2">
              <AssignmentForm subjects={options.subjects} assignment={assignment} triggerLabel="แก้ไขงาน" variant="secondary" />
              <AssignmentActions assignment={assignment} subjects={options.subjects} />
            </div>
          ) : null
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>รายละเอียดงาน</CardTitle>
              <Badge tone={due.tone === "danger" ? "danger" : due.tone === "warning" ? "warning" : "neutral"}>
                {due.label}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-5 pt-4">
              <div className="grid gap-3 border border-line bg-surface-muted p-4 sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <CalendarClock className="size-4 text-brand" />
                  <div>
                    <p className="text-[11px] text-muted">กำหนดส่ง</p>
                    <p className="text-sm font-semibold text-ink">{formatDateTime(assignment.due_date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock3 className="size-4 text-sky-500" />
                  <div>
                    <p className="text-[11px] text-muted">นับจากนี้</p>
                    <p className="text-sm font-semibold text-ink">{formatRelative(assignment.due_date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="size-4 text-emerald-500" />
                  <div>
                    <p className="text-[11px] text-muted">ห้องเรียน</p>
                    <p className="text-sm font-semibold text-ink">{assignment.class?.name ?? "—"}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-ink">คำอธิบาย</h3>
                <p className="whitespace-pre-line text-sm leading-7 text-ink-soft">
                  {assignment.description || "ไม่มีการระบุรายละเอียดเพิ่มเติม"}
                </p>
              </div>

              {isStudent ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border border-line p-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">สถานะของฉัน</p>
                    <p className="mt-0.5 text-xs text-muted">อัปเดตสถานะเพื่อให้ครูเห็นความคืบหน้า</p>
                  </div>
                  <StatusControl assignmentId={assignment.id} current={assignment.my_status} />
                </div>
              ) : null}
            </CardContent>
          </Card>

          {!isStudent ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>ความคืบหน้านักเรียน</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    เสร็จแล้ว {summary.completed} • กำลังทำ {summary.in_progress} • ยังไม่เริ่ม {summary.pending} จากทั้งหมด{" "}
                    {summary.total} คน
                  </p>
                </div>
                <Badge tone="brand">{completed}%</Badge>
              </CardHeader>
              <CardContent className="pt-4">
                <Progress value={completed} tone={completed >= 80 ? "emerald" : completed >= 40 ? "sky" : "amber"} />
                <div className="mt-4 divide-y divide-line/70">
                  {assignment.studentProgress.length === 0 ? (
                    <EmptyState
                      title="ยังไม่มีนักเรียนในห้องนี้"
                      description="เพิ่มสมาชิกเข้าห้องเรียนเพื่อเริ่มติดตามความคืบหน้า"
                    />
                  ) : (
                    assignment.studentProgress.map((item) => {
                      const meta = ASSIGNMENT_STATUS_META[item.status];
                      return (
                        <div key={item.user_id} className="flex items-center gap-3 py-3">
                          <Avatar name={item.profile?.full_name ?? "?"} src={item.profile?.avatar_url} size="sm" />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/members/${item.user_id}`}
                              className="truncate text-sm font-medium text-ink hover:underline"
                            >
                              {item.profile?.full_name ?? "ไม่ทราบชื่อ"}
                            </Link>
                            <p className="truncate text-[11px] text-muted">{item.profile?.email}</p>
                          </div>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>ภาพรวม</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center pt-4">
              {isStudent ? (
                <Donut
                  value={assignment.my_status === "completed" ? 1 : 0}
                  total={1}
                  label={assignment.my_status === "completed" ? "100%" : "0%"}
                  sublabel="ความสำเร็จ"
                  color="#111111"
                />
              ) : (
                <Donut value={summary.completed} total={summary.total} sublabel={`จาก ${summary.total} คน`} />
              )}
              <div className="mt-4 w-full space-y-2 text-sm">
                <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                  <span className="text-muted">สถานะ</span>
                  <Badge tone={isStudent ? ASSIGNMENT_STATUS_META[assignment.my_status].tone : "brand"}>
                    {isStudent ? ASSIGNMENT_STATUS_META[assignment.my_status].label : `${completed}% เสร็จสิ้น`}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                  <span className="text-muted">วิชา</span>
                  <span className="font-medium text-ink">{assignment.subject?.code ?? "—"}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลประกอบ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm">
              <div className="flex items-start gap-2">
                <BookOpen className="mt-0.5 size-4 text-muted" />
                <div>
                  <p className="text-[11px] text-muted">วิชา</p>
                  <p className="font-medium text-ink">{assignment.subject?.name ?? "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Layers className="mt-0.5 size-4 text-muted" />
                <div>
                  <p className="text-[11px] text-muted">ห้องเรียน</p>
                  <p className="font-medium text-ink">{assignment.class?.name ?? "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 size-4 text-muted" />
                <div>
                  <p className="text-[11px] text-muted">สร้างเมื่อ</p>
                  <p className="font-medium text-ink">{formatDateTime(assignment.created_at)}</p>
                  <p className="mt-1 text-[11px] text-muted">แก้ไขล่าสุด {formatDateTime(assignment.updated_at)}</p>
                </div>
              </div>
              <Link
                href="/assignments"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <ArrowLeft className="size-3.5" /> กลับไปหน้างานทั้งหมด
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

