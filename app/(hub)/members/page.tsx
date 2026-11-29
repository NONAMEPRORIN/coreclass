import type { Metadata } from "next";
import { Suspense } from "react";
import { ShieldCheck, UserRound, Users, UserX } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { CreateMemberForm } from "@/components/members/create-member-form";
import { MemberTable } from "@/components/members/member-table";
import { requireRole } from "@/lib/auth";
import { listMembers, listMemberOptions } from "@/lib/queries/members";
import { isAdmin } from "@/lib/permissions";

export const metadata: Metadata = { title: "สมาชิก" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MembersView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function MembersView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole(["admin", "teacher"]);
  const params = await searchParams;
  const [result, options] = await Promise.all([
    listMembers(user, {
      q: first(params.q),
      role: first(params.role),
      classId: first(params.class),
      status: first(params.status),
      sort: first(params.sort),
      page: Number(first(params.page) ?? 1) || 1,
    }),
    listMemberOptions(),
  ]);
  const admin = isAdmin(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="สมาชิก"
        eyebrow="Members"
        description={
          admin
            ? "จัดการบัญชีผู้ใช้ บทบาท ห้องเรียน และสถานะการใช้งานของสมาชิกทุกคน"
            : "รายชื่อนักเรียนในห้องเรียนที่คุณดูแล (อ่านได้เท่านั้น)"
        }
        actions={admin ? <CreateMemberForm classes={options.classes} /> : null}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="สมาชิกทั้งหมด" value={result.counts.all} icon={<Users className="size-5" />} hint="ตามสิทธิ์ที่มองเห็น" />
        <StatCard label="นักเรียน" value={result.counts.students} icon={<UserRound className="size-5" />} tone="sky" hint="บัญชีนักเรียน" />
        <StatCard
          label="ครูและทีมงาน"
          value={result.counts.teachers + result.counts.admins + result.counts.schoolStaff + result.counts.vendors}
          icon={<ShieldCheck className="size-5" />}
          tone="violet"
          hint="ผู้สอน ผู้ดูแล เจ้าหน้าที่ และผู้ค้า"
        />
        <StatCard label="ปิดใช้งาน" value={result.counts.inactive} icon={<UserX className="size-5" />} tone="rose" hint="บัญชีที่ถูกระงับ" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput placeholder="ค้นหาชื่อหรืออีเมล…" className="lg:max-w-xs" />
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <FilterSelect
              param="role"
              label="ทุกบทบาท"
              options={[
                { value: "student", label: "นักเรียน" },
                { value: "teacher", label: "ครูผู้สอน" },
                { value: "school_staff", label: "เจ้าหน้าที่โรงเรียน" },
                { value: "canteen_vendor", label: "ผู้ค้าโรงอาหาร" },
                ...(admin ? [{ value: "admin", label: "ผู้ดูแลระบบ" }] : []),
              ]}
            />
            <FilterSelect
              param="class"
              label="ทุกห้องเรียน"
              options={result.classes.map((room) => ({ value: room.id, label: room.name }))}
            />
            <FilterSelect
              param="status"
              label="ทุกสถานะ"
              options={[
                { value: "active", label: "ใช้งาน" },
                { value: "inactive", label: "ปิดใช้งาน" },
              ]}
            />
            <FilterSelect
              param="sort"
              label="เรียงตามชื่อ"
              options={[
                { value: "name", label: "ชื่อ ก–ฮ" },
                { value: "newest", label: "เพิ่มล่าสุด" },
                { value: "class", label: "ห้องเรียน" },
              ]}
            />
          </div>
        </div>

        {result.rows.length === 0 ? (
          <EmptyState
            icon={<Users className="size-6" />}
            title="ไม่พบสมาชิก"
            description="ลองปรับตัวกรอง หรือเพิ่มสมาชิกใหม่เข้าสู่ระบบ"
            action={admin ? <CreateMemberForm classes={options.classes} /> : null}
          />
        ) : (
          <MemberTable rows={result.rows} classes={options.classes} canManage={admin} />
        )}

        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          basePath="/members"
          params={{
            q: first(params.q),
            role: first(params.role),
            class: first(params.class),
            status: first(params.status),
            sort: first(params.sort),
          }}
        />
      </Card>
    </div>
  );
}
