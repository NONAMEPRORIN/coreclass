import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { MemberActions } from "@/components/members/member-actions";
import { cn, ROLE_META } from "@/lib/utils";
import type { MemberRow } from "@/types";

export function MemberTable({
  rows,
  classes,
  canManage,
}: {
  rows: MemberRow[];
  classes: { id: string; name: string }[];
  canManage: boolean;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b-2 border-ink/20 bg-surface-muted text-[10px] uppercase tracking-[0.08em] text-muted">
              <th className="px-5 py-3 font-semibold">สมาชิก</th>
              <th className="px-4 py-3 font-semibold">บทบาท</th>
              <th className="px-4 py-3 font-semibold">ห้องเรียน</th>
              <th className="px-4 py-3 font-semibold">สถานะ</th>
              {canManage ? <th className="px-5 py-3 text-right font-semibold">จัดการ</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {rows.map((member) => (
              <tr key={member.id} className="transition hover:bg-surface-muted">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={member.full_name} src={member.avatar_url} size="sm" />
                    <div className="min-w-0">
                      <Link href={`/members/${member.id}`} className="block truncate text-sm font-semibold text-ink hover:underline">
                        {member.full_name}
                      </Link>
                      <p className="truncate text-[11px] text-muted">{member.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs font-semibold text-ink-soft">{ROLE_META[member.role].label}</td>
                <td className="px-4 py-3.5 text-sm text-ink-soft">{member.class?.name ?? "—"}</td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <span
                      aria-hidden
                      className={cn(
                        "size-1.5 border border-ink",
                        member.status === "active" ? "bg-ink" : "bg-white",
                      )}
                    />
                    {member.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}
                  </span>
                </td>
                {canManage ? (
                  <td className="px-5 py-3.5">
                    <MemberActions
                      member={{
                        id: member.id,
                        full_name: member.full_name,
                        role: member.role,
                        status: member.status,
                        class_id: member.class_id,
                      }}
                      classes={classes}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-line/70 md:hidden">
        {rows.map((member) => (
          <div key={member.id} className="flex items-start gap-3 p-4">
            <Avatar name={member.full_name} src={member.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <Link href={`/members/${member.id}`} className="block truncate text-sm font-semibold text-ink">
                {member.full_name}
              </Link>
              <p className="truncate text-[11px] text-muted">{member.email}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-ink-soft">{ROLE_META[member.role].label}</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                  <span
                    aria-hidden
                    className={cn(
                      "size-1.5 border border-ink",
                      member.status === "active" ? "bg-ink" : "bg-white",
                    )}
                  />
                  {member.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}
                </span>
                <span className="text-[11px] text-muted">{member.class?.name ?? "—"}</span>
              </div>
            </div>
            {canManage ? (
              <MemberActions
                member={{
                  id: member.id,
                  full_name: member.full_name,
                  role: member.role,
                  status: member.status,
                  class_id: member.class_id,
                }}
                classes={classes}
              />
            ) : null}
          </div>
        ))}
      </div>
    </>
  );
}
