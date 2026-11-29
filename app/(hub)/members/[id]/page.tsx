import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, GraduationCap, Mail } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { MemberForm } from "@/components/members/member-form";
import { MemberActions } from "@/components/members/member-actions";
import { RankChips } from "@/components/ranks/rank-chips";
import { ActionForm } from "@/components/campus/action-form";
import { ActionButton } from "@/components/ui/action-button";
import { Field, Input } from "@/components/ui/input";
import { requireRole } from "@/lib/auth";
import { getMember, listMemberOptions } from "@/lib/queries/members";
import { getMemberRanks } from "@/lib/queries/classmates";
import { getMyStudentIdentity, listStaffPermissions } from "@/lib/queries/student-identity";
import { saveStudentIdentity, setStaffPermission } from "@/lib/actions/student-identity";
import { isAdmin } from "@/lib/permissions";
import { ACCOUNT_STATUS_META, ASSIGNMENT_STATUS_META, formatDate, formatDateTime, ROLE_META, subjectColor } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export default function MemberDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MemberDetail params={params} />
    </Suspense>
  );
}

async function MemberDetail({ params }: { params: Params }) {
  const viewer = await requireRole(["admin", "teacher"]);
  const { id } = await params;
  const [data, options] = await Promise.all([getMember(id, viewer), listMemberOptions()]);
  if (!data) notFound();

  const { member, progress, assignmentCount } = data;
  const ranks = member.class_id ? await getMemberRanks(member.class_id, member.id) : [];
  const admin = isAdmin(viewer);
  const [identity, staffPermissions] = admin
    ? await Promise.all([getMyStudentIdentity(member.id), listStaffPermissions(member.id)])
    : [null, []];
  const studentIdValue = typeof identity?.student_id === "string" ? identity.student_id : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={member.full_name}
        breadcrumbs={[{ label: "สมาชิก", href: "/members" }, { label: member.full_name }]}
        description={member.email}
        actions={
          admin ? (
            <MemberActions
              member={{
                id: member.id,
                full_name: member.full_name,
                role: member.role,
                status: member.status,
                class_id: member.class_id,
              }}
              classes={options.classes}
            />
          ) : null
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center">
              <Avatar name={member.full_name} src={member.avatar_url} size="xl" />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-ink">{member.full_name}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone={ROLE_META[member.role].tone}>{ROLE_META[member.role].label}</Badge>
                  <Badge tone={ACCOUNT_STATUS_META[member.status].tone}>{ACCOUNT_STATUS_META[member.status].label}</Badge>
                  {member.class ? <Badge tone="brand">ห้อง {member.class.name}</Badge> : null}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                  <Mail className="size-3.5" /> {member.email}
                </p>
              </div>
              {admin ? (
                <MemberForm
                  member={{
                    id: member.id,
                    full_name: member.full_name,
                    role: member.role,
                    status: member.status,
                    class_id: member.class_id,
                  }}
                  classes={options.classes}
                />
              ) : null}
            </CardContent>
          </Card>

          {admin && member.role === "student" ? (
            <Card>
              <CardHeader>
                <CardTitle>รหัสนักเรียนและบัตร QR</CardTitle>
              </CardHeader>
              <CardContent>
                <ActionForm action={saveStudentIdentity} submitLabel="บันทึกรหัสนักเรียน" className="space-y-3">
                  <input type="hidden" name="profile_id" value={member.id} />
                  <Field label="รหัสนักเรียน" htmlFor="member-student-id" hint="ใช้สำหรับค้นหาและออก QR บัตรนักเรียน">
                    <Input id="member-student-id" name="student_id" defaultValue={studentIdValue ?? ""} placeholder="เช่น 26001001" required />
                  </Field>
                </ActionForm>
                <p className="mt-3 text-[11px] text-muted">นักเรียนสามารถสร้าง QR ใหม่ได้เองจากหน้า “รหัสนักเรียน / QR”</p>
              </CardContent>
            </Card>
          ) : null}

          {admin && ["teacher", "school_staff"].includes(member.role) ? (
            <Card>
              <CardHeader>
                <CardTitle>สิทธิ์เพิ่มเติม</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ["students.search_id", "ค้นหาด้วยรหัส"],
                    ["student_id.verify", "ตรวจสอบ QR"],
                    ["lost_found.review", "ตรวจของหาย"],
                    ["lost_found.manage", "จัดการของหาย"],
                    ["campus_report.view", "ดูแจ้งปัญหา"],
                    ["campus_report.manage", "จัดการแจ้งปัญหา"],
                    ["canteen.manage", "จัดการโรงอาหาร"],
                    ["volunteer_events.view", "ดูกิจกรรมอาสา"],
                    ["volunteer_events.manage", "จัดการกิจกรรมอาสา"],
                    ["campus_moments.view", "ดูอัลบั้มภาพ"],
                    ["campus_moments.manage", "จัดการอัลบั้มภาพ"],
                    ["marketplace.moderate", "ตรวจตลาดนักเรียน"],
                  ].map(([key, label]) => {
                    const active = staffPermissions.some((permission) => permission.permission === key);
                    return (
                      <ActionButton
                        key={key}
                        action={setStaffPermission}
                        payload={{ profile_id: member.id, permission: key, enabled: active ? "false" : "true" }}
                        variant={active ? "primary" : "ghost"}
                        size="sm"
                        title={key}
                      >
                        {active ? "✓ " : "+ "}
                        {label}
                      </ActionButton>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>ความคืบหน้างานล่าสุด</CardTitle>
                <p className="mt-1 text-sm text-muted">สถานะงานที่ถูกอัปเดตล่าสุดของสมาชิก</p>
              </div>
              <Badge tone="neutral">{assignmentCount} งาน</Badge>
            </CardHeader>
            <CardContent className="pt-4">
              {progress.length === 0 ? (
                <EmptyState
                  icon={<GraduationCap className="size-6" />}
                  title="ยังไม่มีความคืบหน้า"
                  description="เมื่อสมาชิกอัปเดตสถานะงาน รายการจะแสดงที่นี่"
                />
              ) : (
                <div className="divide-y divide-line/70">
                  {progress.map((item) => (
                    <Link
                      key={`${item.assignment?.id}-${item.updated_at}`}
                      href={item.assignment ? `/assignments/${item.assignment.id}` : "/assignments"}
                      className="flex items-center gap-3 py-3 transition hover:bg-surface-muted"
                    >
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold"
                        style={{
                          backgroundColor: `${subjectColor(item.assignment?.subject?.color)}18`,
                          color: "#111111",
                        }}
                      >
                        {(item.assignment?.subject?.name ?? "งาน").slice(0, 3)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{item.assignment?.title ?? "งาน"}</p>
                        <p className="text-[11px] text-muted">อัปเดต {formatDateTime(item.updated_at)}</p>
                      </div>
                      <Badge tone={ASSIGNMENT_STATUS_META[item.status].tone}>
                        {ASSIGNMENT_STATUS_META[item.status].label}
                      </Badge>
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
              <div>
                <CardTitle>ยศและตำแหน่งพิเศษ</CardTitle>
                <p className="mt-1 text-sm text-muted">ยศที่ยังมีผลอยู่ในปัจจุบันของสมาชิก</p>
              </div>
              {member.class_id ? (
                <Link
                  href={`/admin/ranks?class=${member.class_id}`}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  จัดการ →
                </Link>
              ) : null}
            </CardHeader>
            <CardContent className="pt-4">
              <RankChips ranks={ranks} emptyLabel="ยังไม่ได้รับยศพิเศษ" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลบัญชี</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4 text-sm">
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">บทบาท</span>
                <span className="font-medium text-ink">{ROLE_META[member.role].label}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">ห้องเรียน</span>
                <span className="font-medium text-ink">{member.class?.name ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="flex items-center gap-1.5 text-muted">
                  <CalendarDays className="size-3.5" /> เข้าร่วมเมื่อ
                </span>
                <span className="font-medium text-ink">{formatDate(member.created_at)}</span>
              </div>
              <Link href="/members" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">
                <ArrowLeft className="size-3.5" /> กลับไปหน้าสมาชิก
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

