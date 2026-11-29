import { CalendarClock, MapPin, TriangleAlert } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  ANNOUNCEMENT_CATEGORY_META,
  ANNOUNCEMENT_PRIORITY_META,
  formatDateTime,
  ROLE_META,
} from "@/lib/utils";
import type { Announcement } from "@/types";

export function AnnouncementDetailContent({ announcement }: { announcement: Announcement }) {
  const authorRole = announcement.author?.role ? ROLE_META[announcement.author.role].label : "สถานศึกษา";

  return (
    <article>
      {announcement.cover_url ? (
        <div className="-mx-5 -mt-5 mb-5 overflow-hidden border-b-2 border-ink sm:-mx-6 sm:-mt-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={announcement.cover_url}
            alt={announcement.title}
            className="aspect-[16/8] w-full object-cover"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
        <span>{ANNOUNCEMENT_CATEGORY_META[announcement.category].label}</span>
        {announcement.class ? (
          <span className="inline-flex items-center gap-1 normal-case tracking-normal">
            <MapPin className="size-3" /> {announcement.class.name}
          </span>
        ) : (
          <span className="normal-case tracking-normal">ทั้งสถานศึกษา</span>
        )}
        {announcement.priority !== "normal" ? (
          <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-ink">
            <span
              className={`size-1.5 border border-ink ${
                announcement.priority === "urgent" ? "bg-coral" : "bg-brand"
              }`}
            />
            {ANNOUNCEMENT_PRIORITY_META[announcement.priority].label}
          </span>
        ) : null}
      </div>

      <h3 className="mt-2 text-[24px] font-bold leading-[1.18] tracking-[-0.04em] text-ink sm:text-[28px]">
        {announcement.title}
      </h3>

      <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-line py-3">
        <Avatar name={announcement.author?.full_name ?? "สถานศึกษา"} src={announcement.author?.avatar_url} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-semibold text-ink">
            {announcement.author?.full_name ?? "สถานศึกษา"}
          </p>
          <p className="text-[11px] text-muted">{authorRole}</p>
        </div>
        <div className="ml-auto text-right">
          <p className="text-[11px] text-muted">เผยแพร่</p>
          <p className="text-[11.5px] font-semibold text-ink tabular-nums">
            {formatDateTime(announcement.publish_at)}
          </p>
        </div>
      </div>

      {announcement.summary ? (
        <p className="mt-4 border-l-2 border-ink pl-3 text-[13.5px] font-medium leading-7 text-ink-soft">
          {announcement.summary}
        </p>
      ) : null}

      <div className="mt-5 whitespace-pre-line text-[14px] leading-7 text-ink-soft">{announcement.body}</div>

      {announcement.expires_at ? (
        <p className="mt-5 flex items-center gap-2 border border-line bg-surface-muted px-3 py-2 text-[11px] text-muted">
          <CalendarClock className="size-3.5" />
          ประกาศนี้แสดงถึง {formatDateTime(announcement.expires_at)}
        </p>
      ) : null}

      {announcement.priority === "urgent" ? (
        <p className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-rose-700">
          <TriangleAlert className="size-3.5" /> โปรดอ่านและดำเนินการตามกำหนดเวลา
        </p>
      ) : null}
    </article>
  );
}
