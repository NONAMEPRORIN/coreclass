import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck, UserCog } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ActionButton } from "@/components/ui/action-button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { listPermissionCandidates, listPermissionedStaff } from "@/lib/queries/student-identity";
import { setStaffPermission } from "@/lib/actions/student-identity";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "สิทธิ์เจ้าหน้าที่" };

const PERMISSIONS = [
  { key: "students.search_id", label: "ค้นหานักเรียนด้วยรหัส" },
  { key: "student_id.verify", label: "ตรวจสอบ QR บัตรนักเรียน" },
  { key: "lost_found.review", label: "ตรวจสอบคำขอเคลมของหาย" },
  { key: "lost_found.manage", label: "จัดการประกาศของหาย" },
  { key: "campus_report.view", label: "ดูเรื่องแจ้งปัญหา" },
  { key: "campus_report.manage", label: "จัดการเรื่องแจ้งปัญหา" },
  { key: "canteen.manage", label: "จัดการโรงอาหาร" },
  { key: "volunteer_events.view", label: "ดูกิจกรรมอาสา" },
  { key: "volunteer_events.manage", label: "จัดการกิจกรรมอาสา" },
  { key: "campus_moments.view", label: "ดูอัลบั้มภาพกิจกรรม" },
  { key: "campus_moments.manage", label: "จัดการอัลบั้มภาพกิจกรรม" },
  { key: "marketplace.moderate", label: "ตรวจสอบประกาศตลาดนักเรียน" },
];

export default function PermissionsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PermissionsView />
    </Suspense>
  );
}

async function PermissionsView() {
  const user = await requireAdmin();
  if (user.role !== "admin") redirect("/dashboard");
  const [staff, grants] = await Promise.all([listPermissionCandidates(), listPermissionedStaff()]);
  const byProfile = new Map<string, Set<string>>();
  for (const grant of grants) {
    const set = byProfile.get(grant.profile_id) ?? new Set<string>();
    set.add(grant.permission);
    byProfile.set(grant.profile_id, set);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="สิทธิ์เจ้าหน้าที่"
        eyebrow="Staff permissions"
        description="กำหนดสิทธิ์เพิ่มเติมให้ครูและเจ้าหน้าที่โรงเรียน ผู้ดูแลระบบมีสิทธิ์ทุกอย่างโดยอัตโนมัติ"
        breadcrumbs={[{ label: "ผู้ดูแลระบบ", href: "/admin" }, { label: "สิทธิ์เจ้าหน้าที่" }]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {PERMISSIONS.map((permission) => (
          <Card key={permission.key}>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-ink">{permission.label}</p>
                <p className="font-mono text-[10px] text-muted">{permission.key}</p>
              </div>
              <Badge tone="neutral">{grants.filter((grant) => grant.permission === permission.key).length}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="size-4" /> ครูและเจ้าหน้าที่ ({staff.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {staff.map((person) => {
            const granted = byProfile.get(person.id) ?? new Set<string>();
            return (
              <div key={person.id} className="rounded-md border-2 border-ink/15 bg-white p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={person.full_name} src={person.avatar_url} size="sm" />
                  <div>
                    <p className="text-sm font-bold text-ink">{person.full_name}</p>
                    <p className="text-[11px] text-muted">
                      {person.email} · {person.role === "teacher" ? "ครู" : "เจ้าหน้าที่โรงเรียน"}
                    </p>
                  </div>
                  <Badge tone={granted.size ? "brand" : "neutral"} className="ml-auto">
                    {granted.size} สิทธิ์
                  </Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {PERMISSIONS.map((permission) => {
                    const active = granted.has(permission.key);
                    return (
                      <ActionButton
                        key={permission.key}
                        action={setStaffPermission}
                        payload={{ profile_id: person.id, permission: permission.key, enabled: active ? "false" : "true" }}
                        variant={active ? "primary" : "ghost"}
                        size="sm"
                        title={permission.key}
                      >
                        {active ? "✓ " : "+ "}
                        {permission.label}
                      </ActionButton>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {staff.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <ShieldCheck className="size-4" /> ยังไม่มีครูหรือเจ้าหน้าที่ในระบบ
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}