import { createClient } from "@/lib/supabase/server";
import { getAllAssignments, type AssignmentListItem } from "@/lib/queries/assignments";
import { getRecentNotifications, syncDueSoonNotifications } from "@/lib/queries/notifications";
import { getCommandCenterData, type CommandCenterData } from "@/lib/queries/command-center";
import { isDueSoon, todayDayOfWeek } from "@/lib/utils";
import type { Notification, TimetableRow } from "@/types";
import type { SessionUser } from "@/lib/auth";

export type ScheduleItem = TimetableRow;

export type StudentDashboard = {
  role: "student";
  assignmentCount: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  dueSoon: number;
  completionRate: number;
  upcoming: AssignmentListItem[];
  todaySchedule: ScheduleItem[];
  subjects: { id: string; name: string; code: string; color: string; teacher: string }[];
  notifications: Notification[];
  className: string | null;
  command: CommandCenterData;
};

export type TeacherDashboard = {
  role: "teacher";
  assignmentCount: number;
  studentCount: number;
  classCount: number;
  subjectCount: number;
  completionRate: number;
  awaitingReview: AssignmentListItem[];
  todaySchedule: ScheduleItem[];
  classPerformance: { id: string; name: string; members: number; completionRate: number }[];
  notifications: Notification[];
  command: CommandCenterData;
};

export type AdminDashboard = {
  role: "admin";
  counts: {
    students: number;
    teachers: number;
    admins: number;
    classes: number;
    subjects: number;
    assignments: number;
  };
  completionRate: number;
  activeRate: number;
  recentActivity: {
    id: string;
    action: string;
    entity_type: string;
    summary: string;
    created_at: string;
    actor: { id: string; full_name: string; avatar_url: string | null; role: string } | null;
  }[];
  upcoming: AssignmentListItem[];
  classOverview: { id: string; name: string; members: number; completionRate: number; subjects: number }[];
  notifications: Notification[];
  inactiveMembers: number;
  command: CommandCenterData;
};

export type DashboardData = StudentDashboard | TeacherDashboard | AdminDashboard;

const SCHEDULE_SELECT = `id, class_id, subject_id, teacher_id, day_of_week, start_time, end_time, room, created_at, updated_at,
  subject:subjects (id, name, code, color),
  teacher:profiles!timetable_entries_teacher_id_fkey (id, full_name),
  class:classes (id, name)`;

async function getTodaySchedule(userId: string, role: "student" | "teacher", classId: string | null) {
  const supabase = await createClient();
  let query = supabase
    .from("timetable_entries")
    .select(SCHEDULE_SELECT)
    .eq("day_of_week", todayDayOfWeek())
    .order("start_time");

  if (role === "student" && classId) query = query.eq("class_id", classId);
  if (role === "teacher") query = query.eq("teacher_id", userId);

  const { data } = await query;
  return (data ?? []) as unknown as ScheduleItem[];
}

function completionRateOf(assignments: AssignmentListItem[]) {
  const total = assignments.reduce((sum, row) => sum + row.progress_summary.total, 0);
  const done = assignments.reduce((sum, row) => sum + row.progress_summary.completed, 0);
  return total ? Math.round((done / total) * 100) : 0;
}

