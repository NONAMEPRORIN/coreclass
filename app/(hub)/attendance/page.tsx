import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CalendarCheck2, CalendarX2, Clock3, FileCheck2, Percent, UserRoundCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { buttonStyles } from "@/components/ui/button";
import { AttendanceBoard } from "@/components/attendance/attendance-board";
import { requireUser } from "@/lib/auth";
import { getAttendanceWorkspace, getMyAttendance } from "@/lib/queries/attendance";
import { ATTENDANCE_STATUS_META, formatDateKey, formatTime, todayDateKey } from "@/lib/utils";

export const metadata: Metadata = { title: "การเข้าเรียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AttendancePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AttendanceView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function AttendanceView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayDateKey();

  if (user.role === "student") {
    const data = await getMyAttendance(user);
    return (
      <div className="space-y-6">
        <PageHeader
          title="การเข้าเรียนของฉัน"
          eyebrow="My attendance"
          description="ประวัติการมาเรียน ขาด ลา และมาสายของคุณ — แก้ไขได้โดยครูหรือผู้ดูแลระบบเท่านั้น"
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="อัตราการเข้าเรียน" value={`${data.rate}%`} icon={<Percent className="size-5" />} tone="emerald" hint="มา/สาย/ลา เทียบทั้งหมด" />
          <StatCard label="มาเรียน" value={data.counts.present} icon={<UserRoundCheck className="size-5" />} hint={`จาก ${data.counts.total} ครั้ง`} />
          <StatCard label="ขาดเรียน" value={data.counts.absent} icon={<CalendarX2 className="size-5" />} tone="rose" hint="ควรติดต่อครูประจำชั้น" />
          <StatCard label="มาสาย / ลา" value={data.counts.late + data.counts.excused} icon={<Clock3 className="size-5" />} tone="amber" hint={`${data.last30.total} รายการใน 30 วัน`} />
        </div>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>ประวัติการเข้าเรียน</CardTitle>
              <p className="mt-1 text-sm text-muted">แสดงสูงสุด 120 รายการล่าสุด พร้อมหมายเหตุจากครู</p>
            </div>
            <Link href="/calendar" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <CalendarCheck2 className="size-3.5" /> ปฏิทิน
            </Link>
          </CardHeader>
          {data.records.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 className="size-6" />}
              title="ยังไม่มีบันทึกการเข้าเรียน"
              description="เมื่อครูบันทึกการเข้าเรียน รายการจะแสดงที่นี่"
            />
          ) : (
            <div className="divide-y divide-line/70">
              {data.records.map((record) => {
                const meta = ATTENDANCE_STATUS_META[record.status];
                return (
                  <div key={record.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <span className="w-24 shrink-0 text-sm font-semibold text-ink">{formatDateKey(record.attendance_date)}</span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <span className="text-xs text-muted">{record.class?.name ?? "—"}</span>
                    {record.note ? <span className="min-w-0 text-xs text-ink-soft">{record.note}</span> : null}
                    <span className="ml-auto text-[11px] text-muted">อัปเดต {formatTime(record.updated_at)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    );
  }

  const data = await getAttendanceWorkspace(user, {
    classId: first(params.class),
    date: first(params.date) ?? today,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="การเข้าเรียน"
        eyebrow="Attendance"
        description="บันทึกและตรวจสอบการมาเรียนรายวันของห้องเรียนที่คุณดูแล พร้อมประวัติย้อนหลัง 14 วัน"
      />

      {data.classes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarCheck2 className="size-6" />}
            title="ยังไม่มีห้องเรียนที่คุณเข้าถึงได้"
            description="เมื่อมีห้องเรียนและนักเรียน ระบบจะให้บันทึกการเข้าเรียนที่นี่"
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="บันทึกแล้ว" value={`${data.counts.recorded}/${data.students.length}`} icon={<FileCheck2 className="size-5" />} hint={data.date} />
            <StatCard label="มาเรียน" value={data.counts.present} icon={<UserRoundCheck className="size-5" />} tone="emerald" hint="ในวันที่เลือก" />
            <StatCard label="ขาด / สาย" value={data.counts.absent + data.counts.late} icon={<CalendarX2 className="size-5" />} tone="rose" hint={`ขาด ${data.counts.absent} • สาย ${data.counts.late}`} />
            <StatCard label="ลา/ได้รับอนุญาต" value={data.counts.excused} icon={<CalendarCheck2 className="size-5" />} tone="sky" hint="บันทึกพร้อมหมายเหตุ" />
          </div>

          <Card>
            <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
              <form action="/attendance" method="get" className="flex flex-wrap items-center gap-2">
                <select
                  name="class"
                  defaultValue={data.selectedClassId ?? ""}
                  className="h-10 rounded-md border-2 border-ink/55 bg-white px-3 text-xs font-semibold text-ink"
                  aria-label="เลือกห้องเรียน"
                >
                  {data.classes.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} · {room.grade_level}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  name="date"
                  defaultValue={data.date}
                  max={today}
                  className="h-10 rounded-md border-2 border-ink/55 bg-white px-3 text-xs font-semibold text-ink"
                  aria-label="เลือกวันที่"
                />
                <button type="submit" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                  เปิดตาราง
                </button>
              </form>
              <div className="flex flex-wrap items-center gap-1.5 lg:ml-auto">
                <Link href={`/attendance?class=${data.selectedClassId}&date=${today}`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                  วันนี้
                </Link>
                <Link href="/timetable" className={buttonStyles({ variant: "ghost", size: "sm" })}>
                  ตารางเรียน
                </Link>
              </div>
            </div>
            <AttendanceBoard key={`${data.selectedClassId}:${data.date}`} classId={data.selectedClassId ?? ""} date={data.date} students={data.students} />
          </Card>

          {data.history.length > 0 ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>สรุป 14 วันล่าสุด</CardTitle>
                  <p className="mt-1 text-sm text-muted">เฉพาะวันที่มีการบันทึกแล้ว</p>
                </div>
              </CardHeader>
              <CardContent className="grid gap-2 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                {data.history.map((day) => (
                  <Link
                    key={day.date}
                    href={`/attendance?class=${data.selectedClassId}&date=${day.date}`}
                    className="flex items-center justify-between border border-line bg-surface-muted px-3 py-2 text-xs transition hover:border-ink hover:bg-brand-soft"
                  >
                    <span className="font-semibold text-ink">{formatDateKey(day.date)}</span>
                    <span className="text-muted">
                      มา {day.present} • ขาด {day.absent} • สาย {day.late} • ลา {day.excused}
                    </span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
