import { createClient } from "@/lib/supabase/server";
import type { AssignmentRow, AssignmentStatus } from "@/types";
import type { SessionUser } from "@/lib/auth";

export const ASSIGNMENT_PAGE_SIZE = 8;

type ProgressSummary = { completed: number; in_progress: number; pending: number; total: number };

type RawAssignment = {
  id: string;
  title: string;
  description: string | null;
  subject_id: string;
  class_id: string;
  created_by: string | null;
  due_date: string;
  created_at: string;
  updated_at: string;
  subject: { id: string; name: string; code: string; color: string } | null;
  class: { id: string; name: string; grade_level: string } | null;
  creator: { id: string; full_name: string; avatar_url: string | null } | null;
  progress: { status: AssignmentStatus; user_id: string }[];
};

const SELECT = `
  id, title, description, subject_id, class_id, created_by, due_date, created_at, updated_at,
  subject:subjects (id, name, code, color),
  class:classes (id, name, grade_level),
  creator:profiles!assignments_created_by_fkey (id, full_name, avatar_url)
`;

const LIST_SELECT = `${SELECT}, progress:assignment_progress (status, user_id)`;

const DETAIL_SELECT = `${SELECT},
  progress:assignment_progress (status, user_id, updated_at,
    profile:profiles!assignment_progress_user_id_fkey (id, full_name, avatar_url, email))`;

function summarise(progress: { status: AssignmentStatus }[]): ProgressSummary {
  return {
    completed: progress.filter((item) => item.status === "completed").length,
    in_progress: progress.filter((item) => item.status === "in_progress").length,
    pending: progress.filter((item) => item.status === "pending").length,
    total: progress.length,
  };
}

export type AssignmentListItem = AssignmentRow & { progress_summary: ProgressSummary };

function normalise(row: RawAssignment, userId: string): AssignmentListItem {
  const progress = row.progress ?? [];
  return {
    ...row,
    my_status: progress.find((item) => item.user_id === userId)?.status ?? "pending",
    progress,
    progress_summary: summarise(progress),
  } as AssignmentListItem;
}

function statusFor(user: SessionUser, row: AssignmentListItem): AssignmentStatus {
  if (user.role === "student") return row.my_status;
  const summary = row.progress_summary;
  if (summary.total === 0) return "pending";
  if (summary.completed >= summary.total) return "completed";
  if (summary.completed > 0 || summary.in_progress > 0) return "in_progress";
  return "pending";
}

export type AssignmentListResult = {
  rows: AssignmentListItem[];
  total: number;
  page: number;
  pageCount: number;
  counts: Record<AssignmentStatus, number> & { all: number };
  subjects: { id: string; name: string; code: string }[];
  completionRate: number;
};

export async function listAssignments(
  user: SessionUser,
  options: { q?: string; status?: string; subjectId?: string; deadline?: string; page?: number } = {},
): Promise<AssignmentListResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select(LIST_SELECT)
    .order("due_date", { ascending: true })
    .limit(500);

  if (error) throw new Error(error.message);

  let rows = ((data ?? []) as unknown as RawAssignment[]).map((row) => normalise(row, user.id));

  const subjects = Array.from(
    new Map(
      rows
        .filter((row) => row.subject)
        .map((row) => [
          row.subject!.id,
          { id: row.subject!.id, name: row.subject!.name, code: row.subject!.code },
        ]),
    ).values(),
  ).sort((a, b) => a.name.localeCompare(b.name, "th"));

  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) =>
      `${row.title} ${row.description ?? ""} ${row.subject?.name ?? ""} ${row.subject?.code ?? ""} ${
        row.class?.name ?? ""
      }`
        .toLowerCase()
        .includes(search),
    );
  }
  if (options.subjectId) rows = rows.filter((row) => row.subject_id === options.subjectId);

  const dueTime = (row: AssignmentListItem) => new Date(row.due_date).getTime();
  if (options.deadline === "overdue") {
    rows = rows.filter((row) => dueTime(row) < Date.now() && statusFor(user, row) !== "completed");
  } else if (options.deadline === "soon") {
    rows = rows.filter(
      (row) => dueTime(row) > Date.now() && dueTime(row) - Date.now() <= 3 * 86400000 && statusFor(user, row) !== "completed",
    );
  } else if (options.deadline === "upcoming") {
    rows = rows.filter((row) => dueTime(row) >= Date.now());
  }

  const counts = {
    all: rows.length,
    pending: rows.filter((row) => statusFor(user, row) === "pending").length,
    in_progress: rows.filter((row) => statusFor(user, row) === "in_progress").length,
    completed: rows.filter((row) => statusFor(user, row) === "completed").length,
  };

  const completedUnits = rows.reduce((total, row) => total + row.progress_summary.completed, 0);
  const totalUnits = rows.reduce((total, row) => total + row.progress_summary.total, 0);
  const completionRate = totalUnits ? Math.round((completedUnits / totalUnits) * 100) : 0;

  if (options.status && ["pending", "in_progress", "completed"].includes(options.status)) {
    rows = rows.filter((row) => statusFor(user, row) === options.status);
  }

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / ASSIGNMENT_PAGE_SIZE));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const start = (page - 1) * ASSIGNMENT_PAGE_SIZE;

  return {
    rows: rows.slice(start, start + ASSIGNMENT_PAGE_SIZE),
    total,
    page,
    pageCount,
    counts,
    subjects,
    completionRate,
  };
}

export async function getAllAssignments(user: SessionUser): Promise<AssignmentListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select(LIST_SELECT)
    .order("due_date", { ascending: true })
    .limit(500);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as RawAssignment[]).map((row) => normalise(row, user.id));
}

export type AssignmentDetail = AssignmentListItem & {
  studentProgress: {
    user_id: string;
    status: AssignmentStatus;
    updated_at: string;
    profile: { id: string; full_name: string; avatar_url: string | null; email: string } | null;
  }[];
};

export async function getAssignment(id: string, user: SessionUser): Promise<AssignmentDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select(DETAIL_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const raw = data as unknown as Omit<RawAssignment, "progress"> & {
    progress: {
      status: AssignmentStatus;
      user_id: string;
      updated_at: string;
      profile: { id: string; full_name: string; avatar_url: string | null; email: string } | null;
    }[];
  };

  const base = normalise(raw as unknown as RawAssignment, user.id);

  return {
    ...base,
    studentProgress: (raw.progress ?? [])
      .filter((item) => item.profile)
      .sort((a, b) => (a.profile?.full_name ?? "").localeCompare(b.profile?.full_name ?? "", "th")),
  };
}

export async function getAssignmentOptions(user: SessionUser) {
  const supabase = await createClient();
  const [{ data: subjects }, { data: classes }] = await Promise.all([
    supabase.from("subjects").select("id, name, code, class_id, teacher_id").order("name"),
    supabase.from("classes").select("id, name, grade_level").order("name"),
  ]);

  return {
    subjects: (subjects ?? []).filter((subject) => user.role === "admin" || subject.teacher_id === user.id),
    classes: (classes ?? []) as { id: string; name: string; grade_level: string }[],
  };
}


