import Link from "next/link";
import { ArrowRight, ShieldCheck, TrendingUp, UserRound, Users } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { WelcomeHero } from "@/components/dashboard/hero";
import { NotificationsPanel } from "@/components/dashboard/panels";
import type { AdminDashboard } from "@/lib/queries/dashboard";
import type { SessionUser } from "@/lib/auth";
import { formatRelative } from "@/lib/utils";

export function AdminDashboardView({ data, user }: { data: AdminDashboard; user: SessionUser }) {
  const totalMembers = data.counts.students + data.counts.teachers + data.counts.admins;

  return (
    <div className="space-y-6">
      <WelcomeHero
        name={user.fullName.split(" ")[0] ?? user.fullName}
        eyebrow="ผู้ดูแลระบบ • ภาพรวมสถานศึกษา"
        title="ยินดีต้อนรับ"
        subtitle={`ระบบมีสมาชิก ${totalMembers} บัญชี • ${data.counts.classes} ห้องเรียน • ${data.counts.subjects} รายวิชา และงานที่มอบหมายแล้ว ${data.counts.assignments} รายการ`}
        right={
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 border-2 border-ink bg-white px-4 py-3 text-[12px] font-bold text-ink transition hover:bg-brand-soft"
          >
            <ShieldCheck className="size-4" /> ไปที่ศูนย์ควบคุม <ArrowRight className="size-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="นักเรียน" value={data.counts.students} icon={<UserRound className="size-5" />} tone="sky" hint={`${data.counts.teachers} ครูผู้สอน`} />
        <StatCard label="ห้องเรียน" value={data.counts.classes} icon={<Users className="size-5" />} hint={`${data.counts.subjects} รายวิชา`} />
        <StatCard label="งานทั้งหมด" value={data.counts.assignments} icon={<TrendingUp className="size-5" />} tone="violet" hint="มอบหมายในระบบ" />
        <StatCard label="ความคืบหน้ารวม" value={`${data.completionRate}%`} icon={<ShieldCheck className="size-5" />} tone="emerald" hint={`บัญชีใช้งาน ${data.activeRate}%`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>ความคืบหน้าตามห้องเรียน</CardTitle>
              <p className="mt-1 text-sm text-muted">อัตราการส่งงานของนักเรียนแต่ละห้อง</p>
            </div>
            <Link href="/classes" className="text-xs font-semibold text-brand hover:underline">
              ดูทั้งหมด
            </Link>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {data.classOverview.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">ยังไม่มีห้องเรียนในระบบ</p>
            ) : (
              data.classOverview.map((room) => (
                <div key={room.id}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <Link href={`/classes/${room.id}`} className="font-semibold text-ink hover:underline">
                      {room.name}
                    </Link>
                    <span className="text-muted">
                      {room.members} คน • {room.subjects} วิชา • {room.completionRate}%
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

        <Card>
          <CardHeader>
            <div>
              <CardTitle>กิจกรรมล่าสุด</CardTitle>
              <p className="mt-1 text-sm text-muted">เปลี่ยนแปลงล่าสุดในระบบ</p>
            </div>
            <Link href="/admin/activity" className="text-xs font-semibold text-brand hover:underline">
              ดูทั้งหมด
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {data.recentActivity.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">ยังไม่มีกิจกรรม</p>
            ) : (
              data.recentActivity.slice(0, 6).map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 border border-ink bg-brand" />
                  <div className="min-w-0">
                    <p className="text-[12.5px] leading-5 text-ink-soft">{log.summary}</p>
                    <p className="text-[11px] text-muted">
                      {log.actor?.full_name ?? "ระบบ"} • {formatRelative(log.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <NotificationsPanel items={data.notifications} />
    </div>
  );
}
