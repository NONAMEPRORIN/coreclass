import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Award, CalendarDays, GraduationCap, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { PageSkeleton } from "@/components/ui/skeleton";
import { RankChips } from "@/components/ranks/rank-chips";
import { requireUser } from "@/lib/auth";
import { getClassmate, canViewClassmate } from "@/lib/queries/classmates";
import { rankLevelLabel, rankTone } from "@/lib/ranks-ui";
import { formatDate, ROLE_META } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export const metadata: Metadata = { title: "โปรไฟล์สมาชิกในห้อง" };

export default function ClassmateDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ClassmateDetail params={params} />
    </Suspense>
  );
}

async function ClassmateDetail({ params }: { params: Params }) {
  const user = await requireUser();
  const { id } = await params;
  const member = await getClassmate(id);

  if (!member) notFound();

  // กันการเปิดโปรไฟล์ข้ามห้องผ่าน URL โดยตรวจซ้ำที่ฝั่งเซิร์ฟเวอร์
  if (!(await canViewClassmate(user, member))) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Class Members"
        title={member.full_name}
        description="โปรไฟล์ที่เปิดเผยได้ของสมาชิกในห้อง — ชื่อ รูป ยศพิเศษ และข้อมูลการเป็นสมาชิกเท่านั้น"
        breadcrumbs={[{ label: "สมาชิกในห้อง", href: "/classmates" }, { label: member.full_name }]}
        actions={
          <Link
            href="/classmates"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
          >
            <ArrowLeft className="size-3.5" /> กลับทำเนียบสมาชิก
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <Avatar name={member.full_name} src={member.avatar_url} size="xl" />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-ink">{member.full_name}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone={ROLE_META[member.role].tone}>{ROLE_META[member.role].label}</Badge>
                  <Badge tone={member.status === "active" ? "success" : "neutral"}>
                    {member.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}
                  </Badge>
                  {member.ranks.length > 0 ? (
                    <Badge tone="brand">
                      <Award className="size-3" /> {member.ranks.length} ยศพิเศษ
                    </Badge>
                  ) : (
                    <Badge tone="neutral">ยังไม่ได้รับยศพิเศษ</Badge>
                  )}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                  <CalendarDays className="size-3.5" /> เป็นสมาชิกตั้งแต่ {formatDate(member.created_at)}
                </p>
              </div>
            </div>
          </Card>

          <SectionCard
            title="ยศและตำแหน่งพิเศษ"
            description="ยศที่ยังมีผลอยู่ในปัจจุบัน — การเปลี่ยนแปลงยศทำโดยผู้มีอำนาจตามลำดับขั้นเท่านั้น"
            action={<Award className="size-4 text-muted" />}
          >
            {member.ranks.length === 0 ? (
              <p className="border border-line bg-surface-muted p-4 text-sm text-muted">สมาชิกคนนี้ยังไม่ได้รับยศพิเศษ</p>
            ) : (
              <div className="space-y-3">
                <RankChips ranks={member.ranks} />
                <ul className="divide-y divide-line/70">
                  {member.ranks.map((rank) => (
                    <li
                      key={`${rank.id}-${rank.effective_from}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <Badge tone={rankTone(rank.rank_level)}>{rank.name}</Badge>
                        <span className="text-[11px] text-muted">Rank Level {rank.rank_level}</span>
                      </div>
                      <span className="text-[11px] text-muted">
                        {rankLevelLabel(rank.rank_level)} · มีผลตั้งแต่ {formatDate(rank.effective_from)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-5">
          <Card>
            <div className="border-b border-line p-4">
              <h2 className="text-sm font-semibold text-ink">ข้อมูลที่เปิดเผยได้</h2>
            </div>
            <div className="space-y-2 p-4 text-sm">
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">บทบาทในระบบ</span>
                <span className="font-medium text-ink">{ROLE_META[member.role].label}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="text-muted">สถานะบัญชี</span>
                <span className="font-medium text-ink">{member.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}</span>
              </div>
              <div className="flex items-center justify-between border border-line bg-surface-muted/70 px-3 py-2">
                <span className="flex items-center gap-1.5 text-muted">
                  <GraduationCap className="size-3.5" /> ระดับยศสูงสุด
                </span>
                <span className="font-medium text-ink">
                  {member.ranks.length > 0 ? rankLevelLabel(member.ranks[0].rank_level) : "สมาชิกทั่วไป"}
                </span>
              </div>
            </div>
          </Card>

          <div className="flex items-start gap-2 border border-line bg-white p-4 text-[11px] leading-6 text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            หน้านี้ไม่แสดงอีเมล เบอร์โทร ข้อมูลการชำระเงิน หรือคะแนนโหวตของสมาชิก — ข้อมูลเหล่านั้นถูกจำกัดสิทธิ์ที่ฐานข้อมูล
          </div>
        </div>
      </div>
    </div>
  );
}
