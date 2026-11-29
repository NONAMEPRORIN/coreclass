import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type { CalendarEventCategory } from "@/types";
import { addDaysToKey, todayDateKey } from "@/lib/utils";

export type CommandCenterData = {
  pendingRegistrations: number;
  pendingExpenseApprovals: number;
  openPolls: { id: string; title: string; closes_at: string; class_name: string | null }[];
  upcomingEvents: {
    id: string;
    title: string;
    starts_at: string;
    category: CalendarEventCategory;
    class_name: string | null;
  }[];
  attendance: {
    rate: number | null;
    recorded: number;
    total: number;
    pendingClasses: number;
    absent: number;
  };
  resourceCount: number;
};

/** Extra read model for the dashboard command center. Every query is RLS-scoped. */
export async function getCommandCenterData(user: SessionUser): Promise<CommandCenterData> {
  const supabase = await createClient();
  const today = todayDateKey();
  const last30 = addDaysToKey(today, -29);
  const now = new Date().toISOString();

  const [{ data: classRows }, { data: homeroomRows }, { data: taughtRows }, pendingPollResult, eventResult, resourceResult] =
    await Promise.all([
      supabase.from("classes").select("id"),
      supabase.from("classes").select("id").eq("homeroom_teacher_id", user.id),
      supabase.from("subjects").select("class_id").eq("teacher_id", user.id),
      supabase
        .from("classroom_polls")
        .select("id, title, closes_at, class:classes(name)")
        .is("closed_at", null)
        .gt("closes_at", now)
        .order("closes_at")
        .limit(3),
      supabase
        .from("calendar_events")
        .select("id, title, starts_at, category, class:classes(name)")
        .gte("starts_at", now)
        .order("starts_at")
        .limit(4),
      supabase.from("resources").select("id", { count: "exact", head: true }),
    ]);

  const classIds = (classRows ?? []).map((room) => room.id);
  const homeroomIds = (homeroomRows ?? []).map((room) => room.id);
  if (user.role === "teacher") {
    for (const subject of taughtRows ?? []) {
      if (subject.class_id && !classIds.includes(subject.class_id)) classIds.push(subject.class_id);
    }
  }

  const registrationQuery =
    user.role === "admin"
      ? supabase.from("registration_requests").select("id", { count: "exact", head: true }).eq("status", "pending")
      : supabase
          .from("registration_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
          .in("requested_class_id", homeroomIds.length ? homeroomIds : ["00000000-0000-0000-0000-000000000000"]);

  const expenseQuery = supabase
    .from("treasury_expense_requests")
    .select("id", { count: "exact", head: true })
    .in("status", ["pending_approval", "pending_student_vote"]);

  const [registrationResult, expenseResult, attendanceResult, studentAttendanceResult] = await Promise.all([
    registrationQuery,
    expenseQuery,
    user.role === "student"
      ? Promise.resolve({ data: [] as { class_id: string; status: string }[] })
      : classIds.length
        ? supabase.from("attendance_records").select("class_id, status").eq("attendance_date", today).in("class_id", classIds)
        : Promise.resolve({ data: [] as { class_id: string; status: string }[] }),
    user.role === "student"
      ? supabase.from("attendance_records").select("status").eq("student_id", user.id).gte("attendance_date", last30)
      : Promise.resolve({ data: [] as { status: string }[] }),
  ]);

  const attendanceRows = (attendanceResult.data ?? []) as { class_id: string; status: string }[];
  const recordedClasses = new Set(attendanceRows.map((row) => row.class_id));
  const attendance =
    user.role === "student"
      ? (() => {
          const rows = (studentAttendanceResult.data ?? []) as { status: string }[];
          const attended = rows.filter((row) => row.status === "present" || row.status === "late" || row.status === "excused").length;
          return {
            rate: rows.length ? Math.round((attended / rows.length) * 100) : null,
            recorded: rows.length,
            total: rows.length,
            pendingClasses: 0,
            absent: rows.filter((row) => row.status === "absent").length,
          };
        })()
      : {
          rate: null,
          recorded: attendanceRows.length,
          total: attendanceRows.length,
          pendingClasses: Math.max(0, classIds.length - recordedClasses.size),
          absent: attendanceRows.filter((row) => row.status === "absent").length,
        };

  return {
    pendingRegistrations: registrationResult.count ?? 0,
    pendingExpenseApprovals: expenseResult.count ?? 0,
    openPolls: ((pendingPollResult.data ?? []) as unknown as { id: string; title: string; closes_at: string; class: { name: string } | null }[]).map(
      (poll) => ({ id: poll.id, title: poll.title, closes_at: poll.closes_at, class_name: poll.class?.name ?? null }),
    ),
    upcomingEvents: ((eventResult.data ?? []) as unknown as {
      id: string;
      title: string;
      starts_at: string;
      category: CalendarEventCategory;
      class: { name: string } | null;
    }[]).map((event) => ({
      id: event.id,
      title: event.title,
      starts_at: event.starts_at,
      category: event.category,
      class_name: event.class?.name ?? null,
    })),
    attendance,
    resourceCount: resourceResult.count ?? 0,
  };
}
