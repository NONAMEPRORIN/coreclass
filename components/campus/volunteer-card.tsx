import { CalendarDays, ExternalLink, HeartHandshake, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ActionButton } from "@/components/ui/action-button";
import { MediaImage } from "@/components/campus/media-image";
import { cancelVolunteerRegistration, registerForVolunteerEvent } from "@/lib/actions/volunteer";
import { formatDateTime } from "@/lib/utils";
import type { VolunteerEvent } from "@/types";

export function VolunteerCard({
  event,
  myStatus,
  canRegister = true,
}: {
  event: VolunteerEvent;
  myStatus?: string;
  canRegister?: boolean;
}) {
  const registered = myStatus === "registered";
  const isExternal = event.event_type === "external";

  return (
    <article className="grid gap-4 overflow-hidden rounded-md border-2 border-ink/20 bg-white sm:grid-cols-[150px_minmax(0,1fr)]">
      <div className="flex h-32 items-center justify-center overflow-hidden bg-surface-muted">
        <MediaImage path={event.cover_path} alt={event.title} fallback={<HeartHandshake className="size-8 text-muted" />} />
      </div>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={event.status === "published" ? "success" : "neutral"}>{event.status}</Badge>
          <Badge tone={isExternal ? "info" : "brand"}>{isExternal ? "กิจกรรมภายนอก" : "กิจกรรมในโรงเรียน"}</Badge>
          {registered ? <Badge tone="brand">ลงทะเบียนแล้ว</Badge> : null}
        </div>
        <h3 className="text-[15px] font-bold text-ink">{event.title}</h3>
        <p className="line-clamp-3 text-[13px] leading-6 text-ink-soft">{event.description}</p>
        <div className="flex flex-wrap gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" />
            {event.starts_at ? formatDateTime(event.starts_at) : "ติดตามวันเวลาจากต้นทาง"}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" /> {event.location?.name ?? event.location_text ?? "ไม่ระบุสถานที่"}
          </span>
          {event.capacity ? (
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" /> รับ {event.capacity} คน
            </span>
          ) : null}
        </div>
        {event.organizer ? <p className="text-[11px] text-muted">ผู้จัด: {event.organizer}</p> : null}

        <div className="flex flex-wrap gap-2">
          {isExternal && event.source_url ? (
            <a
              href={event.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-md border-2 border-ink bg-white px-3 text-xs font-semibold text-ink hover:bg-surface-muted"
            >
              <ExternalLink className="size-3.5" /> ดูรายละเอียดต้นทาง
            </a>
          ) : !canRegister ? null : registered ? (
            <ActionButton
              action={cancelVolunteerRegistration}
              payload={{ event_id: event.id }}
              variant="ghost"
              confirmTitle="ยกเลิกการลงทะเบียน?"
            >
              ยกเลิกการลงทะเบียน
            </ActionButton>
          ) : event.status === "published" ? (
            <ActionButton action={registerForVolunteerEvent} payload={{ event_id: event.id }} variant="primary">
              ลงทะเบียนอาสา
            </ActionButton>
          ) : null}
        </div>
      </div>
    </article>
  );
}