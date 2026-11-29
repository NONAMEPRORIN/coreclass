import type { Metadata } from "next";
import { Suspense } from "react";
import { IdCard, ScanLine, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { QrPanel } from "@/components/campus/qr-panel";
import { StudentSearchForm, StudentVerifyForm } from "@/components/campus/student-identity-tools";
import { requireUser } from "@/lib/auth";
import { getMyStudentIdentity } from "@/lib/queries/student-identity";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "รหัสนักเรียน / QR" };

export default function StudentIdPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StudentIdView />
    </Suspense>
  );
}

async function StudentIdView() {
  const user = await requireUser();
  const identity = await getMyStudentIdentity(user.id);
  const studentId = typeof identity?.student_id === "string" ? identity.student_id : user.studentId;
  const canVerify = hasPermission(user, "student_id.verify");
  const canSearch = hasPermission(user, "students.search_id");

  return (
    <div className="space-y-6">
      <PageHeader
        title="รหัสนักเรียน / QR"
        eyebrow="Student ID"
        description="บัตรนักเรียนดิจิทัลสำหรับยืนยันตัวตนในโรงเรียน พร้อมเครื่องมือตรวจสอบสำหรับเจ้าหน้าที่"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IdCard className="size-4" /> บัตรนักเรียนดิจิทัล
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border-[3px] border-ink bg-brand-soft p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70">CoreClass student ID</p>
              <p className="mt-1 text-xl font-bold text-ink">{user.fullName}</p>
              <p className="text-sm text-ink-soft">{user.email}</p>
              <div className="mt-4 inline-flex rounded border-2 border-ink bg-white px-3 py-1.5 font-mono text-lg font-bold tracking-widest text-ink">
                {studentId ?? "ยังไม่ผูกบัตร"}
              </div>
            </div>

            {user.role === "student" ? (
              <QrPanel />
            ) : (
              <p className="text-sm text-muted">QR บัตรนักเรียนสร้างได้เฉพาะบัญชีนักเรียน</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          {canVerify ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ScanLine className="size-4" /> ตรวจสอบ QR
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StudentVerifyForm />
              </CardContent>
            </Card>
          ) : null}

          {canSearch ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="size-4" /> ค้นหาด้วยรหัสนักเรียน
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StudentSearchForm />
              </CardContent>
            </Card>
          ) : null}

          {!canVerify && !canSearch ? (
            <Card>
              <CardContent className="text-sm leading-6 text-muted">
                หากต้องการตรวจสอบบัตรนักเรียน กรุณาติดต่อเจ้าหน้าที่ที่ได้รับสิทธิ์
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}