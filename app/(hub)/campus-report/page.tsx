import type { Metadata } from "next";
import { Suspense } from "react";
import { TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { ActionForm } from "@/components/campus/action-form";
import { CampusReportCard } from "@/components/campus/campus-report-card";
import { requireUser } from "@/lib/auth";
import { listCampusReports, listCampusReportAssignees } from "@/lib/queries/campus-report";
import { listCampusLocations } from "@/lib/queries/campus";
import { createCampusReport } from "@/lib/actions/campus-report";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "รายงานปัญหาภายในโรงเรียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

export default function CampusReportPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CampusReportView searchParams={searchParams} />
    </Suspense>
  );
}

async function CampusReportView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const canManage = hasPermission(user, "campus_report.manage");
  const [reports, locations, assignees] = await Promise.all([
    listCampusReports({ status: first(params.status), category: first(params.category), q: first(params.q) }),
    listCampusLocations(),
    canManage ? listCampusReportAssignees() : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="แจ้งปัญหาภายในโรงเรียน"
        eyebrow="Campus report"
        description="แจ้งซ่อมและติดตามสถานะปัญหาในโรงเรียน พร้อมเลขที่เรื่องและประวัติการดำเนินการ"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                param="status"
                label="ทุกสถานะ"
                options={[
                  { value: "submitted", label: "ส่งเรื่อง" },
                  { value: "reviewing", label: "กำลังตรวจสอบ" },
                  { value: "assigned", label: "มอบหมายแล้ว" },
                  { value: "in_progress", label: "กำลังดำเนินการ" },
                  { value: "resolved", label: "แก้ไขแล้ว" },
                  { value: "closed", label: "ปิดเรื่อง" },
                  { value: "reopened", label: "เปิดใหม่" },
                  { value: "rejected", label: "ปฏิเสธ" },
                ]}
              />
              <FilterSelect
                param="category"
                label="ทุกหมวด"
                options={[
                  { value: "electrical", label: "ไฟฟ้า" },
                  { value: "plumbing", label: "ประปา" },
                  { value: "furniture", label: "ครุภัณฑ์" },
                  { value: "cleanliness", label: "ความสะอาด" },
                  { value: "safety", label: "ความปลอดภัย" },
                  { value: "network", label: "เครือข่าย" },
                  { value: "other", label: "อื่น ๆ" },
                ]}
              />
            </div>
            <SearchInput placeholder="ค้นหาเลขที่เรื่องหรือสถานที่…" className="sm:ml-auto sm:max-w-xs" />
          </CardHeader>
          <CardContent className="space-y-4">
            {reports.length === 0 ? (
              <EmptyState
                icon={<TriangleAlert className="size-5" />}
                title="ยังไม่มีเรื่องแจ้งปัญหา"
                description="แจ้งปัญหาที่พบเพื่อให้ผู้ดูแลระบบมอบหมายและติดตามได้"
              />
            ) : (
              reports.map((report) => (
                <CampusReportCard key={report.id} report={report} canManage={canManage} assignees={assignees} />
              ))
            )}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>แจ้งปัญหาใหม่</CardTitle>
          </CardHeader>
          <CardContent>
            <ActionForm action={createCampusReport} submitLabel="ส่งเรื่องแจ้งปัญหา" resetOnSuccess className="space-y-4">
              <Field label="หัวเรื่อง" htmlFor="title" required>
                <Input id="title" name="title" maxLength={180} placeholder="เช่น หลอดไฟห้อง 203 เสีย" required />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="หมวดหมู่" htmlFor="category" required>
                  <Select id="category" name="category" defaultValue="electrical" required>
                    <option value="electrical">ไฟฟ้า</option>
                    <option value="plumbing">ประปา</option>
                    <option value="furniture">ครุภัณฑ์</option>
                    <option value="cleanliness">ความสะอาด</option>
                    <option value="safety">ความปลอดภัย</option>
                    <option value="network">เครือข่าย</option>
                    <option value="other">อื่น ๆ</option>
                  </Select>
                </Field>
                <Field label="ความเร่งด่วน" htmlFor="priority">
                  <Select id="priority" name="priority" defaultValue="medium">
                    <option value="low">ต่ำ</option>
                    <option value="medium">ปานกลาง</option>
                    <option value="high">สูง</option>
                    <option value="critical">เร่งด่วนมาก</option>
                  </Select>
                </Field>
              </div>
              <Field label="สถานที่" htmlFor="location_id">
                <Select id="location_id" name="location_id" defaultValue="">
                  <option value="">ไม่ระบุ</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="รายละเอียด" htmlFor="description" required>
                <Textarea id="description" name="description" rows={4} maxLength={4000} required />
              </Field>
              <Field label="แนบรูปภาพ (ไม่บังคับ)" htmlFor="image">
                <Input id="image" name="image" type="file" accept="image/*" />
              </Field>
            </ActionForm>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}