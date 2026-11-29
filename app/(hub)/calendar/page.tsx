import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, MapPin, Megaphone, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ActionButton } from "@/components/ui/action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { buttonStyles } from "@/components/ui/button";
import { CalendarEventForm } from "@/components/calendar/calendar-event-form";
import { requireUser } from "@/lib/auth";
import { getCalendarData, type CalendarItem } from "@/lib/queries/calendar";
import { deleteCalendarEvent } from "@/lib/actions/calendar";
import { isStaff } from "@/lib/permissions";
import {
  CALENDAR_CATEGORY_META,
  DAY_SHORT,
  addDaysToKey,
  formatDateKey,
  formatDateTime,
  formatMonthKey,
  formatTime,
  todayDateKey,
} from "@/lib/utils";

export const metadata: Metadata = { title: "ปฏิทิน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const WEEK_HEADERS = [1, 2, 3, 4, 5, 6, 7];

const DOT_TONE: Record<string, string> = {
  school: "bg-brand",
  class: "bg-accent",
  exam: "bg-coral",
  meeting: "bg-ink",
  activity: "bg-brand-dark",
  other: "bg-line",
};

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function shiftAnchor(anchor: string, view: string, delta: number) {
  if (view === "month") {
    const [year, month] = anchor.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1 + delta, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
  }
  return addDaysToKey(anchor, view === "week" ? delta * 7 : delta * 30);
}

function calendarHref(options: { view?: string; date?: string; classId?: string | null }) {
  const params = new URLSearchParams();
  if (options.view) params.set("view", options.view);
  if (options.date) params.set("date", options.date);
  if (options.classId) params.set("class", options.classId);
  const query = params.toString();
  return query ? `/calendar?${query}` : "/calendar";
}

function itemTime(item: CalendarItem) {
  if (item.kind === "class" && item.startsAt) return item.startsAt.slice(11, 16);
  if (item.allDay) return "ตลอดวัน";
  return item.startsAt ? formatTime(item.startsAt) : "";
}


export default function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CalendarView searchParams={searchParams} />
    </Suspense>
  );
}

