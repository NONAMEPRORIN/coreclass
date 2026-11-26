import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarClock,
  ClipboardList,
  History,
  Layers,
  School,
  ShieldCheck,
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { StatCard } from "@/components/ui/stat-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { requireAdmin } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries/dashboard";
import { dueMeta, formatDateTime, formatRelative } from "@/lib/utils";

export const metadata: Metadata = { title: "ศูนย์ควบคุมผู้ดูแลระบบ" };

export default function AdminPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminView />
    </Suspense>
  );
}

async function AdminView() {
  const user = await requireAdmin();
  const data = await getDashboardData(user);
  if (data.role !== "admin") return null;

  const totalMembers = data.counts.students + data.counts.teachers + data.counts.admins;

  return (
    <div className="space-y-6">
      <PageHeader
        title="ศูนย์ควบคุมผู้ดูแลระบบ"
        eyebrow="Admin console"
        description="ภาพรวมทั้งสถานศึกษา จัดการสมาชิก ห้องเรียน วิชา และติดตามความคืบหน้าของงานทั้งหมด"
        actions={
          <div className="flex flex-wrap gap-2">
            <AnnouncementForm />
            <ButtonLink href="/admin/ranks" variant="secondary" size="md">
              <Award className="size-4" /> ตำแหน่งและสิทธิ์
            </ButtonLink>
            <Link
              href="/members"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink-soft shadow-sm transition hover:text-brand"
            >
              <Users className="size-4" /> จัดการสมาชิก
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="นักเรียน" value={data.counts.students} icon={<UserRound className="size-5" />} tone="sky" hint={`จากสมาชิกทั้งหมด ${totalMembers} บัญชี`} />
        <StatCard label="ครูผู้สอน" value={data.counts.teachers} icon={<Users className="size-5" />} tone="violet" hint={`ผู้ดูแลระบบ ${data.counts.admins} บัญชี`} />
        <StatCard label="ห้องเรียน" value={data.counts.classes} icon={<School className="size-5" />} tone="brand" hint={`${data.counts.subjects} รายวิชา`} />
        <StatCard
          label="ความคืบหน้างาน"
          value={`${data.completionRate}%`}
          icon={<TrendingUp className="size-5" />}
          tone="emerald"
          hint={`งานทั้งหมด ${data.counts.assignments} รายการ`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>ภาพรวมห้องเรียน</CardTitle>
              <p className="mt-1 text-sm text-muted">อัตราความสำเร็จของงานและจำนวนสมาชิกในแต่ละห้อง</p>
            </div>
            <Link href="/classes" className="text-xs font-semibold text-brand hover:underline">
              ดูทั้งหมด
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {data.classOverview.length === 0 ? (
              <EmptyState icon={<Layers className="size-6" />} title="ยังไม่มีห้องเรียน" description="สร้างห้องเรียนเพื่อเริ่มจัดการข้อมูล" />
            ) : (
              <div className="space-y-3">
                {data.classOverview.map((room) => (
                  <div key={room.id} className="rounded-xl border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                          <School className="size-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink">{room.name}</p>
                          <p className="text-[11px] text-muted">
                            {room.members} สมาชิก • {room.subjects} วิชา
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-28 sm:w-40">
                          <Progress
                            value={room.completionRate}
                            tone={room.completionRate >= 70 ? "emerald" : room.completionRate >= 40 ? "sky" : "amber"}
                          />
                        </div>
                        <span className="w-10 text-right text-xs font-bold text-ink">{room.completionRate}%</span>
                        <Link href={`/classes/${room.id}`} className="text-muted hover:text-brand" aria-label={`ดูห้อง ${room.name}`}>
                          <ArrowUpRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>สถานะระบบ</CardTitle>
            <Badge tone="success">ทำงานปกติ</Badge>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {[
              { label: "บัญชีที่ใช้งาน", value: `${data.activeRate}%`, icon: ShieldCheck },
              { label: "บัญชีที่ถูกระงับ", value: `${data.inactiveMembers}`, icon: UserRound },
              { label: "งานที่มอบหมาย", value: `${data.counts.assignments}`, icon: ClipboardList },
              { label: "รายวิชา", value: `${data.counts.subjects}`, icon: BookOpen },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-xl bg-canvas/70 px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs text-muted">
                  <item.icon className="size-4 text-brand" /> {item.label}
                </span>
                <span className="text-sm font-bold text-ink">{item.value}</span>
              </div>
            ))}
            <Link
              href="/admin/activity"
              className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5 text-xs font-semibold text-brand transition hover:bg-brand-soft/50"
            >
              <span className="flex items-center gap-2">
                <History className="size-4" /> ดูบันทึกกิจกรรมทั้งหมด
              </span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>งานที่ใกล้ถึงกำหนด</CardTitle>
              <p className="mt-1 text-sm text-muted">งานที่นักเรียนต้องส่งในลำดับถัดไป</p>
            </div>
            <CalendarClock className="size-4 text-muted" />
          </CardHeader>
          <CardContent className="pt-4">
            {data.upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">ไม่มีงานที่ใกล้ถึงกำหนด</p>
            ) : (
              <div className="divide-y divide-line/70">
                {data.upcoming.map((assignment) => {
                  const due = dueMeta(assignment.due_date);
                  return (
                    <Link key={assignment.id} href={`/assignments/${assignment.id}`} className="flex items-center gap-3 py-3 hover:text-brand">
                      <span
                        className="flex size-9 items-center justify-center rounded-lg text-[10px] font-bold"
                        style={{
                          backgroundColor: `${assignment.subject?.color ?? "#6366f1"}18`,
                          color: assignment.subject?.color ?? "#6366f1",
                        }}
                      >
                        {assignment.subject?.code.slice(0, 4)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{assignment.title}</p>
                        <p className="text-[11px] text-muted">
                          {assignment.class?.name} • {formatDateTime(assignment.due_date)}
                        </p>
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

        <Card>
          <CardHeader>
            <div>
              <CardTitle>กิจกรรมล่าสุด</CardTitle>
              <p className="mt-1 text-sm text-muted">บันทึกการเปลี่ยนแปลงสำคัญในระบบ</p>
            </div>
            <History className="size-4 text-muted" />
          </CardHeader>
          <CardContent className="pt-4">
            {data.recentActivity.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">ยังไม่มีกิจกรรม</p>
            ) : (
              <div className="space-y-3">
                {data.recentActivity.slice(0, 5).map((log) => (
                  <div key={log.id} className="flex items-start gap-2.5">
                    <Avatar name={log.actor?.full_name ?? "ระบบ"} src={log.actor?.avatar_url} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] leading-5 text-ink">{log.summary}</p>
                      <p className="text-[11px] text-muted">
                        {log.actor?.full_name ?? "ระบบ"} • {formatRelative(log.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

