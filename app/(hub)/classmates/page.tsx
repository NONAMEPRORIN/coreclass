import type { Metadata } from "next";
import { Suspense } from "react";
import { Award, GraduationCap, ShieldCheck, UserRound, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button";
import { ClassmateDirectory } from "@/components/classmates/classmate-directory";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { requireUser } from "@/lib/auth";
import { getClassDirectory } from "@/lib/queries/classmates";

export const metadata: Metadata = { title: "สมาชิกในห้อง" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ClassmatesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Classmates searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function Classmates({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const directory = await getClassDirectory(user, first(params.class));

  if (!directory) {
    return (
      <EmptyState
        icon={<Users className="size-6" />}
        title="ยังไม่พบห้องเรียนของคุณ"
        description="บัญชีของคุณยังไม่ถูกกำหนดห้องเรียน หรือคุณยังไม่ได้เป็นครูที่ปรึกษาของห้องใด"
        action={
          <ButtonLink href="/dashboard" variant="secondary" size="sm">
            กลับแดชบอร์ด
          </ButtonLink>
        }
      />
    );
  }

  const rankHolders = directory.members.filter((member) => member.ranks.length > 0).length;
  const students = directory.members.filter((member) => member.role === "student").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Class Members"
        title={`สมาชิกในห้อง ${directory.className}`}
        description="ทำเนียบเพื่อนร่วมห้องพร้อมยศพิเศษที่เปิดเผยได้ — แสดงชื่อ รูป ยศ และวันที่ได้รับยศ โดยไม่เปิดเผยอีเมลหรือข้อมูลการเงินส่วนบุคคล"
        actions={
          <>
            <TreasuryClassSwitcher classes={directory.classes} current={directory.classId} />
            <ButtonLink href="/profile" variant="secondary" size="sm">
              โปรไฟล์ของฉัน
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="สมาชิกในห้อง"
          value={directory.members.length}
          icon={<Users className="size-5" />}
          tone="brand"
          hint={`นักเรียน ${students} คน`}
        />
        <StatCard
          label="ผู้ได้รับยศพิเศษ"
          value={rankHolders}
          icon={<Award className="size-5" />}
          tone="violet"
          hint="นับเฉพาะยศที่ยังมีผล"
        />
        <StatCard
          label="ประเภทยศที่ใช้"
          value={directory.rankOptions.length}
          icon={<ShieldCheck className="size-5" />}
          tone="sky"
          hint="กำหนดโดย Admin / หัวหน้าห้อง"
        />
        <StatCard
          label="ครูที่ปรึกษา"
          value={directory.homeroomTeacher?.full_name ?? "—"}
          icon={<GraduationCap className="size-5" />}
          tone="emerald"
          hint={directory.gradeLevel ?? "ไม่ระบุระดับชั้น"}
        />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          {directory.homeroomTeacher ? (
            <>
              <Avatar
                name={directory.homeroomTeacher.full_name}
                src={directory.homeroomTeacher.avatar_url}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{directory.homeroomTeacher.full_name}</p>
                <p className="text-[11px] text-muted">ครูที่ปรึกษาห้อง {directory.className}</p>
              </div>
              <Badge tone="info" className="ml-auto">
                ครูที่ปรึกษา
              </Badge>
            </>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted">
              <UserRound className="size-4" /> ยังไม่ระบุครูที่ปรึกษาของห้องนี้
            </div>
          )}
        </div>
      </Card>

      <ClassmateDirectory members={directory.members} />

      <p className="flex items-start gap-2 rounded-xl border border-line bg-white p-4 text-[11px] leading-6 text-muted">
        <Wallet className="mt-0.5 size-4 shrink-0 text-slate-400" />
        หน้านี้ไม่แสดงข้อมูลการชำระเงินหรือข้อมูลติดต่อส่วนบุคคลของสมาชิก — การเห็นยศพิเศษของเพื่อนร่วมห้องเป็นข้อมูลที่เปิดเผยได้ตามนโยบายของห้อง
      </p>
    </div>
  );
}