async function CalendarView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const data = await getCalendarData(user, {
    view: first(params.view),
    date: first(params.date),
    classId: first(params.class),
  });
  const today = todayDateKey();
  const label =
    data.view === "month"
      ? formatMonthKey(data.anchor)
      : data.view === "week"
        ? `${formatDateKey(data.start)} – ${formatDateKey(data.end)}`
        : `60 วันจาก ${formatDateKey(data.anchor)}`;
  const staff = isStaff(user);

  const renderItem = (item: CalendarItem, compact = false) => {
    const meta = CALENDAR_CATEGORY_META[item.category];
    const content = (
      <>
        <span aria-hidden className={`mt-1 size-1.5 shrink-0 border border-ink ${DOT_TONE[item.category] ?? "bg-line"}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11.5px] font-semibold text-ink">{item.title}</span>
          {!compact ? (
            <span className="mt-0.5 block truncate text-[10px] text-muted">
              {itemTime(item)}
              {item.className ? ` • ${item.className}` : ""}
              {item.location ? ` • ${item.location}` : ""}
            </span>
          ) : null}
        </span>
      </>
    );

    if (item.kind === "event") {
      return (
        <Link
          key={`${item.id}-${item.date}`}
          href={calendarHref({ view: "agenda", date: item.date, classId: data.selectedClassId })}
          className="flex gap-1.5 border-l-2 border-ink/20 py-0.5 pl-1.5 transition hover:bg-brand-soft/50"
          title={`${meta.label}: ${item.title}`}
        >
          {content}
        </Link>
      );
    }
    if (item.href) {
      return (
        <Link key={item.id} href={item.href} className="flex gap-1.5 border-l-2 border-ink/20 py-0.5 pl-1.5 transition hover:bg-brand-soft/50">
          {content}
        </Link>
      );
    }
    return <div key={item.id} className="flex gap-1.5 py-0.5">{content}</div>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ปฏิทิน"
        eyebrow="Unified calendar"
        description="รวมกิจกรรม กำหนดส่งงาน และตารางเรียนไว้ในที่เดียว โดยแสดงเฉพาะข้อมูลที่คุณมีสิทธิ์เข้าถึง"
        actions={
          staff ? (
            <CalendarEventForm
              classes={data.classes}
              isAdmin={user.role === "admin"}
              defaultDate={data.anchor}
            />
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="กิจกรรมในช่วงนี้" value={data.counts.events} icon={<CalendarDays className="size-5" />} hint={label} />
        <StatCard label="กำหนดส่งงาน" value={data.counts.deadlines} icon={<Clock3 className="size-5" />} tone="amber" hint="จาก assignments" />
        <StatCard label="ขอบเขต" value={data.selectedClassId ? "ห้องเรียน" : "ทั้งหมด"} icon={<Megaphone className="size-5" />} tone="sky" hint={user.role === "student" ? user.className ?? "ห้องของคุณ" : "ตามสิทธิ์การเข้าถึง"} />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { value: "month", label: "เดือน" },
              { value: "week", label: "สัปดาห์" },
              { value: "agenda", label: "รายการ" },
            ].map((tab) => (
              <Link
                key={tab.value}
                href={calendarHref({ view: tab.value, date: data.anchor, classId: data.selectedClassId })}
                className={buttonStyles({ variant: data.view === tab.value ? "primary" : "secondary", size: "sm" })}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 xl:ml-4">
            <Link href={calendarHref({ view: data.view, date: shiftAnchor(data.anchor, data.view, -1), classId: data.selectedClassId })} className={buttonStyles({ variant: "ghost", size: "sm" })}>
              ก่อนหน้า
            </Link>
            <Link href={calendarHref({ view: data.view, date: today, classId: data.selectedClassId })} className={buttonStyles({ variant: "secondary", size: "sm" })}>
              วันนี้
            </Link>
            <Link href={calendarHref({ view: data.view, date: shiftAnchor(data.anchor, data.view, 1), classId: data.selectedClassId })} className={buttonStyles({ variant: "ghost", size: "sm" })}>
              ถัดไป
            </Link>
          </div>

          <p className="text-sm font-bold text-ink xl:ml-4">{label}</p>

          {user.role !== "student" && data.classes.length > 0 ? (
            <form action="/calendar" method="get" className="flex items-center gap-2 xl:ml-auto">
              <input type="hidden" name="view" value={data.view} />
              <input type="hidden" name="date" value={data.anchor} />
              <select
                name="class"
                defaultValue={data.selectedClassId ?? ""}
                className="h-9 rounded-md border-2 border-ink/55 bg-white px-2.5 text-xs font-semibold text-ink"
                aria-label="กรองตามห้องเรียน"
              >
                <option value="">ทุกห้องเรียน</option>
                {data.classes.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </select>
              <button type="submit" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                กรอง
              </button>
            </form>
          ) : null}
        </div>

        <div className="p-4">
          {data.view === "month" ? (
            <div className="overflow-x-auto">
              <div className="min-w-[760px]">
                <div className="grid grid-cols-7 border-l border-t border-ink/20">
                  {WEEK_HEADERS.map((day) => (
                    <div key={day} className="border-b border-r border-ink/20 bg-surface-muted px-2 py-2 text-center text-[11px] font-bold text-ink">
                      {DAY_SHORT[day]}
                    </div>
                  ))}
                  {data.days.map((day) => {
                    const items = data.itemsByDate[day] ?? [];
                    const isToday = day === today;
                    return (
                      <div
                        key={day}
                        className={`min-h-[118px] border-b border-r border-ink/20 p-1.5 ${isToday ? "bg-brand-soft" : "bg-white"}`}
                      >
                        <div className="mb-1 flex items-center justify-between">
                          <Link
                            href={calendarHref({ view: "agenda", date: day, classId: data.selectedClassId })}
                            className={`inline-flex size-6 items-center justify-center rounded text-[11px] font-bold ${
                              isToday ? "border border-ink bg-brand text-ink" : "text-ink-soft hover:bg-surface-muted"
                            }`}
                          >
                            {Number(day.slice(-2))}
                          </Link>
                          {items.length > 0 ? <span className="text-[9px] font-semibold text-muted">{items.length}</span> : null}
                        </div>
                        <div className="space-y-0.5">
                          {items.slice(0, 3).map((item) => renderItem(item, true))}
                          {items.length > 3 ? (
                            <Link
                              href={calendarHref({ view: "agenda", date: day, classId: data.selectedClassId })}
                              className="block pl-3 text-[10px] font-semibold text-brand hover:underline"
                            >
                              +{items.length - 3} รายการ
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {data.view === "week" ? (
            <div className="overflow-x-auto">
              <div className="grid min-w-[980px] grid-cols-7 gap-2">
                {data.days.map((day) => {
                  const items = data.itemsByDate[day] ?? [];
                  const isToday = day === today;
                  const weekday = new Date(`${day}T12:00:00+07:00`).getUTCDay();
                  return (
                    <div key={day} className={`border ${isToday ? "border-ink bg-brand-soft" : "border-line bg-surface-muted"}`}>
                      <div className="border-b border-line px-2 py-2 text-center">
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">{DAY_SHORT[weekday === 0 ? 7 : weekday]}</p>
                        <p className="text-sm font-bold text-ink">{Number(day.slice(-2))}</p>
                      </div>
                      <div className="space-y-1 p-1.5">
                        {items.length === 0 ? (
                          <p className="py-5 text-center text-[10px] text-muted">ว่าง</p>
                        ) : (
                          items.map((item) => renderItem(item))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {data.view === "agenda" ? (
            <div className="space-y-5">
              {data.days.filter((day) => (data.itemsByDate[day] ?? []).length > 0).length === 0 ? (
                <EmptyState
                  icon={<CalendarDays className="size-6" />}
                  title="ไม่มีรายการในช่วงนี้"
                  description="ลองเลื่อนช่วงวันที่ หรือสร้างกิจกรรมใหม่"
                  action={staff ? <CalendarEventForm classes={data.classes} isAdmin={user.role === "admin"} defaultDate={data.anchor} /> : null}
                />
              ) : (
                data.days.map((day) => {
                  const items = data.itemsByDate[day] ?? [];
                  if (!items.length) return null;
                  return (
                    <section key={day} className="border border-line">
                      <div className="flex items-center justify-between border-b border-line bg-surface-muted px-4 py-2">
                        <div>
                          <p className="text-sm font-bold text-ink">{formatDateKey(day)}</p>
                          <p className="text-[10px] text-muted">{items.length} รายการ</p>
                        </div>
                        {staff ? <CalendarEventForm classes={data.classes} isAdmin={user.role === "admin"} defaultDate={day} /> : null}
                      </div>
                      <div className="divide-y divide-line/70">
                        {items.map((item) => {
                          const meta = CALENDAR_CATEGORY_META[item.category];
                          const canManage = item.event && (user.role === "admin" || item.event.created_by === user.id);
                          return (
                            <article key={`${item.kind}-${item.id}-${day}`} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge tone={meta.tone}>{meta.label}</Badge>
                                  <p className="text-sm font-semibold text-ink">{item.title}</p>
                                  <span className="text-[11px] text-muted">{itemTime(item)}</span>
                                </div>
                                {item.className ? <p className="mt-1 text-[11px] text-muted">ห้อง {item.className}</p> : null}
                                {item.location ? (
                                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted">
                                    <MapPin className="size-3" /> {item.location}
                                  </p>
                                ) : null}
                                {item.event?.description ? (
                                  <p className="mt-2 whitespace-pre-line text-[12px] leading-6 text-ink-soft">{item.event.description}</p>
                                ) : null}
                                {item.event ? (
                                  <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-muted">
                                    <Avatar name={item.event.creator?.full_name ?? "ระบบ"} src={item.event.creator?.avatar_url} size="xs" />
                                    {item.event.creator?.full_name ?? "ระบบ"} • {formatDateTime(item.event.starts_at)} – {formatDateTime(item.event.ends_at)}
                                  </p>
                                ) : null}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                {item.href ? (
                                  <Link href={item.href} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                                    เปิด
                                  </Link>
                                ) : null}
                                {canManage && item.event ? (
                                  <>
                                    <CalendarEventForm classes={data.classes} event={item.event} isAdmin={user.role === "admin"} />
                                    <ActionButton
                                      action={deleteCalendarEvent}
                                      payload={{ id: item.event.id }}
                                      confirmTitle="ลบกิจกรรม"
                                      confirmDescription="ต้องการลบกิจกรรมนี้ออกจากปฏิทินหรือไม่"
                                      confirmLabel="ลบกิจกรรม"
                                      variant="ghost"
                                      size="sm"
                                      className="text-muted hover:bg-coral-soft hover:text-rose-700"
                                    >
                                      <Trash2 className="size-3.5" /> ลบ
                                    </ActionButton>
                                  </>
                                ) : null}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
