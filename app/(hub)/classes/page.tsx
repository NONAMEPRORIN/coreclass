import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight, BookOpen, ClipboardList, School, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ClassForm } from "@/components/classes/class-form";
import { ClassActions } from "@/components/classes/class-actions";
import { requireUser } from "@/lib/auth";
import { listClasses, listMemberOptions } from "@/lib/queries/classes";
import { isAdmin } from "@/lib/permissions";

export const metadata: Metadata = { title: "ห้องเรียน" };

export default function ClassesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ClassesView />
    </Suspense>
  );
}

async function ClassesView() {
  const user = await requireUser();
  const [classes, options] = await Promise.all([listClasses(), listMemberOptions()]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="ห้องเรียน"
        eyebrow="Classes"
        description={
          isAdmin(user)
            ? "จัดการห้องเรียน ครูประจำชั้น และดูภาพรวมจำนวนสมาชิก วิชา และงาน"
            : user.role === "teacher"
              ? "ห้องเรียนที่คุณเป็นครูประจำชั้นหรือสอนอยู่ พร้อมภาพรวมสมาชิกและงาน"
              : "ห้องเรียนของคุณ พร้อมข้อมูลครูประจำชั้นและรายวิชาที่เรียน"
        }
        actions={isAdmin(user) ? <ClassForm teachers={options.teachers} /> : null}
      />

      {classes.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface shadow-card">
          <EmptyState
            icon={<School className="size-6" />}
            title="ยังไม่มีห้องเรียน"
            description={isAdmin(user) ? "เริ่มต้นด้วยการสร้างห้องเรียนแรก" : "เมื่อคุณถูกจัดเข้าห้องเรียน ข้อมูลจะแสดงที่นี่"}
            action={isAdmin(user) ? <ClassForm teachers={options.teachers} triggerLabel="สร้างห้องเรียนแรก" /> : null}
          />
        </div>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {classes.map((room) => (
            <Card key={room.id} className="group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-pop">
              <div className="flex items-start justify-between gap-2 border-b border-line bg-gradient-to-br from-brand-soft/70 to-white p-5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white text-brand shadow-sm">
                    <School className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-ink">{room.name}</h3>
                    <p className="truncate text-[11px] text-muted">{room.grade_level}</p>
                  </div>
                </div>
                {isAdmin(user) ? <ClassActions room={room} teachers={options.teachers} /> : null}
              </div>

              <div className="p-5">
                <div className="flex items-center gap-2">
                  {room.teacher ? (
                    <>
                      <Avatar name={room.teacher.full_name} src={room.teacher.avatar_url} size="xs" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{room.teacher.full_name}</p>
                        <p className="text-[10px] text-muted">ครูประจำชั้น</p>
                      </div>
                    </>
                  ) : (
                    <Badge tone="warning">ยังไม่กำหนดครูประจำชั้น</Badge>
                  )}
                  {room.room ? <Badge tone="neutral" className="ml-auto">ห้อง {room.room}</Badge> : null}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-canvas/80 p-2.5">
                    <Users className="mx-auto size-4 text-sky-500" />
                    <p className="mt-1 text-sm font-bold text-ink">{room.memberCount}</p>
                    <p className="text-[10px] text-muted">สมาชิก</p>
                  </div>
                  <div className="rounded-xl bg-canvas/80 p-2.5">
                    <BookOpen className="mx-auto size-4 text-violet-500" />
                    <p className="mt-1 text-sm font-bold text-ink">{room.subjectCount}</p>
                    <p className="text-[10px] text-muted">วิชา</p>
                  </div>
                  <div className="rounded-xl bg-canvas/80 p-2.5">
                    <ClipboardList className="mx-auto size-4 text-emerald-500" />
                    <p className="mt-1 text-sm font-bold text-ink">{room.assignmentCount}</p>
                    <p className="text-[10px] text-muted">งาน</p>
                  </div>
                </div>

                <Link
                  href={`/classes/${room.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand transition hover:gap-2.5"
                >
                  ดูรายละเอียดห้องเรียน <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