export async function getDashboardData(user: SessionUser): Promise<DashboardData> {
  const command = await getCommandCenterData(user);
  if (user.role === "student") {
    await syncDueSoonNotifications();
    const supabase = await createClient();
    const [assignments, todaySchedule, subjectsRes, notifications] = await Promise.all([
      getAllAssignments(user),
      getTodaySchedule(user.id, "student", user.classId),
      supabase
        .from("subjects")
        .select("id, name, code, color, teacher:profiles!subjects_teacher_id_fkey (full_name)")
        .order("name"),
      getRecentNotifications(user.id, 4),
    ]);

    const pending = assignments.filter((row) => row.my_status === "pending");
    const inProgress = assignments.filter((row) => row.my_status === "in_progress");
    const completed = assignments.filter((row) => row.my_status === "completed");
    const overdue = assignments.filter(
      (row) => new Date(row.due_date).getTime() < Date.now() && row.my_status !== "completed",
    );
    const dueSoon = assignments.filter((row) => isDueSoon(row.due_date) && row.my_status !== "completed");

    return {
      role: "student",
      assignmentCount: assignments.length,
      pending: pending.length,
      inProgress: inProgress.length,
      completed: completed.length,
      overdue: overdue.length,
      dueSoon: dueSoon.length,
      completionRate: assignments.length ? Math.round((completed.length / assignments.length) * 100) : 0,
      upcoming: assignments
        .filter((row) => row.my_status !== "completed")
        .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
        .slice(0, 5),
      todaySchedule,
      subjects: (
        (subjectsRes.data ?? []) as unknown as {
          id: string;
          name: string;
          code: string;
          color: string;
          teacher: { full_name: string } | null;
        }[]
      ).map((subject) => ({
        id: subject.id,
        name: subject.name,
        code: subject.code,
        color: subject.color,
        teacher: subject.teacher?.full_name ?? "ยังไม่กำหนด",
      })),
      notifications,
      className: user.className,
      command,
    };
  }

  if (user.role === "teacher") {
    const supabase = await createClient();
    const [assignments, todaySchedule, notifications, homeroom, taught, subjectCount] = await Promise.all([
      getAllAssignments(user),
      getTodaySchedule(user.id, "teacher", null),
      getRecentNotifications(user.id, 4),
      supabase.from("classes").select("id, name").eq("homeroom_teacher_id", user.id),
      supabase.from("subjects").select("class_id").eq("teacher_id", user.id),
      supabase.from("subjects").select("id", { count: "exact", head: true }).eq("teacher_id", user.id),
    ]);

    const classIds = new Set<string>();
    (homeroom.data ?? []).forEach((room) => classIds.add(room.id));
    (taught.data ?? []).forEach((subject) => subject.class_id && classIds.add(subject.class_id));

    const [{ data: members }, { data: classes }, { data: allAssignments }] = await Promise.all([
      supabase.from("profiles").select("id, class_id, role").eq("role", "student"),
      supabase.from("classes").select("id, name").order("name"),
      supabase.from("assignments").select("id, class_id"),
    ]);

    const relevantAssignments = (allAssignments ?? []).filter((assignment) => classIds.has(assignment.class_id));
    const assignmentIds = relevantAssignments.map((assignment) => assignment.id);
    const { data: progressRows } = assignmentIds.length
      ? await supabase
          .from("assignment_progress")
          .select("assignment_id, user_id, status")
          .in("assignment_id", assignmentIds)
      : { data: [] as { assignment_id: string; user_id: string; status: string }[] };

    const classPerformance = (classes ?? [])
      .filter((room) => classIds.has(room.id))
      .map((room) => {
        const classAssignments = new Set(
          relevantAssignments
            .filter((assignment) => assignment.class_id === room.id)
            .map((assignment) => assignment.id),
        );
        const rows = (progressRows ?? []).filter((row) => classAssignments.has(row.assignment_id));
        const done = rows.filter((row) => row.status === "completed").length;
        return {
          id: room.id,
          name: room.name,
          members: (members ?? []).filter((member) => member.class_id === room.id).length,
          completionRate: rows.length ? Math.round((done / rows.length) * 100) : 0,
        };
      });

    const awaitingReview = assignments
      .filter((assignment) => assignment.progress_summary.pending + assignment.progress_summary.in_progress > 0)
      .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
      .slice(0, 5);

    return {
      role: "teacher",
      assignmentCount: assignments.length,
      studentCount: (members ?? []).filter((member) => member.class_id && classIds.has(member.class_id)).length,
      classCount: classIds.size,
      subjectCount: subjectCount.count ?? 0,
      completionRate: completionRateOf(assignments),
      awaitingReview,
      todaySchedule,
      classPerformance,
      notifications,
      command,
    };
  }

  const supabase = await createClient();
  const [profilesRes, classesRes, subjectsRes, assignmentsRes, progressRes, activityRes, notifications, upcoming] =
    await Promise.all([
      supabase.from("profiles").select("id, role, status, class_id"),
      supabase.from("classes").select("id, name").order("name"),
      supabase.from("subjects").select("id, class_id"),
      supabase.from("assignments").select("id, class_id"),
      supabase.from("assignment_progress").select("assignment_id, user_id, status"),
      supabase
        .from("activity_logs")
        .select(
          `id, action, entity_type, summary, created_at,
           actor:profiles!activity_logs_actor_id_fkey (id, full_name, avatar_url, role)`,
        )
        .order("created_at", { ascending: false })
        .limit(8),
      getRecentNotifications(user.id, 4),
      getAllAssignments(user),
    ]);

  const profiles = profilesRes.data ?? [];
  const classes = classesRes.data ?? [];
  const progress = progressRes.data ?? [];
  const assignments = assignmentsRes.data ?? [];

  const classOverview = classes.map((room) => {
    const classAssignments = new Set(
      assignments.filter((assignment) => assignment.class_id === room.id).map((assignment) => assignment.id),
    );
    const rows = progress.filter((row) => classAssignments.has(row.assignment_id));
    const done = rows.filter((row) => row.status === "completed").length;
    return {
      id: room.id,
      name: room.name,
      members: profiles.filter((profile) => profile.class_id === room.id).length,
      completionRate: rows.length ? Math.round((done / rows.length) * 100) : 0,
      subjects: (subjectsRes.data ?? []).filter((subject) => subject.class_id === room.id).length,
    };
  });

  const done = progress.filter((row) => row.status === "completed").length;

  return {
    role: "admin",
    counts: {
      students: profiles.filter((profile) => profile.role === "student").length,
      teachers: profiles.filter((profile) => profile.role === "teacher").length,
      admins: profiles.filter((profile) => profile.role === "admin").length,
      classes: classes.length,
      subjects: (subjectsRes.data ?? []).length,
      assignments: assignments.length,
    },
    completionRate: progress.length ? Math.round((done / progress.length) * 100) : 0,
    activeRate: profiles.length
      ? Math.round((profiles.filter((profile) => profile.status === "active").length / profiles.length) * 100)
      : 0,
    recentActivity: (activityRes.data ?? []) as unknown as AdminDashboard["recentActivity"],
    upcoming: upcoming
      .filter((assignment) => new Date(assignment.due_date).getTime() > Date.now())
      .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
      .slice(0, 5),
    classOverview,
    notifications,
    inactiveMembers: profiles.filter((profile) => profile.status === "inactive").length,
    command,
  };
}



