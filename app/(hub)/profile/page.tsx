import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeCheck, CalendarDays, Mail, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { PasswordForm, ProfileForm, SignOutButton } from "@/components/profile/profile-forms";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/lib/actions/auth";
import { getAllAssignments } from "@/lib/queries/assignments";
import { ROLE_META } from "@/lib/utils";

export const metadata: Metadata = { title: "โปรไฟล์ของฉัน" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileView />
    </Suspense>
  );
}

async function ProfileView() {
  const user = await requireUser();
  const assignments = await getAllAssignments(user);
  const roleMeta = ROLE_META[user.role];

  const completed =
    user.role === "student"
      ? assignments.filter((row) => row.my_status === "completed").length
      : assignments.reduce((sum, row) => sum + row.progress_summary.completed, 0);
  const total =
    user.role === "student" ? assignments.length : assignments.reduce((sum, row) => sum + row.progress_summary.total, 0);
  const rate = total ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="โปรไฟล์ของฉัน" eyebrow="Profile" description="จัดการข้อมูลส่วนตัวและความปลอดภัยของบัญชี" />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5">
          <Card>
            <CardContent className="flex flex-col items-center pt-6 text-center">
              <Avatar name={user.fullName} src={user.avatarUrl} size="xl" />
              <h2 className="mt-3 text-lg font-bold text-ink">{user.fullName}</h2>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                <Mail className="size-3.5" /> {user.email}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
                {user.className ? <Badge tone="brand">ห้อง {user.className}</Badge> : null}
                <Badge tone="success">ใช้งาน</Badge>
              </div>

              <div className="mt-5 w-full rounded-xl bg-canvas/70 p-4 text-left">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">{user.role === "student" ? "ความคืบหน้าของฉัน" : "ความคืบหน้ารวม"}</span>
                  <span className="font-bold text-ink">{rate}%</span>
                </div>
                <Progress className="mt-2" value={rate} tone={rate >= 70 ? "emerald" : rate >= 40 ? "sky" : "amber"} />
                <p className="mt-2 text-[11px] text-muted">
                  สำเร็จ {completed} จาก {total} หน่วยงาน
                </p>
              </div>

              <div className="mt-4 w-full space-y-2 text-left text-xs">
                <p className="flex items-center justify-between rounded-lg bg-canvas/70 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-muted">
                    <BadgeCheck className="size-3.5" /> บทบาท
                  </span>
                  <span className="font-medium text-ink">{roleMeta.label}</span>
                </p>
                <p className="flex items-center justify-between rounded-lg bg-canvas/70 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-muted">
                    <CalendarDays className="size-3.5" /> งานในระบบ
                  </span>
                  <span className="font-medium text-ink">{assignments.length} งาน</span>
                </p>
              </div>

              <div className="mt-5 w-full">
                <SignOutButton action={signOut} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-2 pt-5 text-xs leading-6 text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" />
              สิทธิ์การเข้าถึงข้อมูลถูกกำหนดจากบทบาทของคุณและบังคับใช้ที่ฐานข้อมูล (Row Level Security) ทุกครั้ง
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>ข้อมูลส่วนตัว</CardTitle>
                <p className="mt-1 text-sm text-muted">ชื่อที่แสดงและรูปโปรไฟล์จะปรากฏต่อครูและเพื่อนร่วมห้อง</p>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <ProfileForm profile={{ full_name: user.fullName, avatar_url: user.avatarUrl, email: user.email }} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>ความปลอดภัยของบัญชี</CardTitle>
                <p className="mt-1 text-sm text-muted">เปลี่ยนรหัสผ่านเป็นประจำเพื่อความปลอดภัย</p>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <PasswordForm />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลบัญชี</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 pt-4 text-sm sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg bg-canvas/70 px-3 py-2">
                <span className="text-muted">บทบาท</span>
                <span className="font-medium text-ink">{roleMeta.label}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-canvas/70 px-3 py-2">
                <span className="text-muted">ห้องเรียน</span>
                <span className="font-medium text-ink">{user.className ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-canvas/70 px-3 py-2">
                <span className="text-muted">ระดับชั้น</span>
                <span className="font-medium text-ink">{user.gradeLevel ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-canvas/70 px-3 py-2">
                <span className="text-muted">เขตเวลา</span>
                <span className="font-medium text-ink">Asia/Bangkok</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
