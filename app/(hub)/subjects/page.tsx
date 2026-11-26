import type { Metadata } from "next";
import { Suspense } from "react";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SubjectCard } from "@/components/subjects/subject-card";
import { SubjectForm } from "@/components/subjects/subject-form";
import { requireUser } from "@/lib/auth";
import { listSubjects } from "@/lib/queries/subjects";
import { isStaff } from "@/lib/permissions";

export const metadata: Metadata = { title: "รายวิชา" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function SubjectsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SubjectsView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function SubjectsView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const { rows, classes, teachers } = await listSubjects(user, {
    q: first(params.q),
    classId: first(params.class),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="รายวิชา"
        eyebrow="Subjects"
        description={
          user.role === "student"
            ? `วิชาทั้งหมดที่เปิดสอนในห้อง ${user.className ?? "ของคุณ"} พร้อมครูผู้สอนและจำนวนงาน`
            : "จัดการรายวิชา ครูผู้สอน และห้องเรียนที่เกี่ยวข้อง"
        }
        actions={
          isStaff(user) ? (
            <SubjectForm classes={classes} teachers={teachers} isAdmin={user.role === "admin"} triggerLabel="เพิ่มวิชา" />
          ) : null
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput placeholder="ค้นหาชื่อวิชา รหัสวิชา…" className="sm:max-w-sm" />
        {user.role === "admin" ? (
          <FilterSelect
            param="class"
            label="ทุกห้องเรียน"
            options={classes.map((room) => ({ value: room.id, label: room.name }))}
          />
        ) : null}
        <p className="text-xs font-medium text-muted sm:ml-auto">ทั้งหมด {rows.length} วิชา</p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface shadow-card">
          <EmptyState
            icon={<BookOpen className="size-6" />}
            title={first(params.q) ? "ไม่พบวิชาที่ค้นหา" : "ยังไม่มีรายวิชา"}
            description={
              first(params.q)
                ? "ลองใช้คำค้นหาอื่น หรือล้างตัวกรอง"
                : isStaff(user)
                  ? "เริ่มต้นด้วยการเพิ่มวิชาแรกและกำหนดครูผู้สอน"
                  : "เมื่อผู้ดูแลระบบเพิ่มวิชาให้ห้องเรียน วิชาจะแสดงที่นี่"
            }
            action={
              isStaff(user) && !first(params.q) ? (
                <SubjectForm classes={classes} teachers={teachers} isAdmin={user.role === "admin"} triggerLabel="เพิ่มวิชาแรก" />
              ) : null
            }
          />
        </div>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((subject) => (
            <SubjectCard key={subject.id} subject={subject} user={user} classes={classes} teachers={teachers} />
          ))}
        </div>
      )}
    </div>
  );
}
