import Link from "next/link";
import { BookOpen, ClipboardList, Percent, School, Users } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AnnouncementShowcase } from "@/components/announcements/announcement-showcase";
import { CommandCenter } from "@/components/dashboard/command-center";
import { TodaySchedule } from "@/components/dashboard/hero";
import { NotificationsPanel, UpcomingAssignments } from "@/components/dashboard/panels";
import type { TeacherDashboard } from "@/lib/queries/dashboard";
import type { Announcement } from "@/types";

export function TeacherDashboardView({
  data,
  announcements,
}: {
  data: TeacherDashboard;
  announcements: Announcement[];
}) {
  return (
    <div className="space-y-6">
      <AnnouncementShowcase announcements={announcements} role="teacher" />

      <CommandCenter command={data.command} role="teacher" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="งานที่ดูแล" value={data.assignmentCount} icon={<ClipboardList className="size-5" />} hint="งานที่คุณมอบหมาย" />
        <StatCard label="นักเรียนในความดูแล" value={data.studentCount} icon={<Users className="size-5" />} tone="sky" hint={`${data.classCount} ห้องเรียน`} />
        <StatCard label="วิชาที่สอน" value={data.subjectCount} icon={<BookOpen className="size-5" />} tone="violet" hint="รายวิชาที่คุณรับผิดชอบ" />
        <StatCard label="อัตราความสำเร็จ" value={`${data.completionRate}%`} icon={<Percent className="size-5" />} tone="emerald" hint="เฉลี่ยจากทุกงาน" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UpcomingAssignments
            rows={data.awaitingReview}
            title="งานที่ยังรอความคืบหน้า"
            description="งานที่ยังมีนักเรียนทำไม่เสร็จ เรียงตามกำหนดส่ง"
            showProgress
          />
        </div>
        <TodaySchedule items={data.todaySchedule} showClass />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>ความคืบหน้าตามห้องเรียน</CardTitle>
              <p className="mt-1 text-sm text-muted">อัตราการส่งงานของนักเรียนในแต่ละห้อง</p>
            </div>
            <School className="size-4 text-muted" />
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {data.classPerformance.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">ยังไม่มีห้องเรียนในความดูแล</p>
            ) : (
              data.classPerformance.map((room) => (
                <div key={room.id}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <Link href={`/classes/${room.id}`} className="font-semibold text-ink hover:underline">
                      {room.name}
                    </Link>
                    <span className="text-muted">
                      {room.members} คน • {room.completionRate}%
                    </span>
                  </div>
                  <Progress
                    value={room.completionRate}
                    tone={room.completionRate >= 70 ? "emerald" : room.completionRate >= 40 ? "sky" : "amber"}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <NotificationsPanel items={data.notifications} />
      </div>
    </div>
  );
}
