import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, BookOpen, CalendarDays, ClipboardList, DoorOpen, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ClassForm } from "@/components/classes/class-form";
import { ClassActions } from "@/components/classes/class-actions";
import { requireUser } from "@/lib/auth";
import { getClass, listMemberOptions } from "@/lib/queries/classes";
import { isAdmin } from "@/lib/permissions";
import { formatDate, ROLE_META, subjectColor } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export default function ClassDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ClassDetail params={params} />
    </Suspense>
  );
}

async function ClassDetail({ params }: { params: Params }) {
  await connection();
  const user = await requireUser();
  const { id } = await params;
  const data = await getClass(id);
  if (!data) notFound();

  const options = await listMemberOptions();
  const { room, members, subjects, assignmentCount, timetableCount } = data;
  const admin = isAdmin(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`ห้องเรียน ${room.name}`}
        breadcrumbs={[{ label: "ห้องเรียน", href: "/classes" }, { label: room.name }]}
        description={`${room.grade_level} • ${members.length} สมาชิก • ${subjects.length} วิชา`}
        actions={
          admin ? (
            <div className="flex items-center gap-2">
              <ClassForm teachers={options.teachers} room={room} triggerLabel="แก้ไขห้องเรียน" variant="secondary" />
              <ClassActions room={room} teachers={options.teachers} />
            </div>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="สมาชิก" value={members.length} icon={<Users className="size-5" />} hint="นักเรียนในห้อง" />
        <StatCard label="รายวิชา" value={subjects.length} icon={<BookOpen className="size-5" />} tone="violet" hint="เปิดสอนในห้องนี้" />
        <StatCard label="งานทั้งหมด" value={assignmentCount} icon={<ClipboardList className="size-5" />} tone="emerald" hint="มอบหมายแล้ว" />
        <StatCard label="คาบเรียน" value={timetableCount} icon={<CalendarDays className="size-5" />} tone="sky" hint="ในตารางสัปดาห์" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>สมาชิกในห้องเรียน</CardTitle>
                <p className="mt-1 text-sm text-muted">รายชื่อนักเรียนและบทบาทภายในห้อง</p>
              </div>
              <Badge tone="brand">{members.length} คน</Badge>
            </CardHeader>
            <CardContent className="pt-4">
              {members.length === 0 ? (
                <EmptyState
                  icon={<Users className="size-6" />}
                  title="ยังไม่มีสมาชิก"
                  description={admin ? "เพิ่มสมาชิกได้ที่เมนูสมาชิก แล้วกำหนดห้องเรียนให้กับนักเรียน" : "ยังไม่มีนักเรียนในห้องนี้"}
                  action={
                    admin ? (
                      <Link href="/members" className="text-xs font-semibold text-brand hover:underline">
                        ไปที่เมนูสมาชิก
                      </Link>
                    ) : null
                  }
                />
              ) : (
                <div className="divide-y divide-line/70">
                  {members.map((member) => (
                    <div key={member.id} className="flex items-center gap-3 py-3">
                      <Avatar name={member.full_name} src={member.avatar_url} size="sm" />
                      <div className="min-w-0 flex-1">
                        <Link href={`/members/${member.id}`} className="truncate text-sm font-medium text-ink hover:underline">
                          {member.full_name}
                        </Link>
                        <p className="truncate text-[11px] text-muted">{member.email}</p>
                      </div>
                      <Badge tone={member.status === "active" ? "success" : "neutral"}>
                        {member.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}
                      </Badge>
                      <Badge tone={ROLE_META[member.role].tone}>{ROLE_META[member.role].label}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>รายวิชาในห้องเรียน</CardTitle>
              <Badge tone="neutral">{subjects.length} วิชา</Badge>
            </CardHeader>
            <CardContent className="pt-4">
              {subjects.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">ยังไม่มีวิชาในห้องเรียนนี้</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {subjects.map((subject) => (
                    <Link
                      key={subject.id}
                      href={`/subjects/${subject.id}`}
                      className="flex items-center gap-3 border border-line p-3 transition hover:border-ink hover:bg-surface-muted"
                    >
                      <span
                        className="flex size-9 items-center justify-center rounded-lg text-[11px] font-bold"
                        style={{ backgroundColor: `${subjectColor(subject.color)}18`, color: "#111111" }}
                      >
                        {subject.code.slice(0, 4)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{subject.name}</p>
                        <p className="truncate text-[11px] text-muted">{subject.teacher?.full_name ?? "ยังไม่กำหนดครู"}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลห้องเรียน</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm">
              <div>
                <p className="text-[11px] text-muted">ครูประจำชั้น</p>
                {room.teacher ? (
                  <div className="mt-1.5 flex items-center gap-2">
                    <Avatar name={room.teacher.full_name} src={room.teacher.avatar_url} size="xs" />
                    <p className="text-sm font-medium text-ink">{room.teacher.full_name}</p>
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-muted">ยังไม่กำหนด</p>
                )}
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="flex items-center gap-1.5 text-muted">
                  <DoorOpen className="size-3.5" /> ห้องเรียน
                </span>
                <span className="font-medium text-ink">{room.room ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">สร้างเมื่อ</span>
                <span className="font-medium text-ink">{formatDate(room.created_at)}</span>
              </div>
              <p className="border border-line bg-surface-muted/70 px-3 py-2 text-xs leading-6 text-ink-soft">
                {room.description || "ไม่มีคำอธิบายเพิ่มเติม"}
              </p>
              <Link href="/classes" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">
                <ArrowLeft className="size-3.5" /> กลับไปหน้าห้องเรียน
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

