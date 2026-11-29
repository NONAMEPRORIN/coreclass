import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Award, BadgeCheck, CalendarDays, Mail, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { PasswordForm, ProfileForm, SignOutButton } from "@/components/profile/profile-forms";
import { RankChips } from "@/components/ranks/rank-chips";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/lib/actions/auth";
import { getAllAssignments } from "@/lib/queries/assignments";
import { getMyRanks } from "@/lib/queries/classmates";
import { rankLevelLabel } from "@/lib/ranks-ui";
import { formatDate, ROLE_META } from "@/lib/utils";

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
  const [assignments, myRanks] = await Promise.all([getAllAssignments(user), getMyRanks(user.id)]);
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
                {user.className ? <span className="text-xs text-muted">ห้อง {user.className}</span> : null}
              </div>
              {user.studentId ? (
                <p className="mt-2 text-xs text-muted">
                  รหัสนักเรียน <span className="font-mono font-semibold text-ink">{user.studentId}</span> ·{" "}
                  <Link href="/student-id" className="font-semibold text-ink underline underline-offset-4">
                    เปิดบัตร QR
                  </Link>
                </p>
              ) : null}

              <div className="mt-5 w-full border border-line bg-surface-muted p-4 text-left">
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
                <p className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-muted">
                    <BadgeCheck className="size-3.5" /> บทบาท
                  </span>
                  <span className="font-medium text-ink">{roleMeta.label}</span>
                </p>
                <p className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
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
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded bg-brand-soft text-brand">
                  <Award className="size-4" />
                </span>
                <div>
                  <CardTitle>ยศและตำแหน่งของฉัน</CardTitle>
                  <p className="mt-0.5 text-[11px] text-muted">ยศพิเศษที่เพื่อนร่วมห้องเห็นได้จากหน้าสมาชิกในห้อง</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border border-line bg-surface-muted/70 px-3 py-2 text-xs">
                <span className="text-muted">บทบาทในระบบ</span>
                <span className="font-medium text-ink">
                  {roleMeta.label} · {rankLevelLabel(user.role === "admin" ? 1 : user.role === "teacher" ? 2 : 100)}
                </span>
              </div>
              <RankChips ranks={myRanks} emptyLabel="ยังไม่ได้รับยศพิเศษ — ติดต่อครูที่ปรึกษาหรือหัวหน้าห้อง" />
              {myRanks.length > 0 ? (
                <ul className="space-y-1.5 text-[11px] text-muted">
                  {myRanks.slice(0, 4).map((rank) => (
                    <li key={`${rank.id}-${rank.effective_from}`} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        {rank.name}
                        {rank.class_name ? ` · ${rank.class_name}` : ""}
                      </span>
                      <span className="shrink-0">มีผลตั้งแต่ {formatDate(rank.effective_from)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Link href="/classmates" className="inline-flex text-xs font-semibold text-brand hover:underline">
                ดูยศของสมาชิกในห้อง →
              </Link>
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
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">บทบาท</span>
                <span className="font-medium text-ink">{roleMeta.label}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">ห้องเรียน</span>
                <span className="font-medium text-ink">{user.className ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">ระดับชั้น</span>
                <span className="font-medium text-ink">{user.gradeLevel ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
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
