import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type { CalendarEvent, CalendarEventCategory } from "@/types";
import {
  addDaysToKey,
  dateKey,
  isValidDateKey,
  monthGridRange,
  startOfWeekKey,
  todayDateKey,
} from "@/lib/utils";

export type CalendarView = "month" | "week" | "agenda";

export type CalendarItem = {
  kind: "event" | "deadline" | "class";
  id: string;
  date: string;
  title: string;
  startsAt: string | null;
  endsAt: string | null;
  allDay: boolean;
  category: CalendarEventCategory;
  href: string | null;
  className: string | null;
  location: string | null;
  event?: CalendarEvent;
};

export type CalendarData = {
  view: CalendarView;
  anchor: string;
  start: string;
  end: string;
  days: string[];
  classes: { id: string; name: string; grade_level: string }[];
  selectedClassId: string | null;
  itemsByDate: Record<string, CalendarItem[]>;
  events: CalendarEvent[];
  counts: { events: number; deadlines: number; classes: number };
};

function enumerateDays(start: string, end: string) {
  const days: string[] = [];
  let cursor = start;
  while (cursor <= end && days.length < 370) {
    days.push(cursor);
    cursor = addDaysToKey(cursor, 1);
  }
  return days;
}

export async function getCalendarData(
  user: SessionUser,
  options: { view?: string; date?: string; classId?: string } = {},
): Promise<CalendarData> {
  const view: CalendarView = options.view === "week" || options.view === "agenda" ? options.view : "month";
  const anchor = isValidDateKey(options.date) ? options.date : todayDateKey();

  let start = anchor;
  let end = anchor;
  let days: string[] = [];

  if (view === "month") {
    const range = monthGridRange(anchor);
    start = range.start;
    end = range.end;
    days = enumerateDays(start, end);
  } else if (view === "week") {
    start = startOfWeekKey(anchor);
    end = addDaysToKey(start, 6);
    days = enumerateDays(start, end);
  } else {
    start = anchor;
    end = addDaysToKey(anchor, 59);
  }

  const supabase = await createClient();
  const { data: classRows } = await supabase.from("classes").select("id, name, grade_level").order("name");
  const classes = (classRows ?? []) as { id: string; name: string; grade_level: string }[];

  let selectedClassId = options.classId ?? null;
  if (user.role === "student") selectedClassId = user.classId;

  if (selectedClassId && !classes.some((room) => room.id === selectedClassId)) selectedClassId = null;

  const startIso = new Date(`${start}T00:00:00+07:00`).toISOString();
  const endIso = new Date(`${addDaysToKey(end, 1)}T00:00:00+07:00`).toISOString();

  let eventsQuery = supabase
    .from("calendar_events")
    .select(
      `id, title, description, category, starts_at, ends_at, all_day, location, class_id, created_by, created_at, updated_at,
       creator:profiles!calendar_events_created_by_fkey (id, full_name, avatar_url),
       class:classes (id, name)`,
    )
    .lt("starts_at", endIso)
    .gt("ends_at", startIso)
    .order("starts_at");

  let assignmentsQuery = supabase
    .from("assignments")
    .select(
      `id, title, due_date, class_id,
       subject:subjects (name, code, color),
       class:classes (id, name)`,
    )
    .gte("due_date", startIso)
    .lt("due_date", endIso)
    .order("due_date");

  let timetableQuery = supabase
    .from("timetable_entries")
    .select(
      `id, class_id, day_of_week, start_time, end_time, room,
       subject:subjects (name, code, color),
       class:classes (id, name)`,
    )
    .order("start_time");

  if (selectedClassId) {
    eventsQuery = eventsQuery.or(`class_id.is.null,class_id.eq.${selectedClassId}`);
    assignmentsQuery = assignmentsQuery.eq("class_id", selectedClassId);
    timetableQuery = timetableQuery.eq("class_id", selectedClassId);
  }

  const [{ data: eventRows, error: eventError }, { data: assignmentRows }, { data: timetableRows }] =
    await Promise.all([eventsQuery, assignmentsQuery, view === "agenda" ? Promise.resolve({ data: [] }) : timetableQuery]);

  if (eventError) throw new Error(eventError.message);

  const events = (eventRows ?? []) as unknown as CalendarEvent[];
  const itemsByDate: Record<string, CalendarItem[]> = {};
  const push = (item: CalendarItem) => {
    const bucket = itemsByDate[item.date] ?? [];
    bucket.push(item);
    itemsByDate[item.date] = bucket;
  };

  for (const event of events) {
    const eventStart = dateKey(event.starts_at);
    const eventEnd = dateKey(event.ends_at);
    let cursor = eventStart < start ? start : eventStart;
    const last = eventEnd > end ? end : eventEnd;
    while (cursor <= last) {
      push({
        kind: "event",
        id: event.id,
        date: cursor,
        title: event.title,
        startsAt: event.starts_at,
        endsAt: event.ends_at,
        allDay: event.all_day,
        category: event.category,
        href: `/calendar?view=agenda&date=${cursor}`,
        className: event.class?.name ?? null,
        location: event.location,
        event,
      });
      cursor = addDaysToKey(cursor, 1);
    }
  }

  const assignments = (assignmentRows ?? []) as unknown as {
    id: string;
    title: string;
    due_date: string;
    class_id: string;
    subject: { name: string; code: string } | null;
    class: { id: string; name: string } | null;
  }[];

  for (const assignment of assignments) {
    push({
      kind: "deadline",
      id: assignment.id,
      date: dateKey(assignment.due_date),
      title: assignment.title,
      startsAt: assignment.due_date,
      endsAt: null,
      allDay: false,
      category: "exam",
      href: `/assignments/${assignment.id}`,
      className: assignment.class?.name ?? null,
      location: null,
    });
  }

  if (view !== "agenda") {
    const timetable = (timetableRows ?? []) as unknown as {
      id: string;
      class_id: string;
      day_of_week: number;
      start_time: string;
      end_time: string;
      room: string | null;
      subject: { name: string; code: string } | null;
      class: { id: string; name: string } | null;
    }[];

    for (const day of days) {
      const weekday = new Date(`${day}T12:00:00+07:00`).getUTCDay();
      const normalized = weekday === 0 ? 7 : weekday;
      for (const row of timetable.filter((entry) => entry.day_of_week === normalized)) {
        push({
          kind: "class",
          id: `${row.id}:${day}`,
          date: day,
          title: row.subject?.name ?? "คาบเรียน",
          startsAt: `${day}T${row.start_time}`,
          endsAt: `${day}T${row.end_time}`,
          allDay: false,
          category: "class",
          href: "/timetable",
          className: row.class?.name ?? null,
          location: row.room,
        });
      }
    }
  }

  for (const items of Object.values(itemsByDate)) {
    items.sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return (a.startsAt ?? "").localeCompare(b.startsAt ?? "");
    });
  }

  return {
    view,
    anchor,
    start,
    end,
    days,
    classes,
    selectedClassId,
    itemsByDate,
    events,
    counts: {
      events: events.length,
      deadlines: assignments.length,
      classes: new Set(events.map((event) => event.class_id).filter(Boolean)).size,
    },
  };
}

