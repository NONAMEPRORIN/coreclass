import { BarChart3, Clock3, Lock, ShieldCheck, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ActionButton } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/avatar";
import { closePoll, votePoll } from "@/lib/actions/polls";
import { formatDateTime, formatRelative, percent } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";
import type { PollListRow } from "@/lib/queries/polls";

export function PollCard({ row, user }: { row: PollListRow; user: SessionUser }) {
  const { poll, result } = row;
  const isClosed = Boolean(result.poll?.is_closed || poll.closed_at);
  const hasVoted = Boolean(result.has_voted);
  const options = result.options ?? [];
  const totalVotes = result.total_votes ?? 0;
  const showResults = hasVoted || isClosed || user.role !== "student";
  const canClose = !isClosed && (user.role === "admin" || poll.created_by === user.id);

  return (
    <article className="rounded-lg border-[3px] border-ink bg-surface">
      <div className="flex flex-col gap-3 border-b border-line p-5 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isClosed ? "neutral" : "brand"}>{isClosed ? "ปิดแล้ว" : "เปิดรับโหวต"}</Badge>
            {poll.is_anonymous ? (
              <Badge tone="info">
                <ShieldCheck className="size-3" /> ไม่ระบุตัวตน
              </Badge>
            ) : null}
            <span className="text-[11px] text-muted">{poll.class?.name ?? "—"}</span>
          </div>
          <h2 className="mt-2 text-[17px] font-bold tracking-[-0.02em] text-ink">{poll.title}</h2>
          {poll.description ? <p className="mt-1 text-[12.5px] leading-6 text-ink-soft">{poll.description}</p> : null}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3" /> {isClosed ? "ปิดเมื่อ" : "ปิดรับ"} {formatDateTime(poll.closed_at ?? poll.closes_at)}
            </span>
            <span>{formatRelative(poll.closes_at)}</span>
            <span className="inline-flex items-center gap-1">
              <UserRound className="size-3" /> {totalVotes} คะแนน
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canClose ? (
            <ActionButton
              action={closePoll}
              payload={{ poll_id: poll.id }}
              confirmTitle="ปิดโพล"
              confirmDescription="เมื่อปิดแล้วจะไม่สามารถโหวตเพิ่มได้ แต่ยังดูผลลัพธ์ได้"
              confirmLabel="ปิดโพล"
              variant="secondary"
              size="sm"
              icon={<Lock className="size-3.5" />}
            >
              ปิดโพล
            </ActionButton>
          ) : null}
          {hasVoted ? <Badge tone="success">โหวตแล้ว</Badge> : !isClosed ? <Badge tone="warning">ยังไม่ได้โหวต</Badge> : null}
        </div>
      </div>

      <div className="p-5">
        {!result.ok ? (
          <p className="border border-coral/40 bg-coral-soft px-3 py-2 text-xs text-rose-700">{result.message ?? "ไม่สามารถโหลดผลโพลได้"}</p>
        ) : showResults ? (
          <div className="space-y-3">
            {options.map((option) => {
              const share = percent(option.votes, totalVotes);
              return (
                <div key={option.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">{option.label}</span>
                    <span className="text-muted">
                      {option.votes} คะแนน · {share}%
                    </span>
                  </div>
                  <Progress value={share} tone={share >= 50 ? "emerald" : "sky"} />
                </div>
              );
            })}
            {options.length === 0 ? <p className="text-sm text-muted">ยังไม่มีตัวเลือกในโพลนี้</p> : null}
            <p className="pt-1 text-[10.5px] text-muted">
              {poll.is_anonymous
                ? "ผลลัพธ์แสดงเฉพาะจำนวนคะแนน ไม่เปิดเผยผู้โหวต"
                : "ผลลัพธ์แสดงจำนวนคะแนน — ระบบไม่แสดงรายชื่อผู้โหวตผ่าน API"}
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {options.map((option) => (
              <ActionButton
                key={option.id}
                action={votePoll}
                payload={{ poll_id: poll.id, option_id: option.id }}
                variant="secondary"
                size="sm"
                successMessage="บันทึกคะแนนโหวตแล้ว"
              >
                {option.label}
              </ActionButton>
            ))}
            <p className="w-full text-[10.5px] text-muted">เลือกได้หนึ่งคำตอบ และไม่สามารถเปลี่ยนภายหลังได้</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-line px-5 py-3 text-[10.5px] text-muted">
        <Avatar name={poll.creator?.full_name ?? "ระบบ"} src={poll.creator?.avatar_url} size="xs" />
        สร้างโดย {poll.creator?.full_name ?? "ระบบ"}
        <span className="ml-auto inline-flex items-center gap-1">
          <BarChart3 className="size-3" /> {totalVotes} ผู้ตอบ
        </span>
      </div>
    </article>
  );
}
