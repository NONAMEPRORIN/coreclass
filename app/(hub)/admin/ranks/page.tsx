import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Award, Crown, Medal, ShieldCheck, UserCog, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TreasuryClassSwitcher } from "@/components/treasury/class-switcher";
import { AppointRankForm, RankDefinitionForm, ReplaceRankForm, RevokeRankForm, SystemRoleForm } from "@/components/ranks/rank-forms";
import { requireUser } from "@/lib/auth";
import {
  getRankPageData,
  getStaffMembers,
  getSystemRoleChanges,
  rankLevelLabel,
  resolveRankContext,
} from "@/lib/queries/ranks";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "ตำแหน่งและลำดับอำนาจ" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function RanksPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RankManagement searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function rankTone(level: number): "brand" | "info" | "success" | "neutral" {
  if (level <= 1) return "brand";
  if (level <= 2) return "info";
  if (level === 3) return "success";
  if (level === 4) return "info";
  return "neutral";
}

async function RankManagement({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const context = await resolveRankContext(user, first(params.class));

  if (!context.classId) {
    return (
      <EmptyState
        icon={<UserCog className="size-6" />}
        title="ยังไม่พบห้องเรียนสำหรับจัดการตำแหน่ง"
        description="เฉพาะผู้ดูแลระบบ ครูที่ปรึกษา และหัวหน้าห้องเท่านั้นที่เข้าถึงส่วนนี้ได้"
      />
    );
  }
  if (!context.canManage) redirect("/dashboard?error=forbidden");

  const data = await getRankPageData(context.classId);
  const [staff, roleHistory] = context.isAdmin
    ? await Promise.all([getStaffMembers(), getSystemRoleChanges(20)])
    : [[], []];
  const activeAdmins = staff.filter((member) => member.role === "admin" && member.status === "active").length;
  const query = (first(params.q) ?? "").trim().toLowerCase();
  const members = query ? data.members.filter((member) => member.full_name.toLowerCase().includes(query)) : data.members;

  const appointable = data.definitions.filter((rank) => rank.is_active && rank.rank_level > context.actorLevel);
  const revocable = data.current.filter((row) => row.rank && row.rank.rank_level > context.actorLevel && row.user_id !== user.id);
  const vacantSeats = data.definitions.reduce(
    (total, rank) => total + (rank.is_active && rank.max_holders ? Math.max(rank.max_holders - rank.holders, 0) : 0),
    0,
  );
  const history = [...data.history, ...data.current].sort((a, b) => b.appointed_at.localeCompare(a.appointed_at));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Role & Rank Management"
        title="ตำแหน่งและลำดับอำนาจ"
        description="แยก System Role (Admin/Teacher/Student) ออกจาก Special Rank — ใช้ตัวเลขระดับอำนาจควบคุมว่าใครแต่งตั้งใครได้ โดยตรวจที่ฐานข้อมูลทุกครั้ง"
        actions={
          <>
            <TreasuryClassSwitcher classes={context.classes} current={context.classId} />
            {appointable.length > 0 ? (
              <AppointRankForm classId={context.classId} members={data.members} ranks={appointable} />
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="อำนาจของคุณ"
          value={rankLevelLabel(context.actorLevel)}
          icon={<ShieldCheck className="size-5" />}
          tone={context.actorLevel <= 2 ? "brand" : context.actorLevel === 3 ? "emerald" : "sky"}
          hint={`Rank Level ${context.actorLevel >= 100 ? "—" : context.actorLevel} · เลขน้อย = สูงกว่า`}
        />
        <StatCard
          label="สมาชิกในห้อง"
          value={data.members.length}
          icon={<Users className="size-5" />}
          tone="sky"
          hint="System Role ไม่ถูกเปลี่ยนโดยการแต่งตั้ง"
        />
        <StatCard
          label="ตำแหน่งที่ใช้งาน"
          value={data.current.length}
          icon={<Medal className="size-5" />}
          tone="violet"
          hint={`ประเภทตำแหน่ง ${data.definitions.filter((rank) => rank.is_active).length} แบบ`}
        />
        <StatCard
          label="ที่นั่งว่าง"
          value={vacantSeats}
          icon={<Award className="size-5" />}
          tone="amber"
          hint="นับเฉพาะตำแหน่งที่กำหนดจำนวนสูงสุด"
        />
      </div>

      <SectionCard
        title="สมาชิกและตำแหน่งปัจจุบัน"
        description="แสดง System Role คู่กับ Special Rank — ตำแหน่งที่คุณมีอำนาจสูงกว่าจะมีปุ่มจัดการ"
        action={
          <form action="/admin/ranks" method="get" className="flex items-center gap-2">
            <input type="hidden" name="class" value={context.classId} />
            <input
              name="q"
              defaultValue={first(params.q) ?? ""}
              placeholder="ค้นหาชื่อสมาชิก…"
              className="h-9 w-40 border border-line bg-white px-2.5 text-xs text-ink outline-none focus:border-brand sm:w-52"
            />
            <button type="submit" className="rounded border-2 border-ink bg-brand px-3 py-1.5 text-xs font-bold text-ink">
              ค้นหา
            </button>
          </form>
        }
      >
        {members.length === 0 ? (
          <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ไม่พบสมาชิกที่ตรงกับคำค้น</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                  <th className="px-3 py-2">สมาชิก</th>
                  <th className="px-3 py-2">System Role</th>
                  <th className="px-3 py-2">Special Rank</th>
                  <th className="px-3 py-2">สถานะบัญชี</th>
                  <th className="px-3 py-2">เข้าร่วมเมื่อ</th>
                  {context.isAdmin ? <th className="px-3 py-2">จัดการ System Role</th> : null}
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id} className="border-b border-line/70 last:border-0">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={member.full_name} src={member.avatar_url} size="xs" />
                        <span className="font-medium text-ink">{member.full_name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-ink-soft">
                      {member.role === "admin" ? "Admin" : member.role === "teacher" ? "Teacher" : "Student"}
                    </td>
                    <td className="px-3 py-2.5">
                      {member.ranks.length === 0 ? (
                        <span className="text-xs text-muted">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {member.ranks.map((rank) => (
                            <Badge key={rank.assignment_id} tone={rankTone(rank.rank_level)}>
                              {rank.name} · {rank.rank_level}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                        <span
                          aria-hidden
                          className={`size-1.5 border border-ink ${
                            member.status === "active" ? "bg-ink" : "bg-white"
                          }`}
                        />
                        {member.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">{formatDate(member.created_at)}</td>
                    {context.isAdmin ? (
                      <td className="px-3 py-2.5">
                        <SystemRoleForm
                          member={member}
                          disabledReason={
                            member.id === user.id
                              ? "บัญชีของคุณ"
                              : member.role === "admin" && activeAdmins <= 1
                                ? "Admin คนสุดท้าย"
                                : undefined
                          }
                        />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {context.isAdmin ? (
        <>
          <SectionCard
            title="ผู้ดูแลระบบและครู"
            description="System Role ของบุคลากรทั้งระบบ — เฉพาะ Admin เท่านั้นที่เปลี่ยนได้ และต้องมี Admin ที่ใช้งานอยู่อย่างน้อย 1 คนเสมอ"
            action={<span className="text-[11px] font-semibold text-muted">Admin ที่ใช้งาน {activeAdmins} คน</span>}
          >
            {staff.length === 0 ? (
              <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ยังไม่พบบัญชีผู้ดูแลระบบหรือครู</p>
            ) : (
              <ul className="divide-y divide-line/70">
                {staff.map((member) => (
                  <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={member.full_name} src={member.avatar_url} size="xs" />
                      <div>
                        <p className="text-sm font-semibold text-ink">{member.full_name}</p>
                        <p className="text-[11px] text-muted">
                          เข้าร่วม {formatDate(member.created_at)} ·{" "}
                          {member.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={member.role === "admin" ? "brand" : "info"}>
                        {member.role === "admin" ? "Admin" : "Teacher"}
                      </Badge>
                      <SystemRoleForm
                        member={{ ...member, ranks: [] }}
                        disabledReason={
                          member.id === user.id
                            ? "บัญชีของคุณ"
                            : member.role === "admin" && activeAdmins <= 1
                              ? "Admin คนสุดท้าย"
                              : undefined
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="ประวัติการเปลี่ยน System Role"
            description="บันทึกผู้ดำเนินการ ผู้ถูกเปลี่ยน บทบาทเดิม บทบาทใหม่ เหตุผล และวันเวลา — ลบหรือแก้ไขไม่ได้"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                    <th className="px-3 py-2">สมาชิก</th>
                    <th className="px-3 py-2">บทบาทเดิม → ใหม่</th>
                    <th className="px-3 py-2">ผู้ดำเนินการ</th>
                    <th className="px-3 py-2">เหตุผล</th>
                    <th className="px-3 py-2">วันเวลา</th>
                  </tr>
                </thead>
                <tbody>
                  {roleHistory.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-sm text-muted">
                        ยังไม่มีประวัติการเปลี่ยน System Role
                      </td>
                    </tr>
                  ) : (
                    roleHistory.map((row) => (
                      <tr key={row.id} className="border-b border-line/70 last:border-0">
                        <td className="px-3 py-2.5 font-medium text-ink">{row.user?.full_name ?? "—"}</td>
                        <td className="px-3 py-2.5 text-xs text-ink-soft">
                          {rankLevelLabel(row.old_role === "admin" ? 1 : row.old_role === "teacher" ? 2 : 3)} →{" "}
                          <span className="font-semibold text-ink">
                            {rankLevelLabel(row.new_role === "admin" ? 1 : row.new_role === "teacher" ? 2 : 3)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-muted">{row.actor?.full_name ?? "ระบบ"}</td>
                        <td className="px-3 py-2.5 text-xs text-muted">{row.reason ?? "—"}</td>
                        <td className="px-3 py-2.5 text-xs text-muted">{formatDateTime(row.created_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          title="ตำแหน่งที่คุณแต่งตั้งได้"
          description="ระบบกรองเฉพาะตำแหน่งที่ระดับอำนาจต่ำกว่าคุณ (target_rank_level > actor_rank_level)"
          className="lg:col-span-2"
        >
          {appointable.length === 0 ? (
            <p className="border border-line bg-surface-muted p-4 text-sm text-muted">
              ไม่มีตำแหน่งที่คุณมีอำนาจแต่งตั้ง — ตำแหน่งที่แสดงต้องมี Rank Level มากกว่าระดับของคุณ
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {appointable.map((rank) => (
                <div key={rank.id} className="border border-line bg-surface-muted p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{rank.name}</p>
                    <Badge tone={rankTone(rank.rank_level)}>ระดับ {rank.rank_level}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted">{rank.description ?? "ไม่มีคำอธิบาย"}</p>
                  <p className="mt-2 text-[11px] font-semibold text-ink-soft">
                    ผู้ดำรงตำแหน่ง {rank.holders}
                    {rank.max_holders ? `/${rank.max_holders}` : " (ไม่จำกัด)"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="หลักการกำหนดสิทธิ์" description="บังคับใช้ที่ฐานข้อมูล ไม่ใช่แค่ซ่อนเมนู">
          <ul className="space-y-2.5 text-sm text-ink-soft">
            {[
              "System Role (Admin/Teacher/Student) แยกจาก Special Rank โดยสิ้นเชิง",
              "Admin = 1, Teacher = 2, Head = 3, Special Rank เริ่มที่ 4",
              "แต่งตั้งได้เฉพาะตำแหน่งที่ระดับต่ำกว่าตนเอง และห้ามแต่งตั้งตัวเอง",
              "Treasurer มีได้สูงสุด 3 คน และถูกตัดสิทธิ์ทันทีเมื่อถูกถอดถอน",
              "การเป็น Admin/Teacher/Head ไม่ได้ทำให้เป็น Treasurer อัตโนมัติ",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <SectionCard
        title="ถอดถอน / เปลี่ยนผู้ดำรงตำแหน่ง"
        description="ถอดถอนได้เฉพาะตำแหน่งที่ระดับอำนาจต่ำกว่าคุณ และต้องระบุเหตุผลทุกครั้ง"
      >
        {revocable.length === 0 ? (
          <p className="border border-line bg-surface-muted p-4 text-sm text-muted">ไม่มีตำแหน่งที่คุณสามารถถอดถอนได้ในขณะนี้</p>
        ) : (
          <ul className="divide-y divide-line/70">
            {revocable.map((assignment) => (
              <li key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-2.5">
                  <Avatar name={assignment.user?.full_name ?? "?"} src={assignment.user?.avatar_url} size="xs" />
                  <div>
                    <p className="text-sm font-semibold text-ink">{assignment.user?.full_name ?? "—"}</p>
                    <p className="text-[11px] text-muted">
                      {assignment.rank?.name} · ระดับ {assignment.rank?.rank_level} · มีผล {formatDate(assignment.effective_from)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <ReplaceRankForm assignment={assignment} members={data.members} />
                  <RevokeRankForm assignment={assignment} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="ประเภทตำแหน่งพิเศษ"
        description="ตำแหน่งระบบ (Head/Treasurer) ถูกล็อกระดับอำนาจ — ตำแหน่งใหม่ต้องมี Rank Level ตั้งแต่ 4 และห้ามลบ ใช้การปิดใช้งานแทน"
        action={context.isAdmin ? <RankDefinitionForm /> : null}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.definitions.map((rank) => (
            <div key={rank.id} className="border border-line bg-surface-muted p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{rank.name}</p>
                  <p className="text-[11px] uppercase tracking-wide text-muted">{rank.code}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone={rankTone(rank.rank_level)}>ระดับ {rank.rank_level}</Badge>
                  <Badge tone={rank.is_active ? "success" : "neutral"}>{rank.is_active ? "เปิดใช้งาน" : "ปิดใช้งาน"}</Badge>
                </div>
              </div>
              <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-muted">{rank.description ?? "ไม่มีคำอธิบาย"}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-ink-soft">
                  ผู้ดำรงตำแหน่ง {rank.holders}
                  {rank.max_holders ? `/${rank.max_holders}` : " (ไม่จำกัด)"}
                </p>
                {context.isAdmin ? <RankDefinitionForm rank={rank} /> : null}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="ประวัติการแต่งตั้งและถอดถอน"
        description="เก็บผู้ได้รับตำแหน่ง ผู้แต่งตั้ง วันเวลา เหตุผล วันสิ้นสุด และผู้ถอดถอน — ลบไม่ได้"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                <th className="px-3 py-2">ผู้ได้รับตำแหน่ง</th>
                <th className="px-3 py-2">ตำแหน่ง</th>
                <th className="px-3 py-2">ผู้แต่งตั้ง</th>
                <th className="px-3 py-2">วันที่มีผล / สิ้นสุด</th>
                <th className="px-3 py-2">เหตุผล</th>
                <th className="px-3 py-2">ผู้ถอดถอน / เหตุผล</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-sm text-muted">
                    ยังไม่มีประวัติการแต่งตั้ง
                  </td>
                </tr>
              ) : (
                history.map((row) => (
                  <tr key={row.id} className="border-b border-line/70 last:border-0">
                    <td className="px-3 py-2.5 font-medium text-ink">{row.user?.full_name ?? "—"}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={rankTone(row.rank?.rank_level ?? 99)}>
                        {row.rank?.name ?? "—"} · {row.rank?.rank_level ?? "—"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">{row.appointer?.full_name ?? "—"}</td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {formatDate(row.effective_from)} – {row.ended_on ? formatDate(row.ended_on) : "ปัจจุบัน"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">{row.reason}</td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {row.ended_at ? (
                        <>
                          {row.ender?.full_name ?? "ระบบ"} · {row.end_reason ?? "—"}
                        </>
                      ) : (
                        <span className="font-semibold text-emerald-600">กำลังดำรงตำแหน่ง</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <p className="flex items-start gap-2 border border-line bg-white p-4 text-xs leading-5 text-muted">
        <Crown className="mt-0.5 size-4 shrink-0 text-amber-500" />
        การแต่งตั้งตำแหน่งไม่เปลี่ยน System Role — Admin และ Teacher ยังคงเป็น System Role และไม่กลายเป็นเหรัญญิกโดยอัตโนมัติ
        การเข้าถึง Class Treasury ตรวจจากตำแหน่ง TREASURER ที่ยังมีผล ณ วันปัจจุบันเท่านั้น
      </p>
    </div>
  );
}



