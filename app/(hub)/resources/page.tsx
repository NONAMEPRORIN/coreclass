import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { FileText, FolderOpen, Image as ImageIcon, Link2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ResourceForm } from "@/components/resources/resource-form";
import { ResourceCard } from "@/components/resources/resource-card";
import { requireUser } from "@/lib/auth";
import { listResources } from "@/lib/queries/resources";
import { isAdmin, isStaff } from "@/lib/permissions";

export const metadata: Metadata = { title: "แหล่งเรียนรู้" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ResourcesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResourcesView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function ResourcesView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const data = await listResources(user, {
    q: first(params.q),
    category: first(params.category),
    classId: first(params.class),
    subjectId: first(params.subject),
    page: Number(first(params.page) ?? 1) || 1,
  });
  const staff = isStaff(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="แหล่งเรียนรู้"
        eyebrow="Resource center"
        description="รวมเอกสาร รูปภาพ และลิงก์บทเรียนของห้องเรียน—ไฟล์ถูกเก็บแบบ private และเปิดผ่าน signed URL อายุสั้น"
        actions={
          staff && data.classes.length > 0 ? (
            <ResourceForm
              classes={data.classes}
              subjects={data.subjects}
              isAdmin={isAdmin(user)}
            />
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="แหล่งเรียนรู้ทั้งหมด" value={data.counts.all} icon={<FolderOpen className="size-5" />} hint="ตามสิทธิ์ที่มองเห็น" />
        <StatCard label="เอกสาร/ไฟล์" value={data.counts.document} icon={<FileText className="size-5" />} tone="sky" hint="PDF, Office, CSV" />
        <StatCard label="รูปภาพ" value={data.counts.image} icon={<ImageIcon className="size-5" />} tone="amber" hint="JPG, PNG, WEBP, GIF" />
        <StatCard label="ลิงก์ภายนอก" value={data.counts.link} icon={<Link2 className="size-5" />} tone="violet" hint="เว็บ/ไดรฟ์/วิดีโอ" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput placeholder="ค้นหาชื่อ รายละเอียด วิชา หรือห้อง…" className="lg:max-w-sm" />
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <FilterSelect
              param="category"
              label="ทุกประเภท"
              options={[
                { value: "document", label: "เอกสาร/ไฟล์" },
                { value: "image", label: "รูปภาพ" },
                { value: "link", label: "ลิงก์ภายนอก" },
                { value: "other", label: "อื่น ๆ" },
              ]}
            />
            {user.role !== "student" && data.classes.length > 0 ? (
              <FilterSelect
                param="class"
                label="ทุกห้องเรียน"
                options={data.classes.map((room) => ({ value: room.id, label: room.name }))}
              />
            ) : null}
          </div>
        </div>

        {data.rows.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="size-6" />}
            title={first(params.q) || first(params.category) ? "ไม่พบแหล่งเรียนรู้ที่ตรงกับเงื่อนไข" : "ยังไม่มีแหล่งเรียนรู้"}
            description={
              first(params.q) || first(params.category)
                ? "ลองล้างตัวกรองหรือใช้คำค้นหาอื่น"
                : staff
                  ? "เพิ่มเอกสาร ลิงก์ หรือรูปภาพแรกให้ห้องเรียนของคุณ"
                  : "เมื่อครูเพิ่มแหล่งเรียนรู้ รายการจะแสดงที่นี่"
            }
            action={
              staff && data.classes.length > 0 ? (
                <ResourceForm classes={data.classes} subjects={data.subjects} isAdmin={isAdmin(user)} />
              ) : null
            }
          />
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.rows.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} user={user} isAdmin={isAdmin(user)} />
            ))}
          </div>
        )}

        <Pagination
          page={data.page}
          pageCount={data.pageCount}
          basePath="/resources"
          params={{
            q: first(params.q),
            category: first(params.category),
            class: first(params.class),
            subject: first(params.subject),
          }}
        />
      </Card>

      <p className="text-center text-[11px] text-muted">
        ต้องการดูตารางเรียน? <Link href="/timetable" className="font-semibold text-brand hover:underline">เปิดตารางเรียน</Link>
      </p>
    </div>
  );
}
