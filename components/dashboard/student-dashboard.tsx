import Link from "next/link";
import { AlertTriangle, BookOpen, CheckCircle2, CircleDashed, Timer } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Donut } from "@/components/ui/progress";
import { WelcomeHero, TodaySchedule } from "@/components/dashboard/hero";
import { NotificationsPanel, UpcomingAssignments } from "@/components/dashboard/panels";
import type { StudentDashboard } from "@/lib/queries/dashboard";
import type { SessionUser } from "@/lib/auth";
import { subjectColor } from "@/lib/utils";

function SubjectsCard({ subjects }: { subjects: StudentDashboard["subjects"] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>วิชาที่เรียน</CardTitle>
          <p className="mt-1 text-sm text-muted">รายวิชาในห้องเรียนของคุณ</p>
        </div>
        <Link href="/subjects" className="text-xs font-semibold text-brand hover:underline">
          ดูทั้งหมด
        </Link>
      </CardHeader>
      <CardContent className="grid gap-2 pt-4 sm:grid-cols-2">
        {subjects.length === 0 ? (
          <p className="col-span-full py-4 text-center text-sm text-muted">ยังไม่มีวิชาในห้องเรียนนี้</p>
        ) : (
          subjects.map((subject) => (
            <Link
              key={subject.id}
              href="/subjects"
              className="flex items-center gap-3 border-2 border-ink/15 p-2.5 transition hover:border-ink hover:bg-brand-soft/50"
            >
              <span
                className="flex size-8 items-center justify-center border border-ink/20 text-[10px] font-bold"
                style={{ backgroundColor: `${subjectColor(subject.color)}18`, color: "#111111" }}
              >
                {subject.code.slice(0, 4)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink">{subject.name}</p>
                <p className="truncate text-[10px] text-muted">{subject.teacher}</p>
              </div>
              <BookOpen className="ml-auto size-3.5 text-muted" />
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function StudentDashboardView({ data, user }: { data: StudentDashboard; user: SessionUser }) {
  return (
    <div className="space-y-6">
      <WelcomeHero
        name={user.fullName.split(" ")[0] ?? user.fullName}
        eyebrow={`ห้อง ${data.className ?? "—"}`}
        title="สวัสดี"
        subtitle={
          data.dueSoon > 0
            ? `คุณมีงานที่ใกล้ถึงกำหนด ${data.dueSoon} รายการ และยังไม่ได้เริ่มอีก ${data.pending} รายการ เริ่มทำเลยเพื่อไม่ให้พลาดกำหนดส่ง`
            : `ตอนนี้คุณทำงานเสร็จแล้ว ${data.completed} จาก ${data.assignmentCount} รายการ เยี่ยมมาก!`
        }
        right={
          <div className="flex items-center gap-4 border-2 border-ink bg-white p-3 shadow-[3px_3px_0_#111111]">
            <Donut value={data.completed} total={Math.max(data.assignmentCount, 1)} size={92} color="#111111" sublabel="ความสำเร็จ" />
            <div className="hidden text-xs text-ink sm:block">
              <p className="font-semibold text-ink">{data.assignmentCount} งานทั้งหมด</p>
              <p className="mt-1">เสร็จแล้ว {data.completed} งาน</p>
              <p>ค้างอยู่ {data.assignmentCount - data.completed} งาน</p>
            </div>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="ยังไม่เริ่ม" value={data.pending} icon={<CircleDashed className="size-5" />} tone="amber" hint="งานที่ยังไม่ได้ลงมือ" />
        <StatCard label="กำลังทำ" value={data.inProgress} icon={<Timer className="size-5" />} tone="sky" hint="ดำเนินการอยู่" />
        <StatCard label="เสร็จแล้ว" value={data.completed} icon={<CheckCircle2 className="size-5" />} tone="emerald" hint={`ความสำเร็จ ${data.completionRate}%`} />
        <StatCard
          label="เลยกำหนด"
          value={data.overdue}
          icon={<AlertTriangle className="size-5" />}
          tone="rose"
          hint={data.overdue > 0 ? "ต้องรีบจัดการ" : "ไม่มีงานเลยกำหนด"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UpcomingAssignments
            rows={data.upcoming}
            description="เรียงตามกำหนดส่งที่ใกล้ที่สุด"
            title="งานที่ต้องทำต่อ"
          />
        </div>
        <TodaySchedule items={data.todaySchedule} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SubjectsCard subjects={data.subjects} />
        <NotificationsPanel items={data.notifications} />
      </div>
    </div>
  );
}
