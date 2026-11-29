import { createClient } from "@/lib/supabase/server";
import type { MemberRow, UserRole } from "@/types";
import type { SessionUser } from "@/lib/auth";

export { listMemberOptions } from "@/lib/queries/classes";

export const MEMBER_PAGE_SIZE = 10;

export type MemberListResult = {
  rows: MemberRow[];
  total: number;
  page: number;
  pageCount: number;
  counts: {
    all: number;
    students: number;
    teachers: number;
    admins: number;
    schoolStaff: number;
    vendors: number;
    inactive: number;
  };
  classes: { id: string; name: string }[];
};

export async function listMembers(
  user: SessionUser,
  options: { q?: string; role?: string; classId?: string; status?: string; sort?: string; page?: number } = {},
): Promise<MemberListResult> {
  const supabase = await createClient();

  const [{ data: profiles, error }, { data: classes }, { data: myClasses }, { data: mySubjects }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        `id, email, full_name, avatar_url, role, status, class_id, created_at, updated_at,
         class:class_id (id, name, grade_level)`,
      )
      .neq("status", "pending")
      .order("full_name"),
    supabase.from("classes").select("id, name").order("name"),
    supabase.from("classes").select("id").eq("homeroom_teacher_id", user.id),
    supabase.from("subjects").select("class_id").eq("teacher_id", user.id),
  ]);

  if (error) throw new Error(error.message);

  let rows = (profiles ?? []) as unknown as MemberRow[];

  if (user.role === "teacher") {
    const allowed = new Set<string>();
    (myClasses ?? []).forEach((room) => allowed.add(room.id));
    (mySubjects ?? []).forEach((subject) => subject.class_id && allowed.add(subject.class_id));
    rows = rows.filter(
      (row) => row.id === user.id || (row.class_id !== null && allowed.has(row.class_id) && row.role === "student"),
    );
  }

  const counts = {
    all: rows.length,
    students: rows.filter((row) => row.role === "student").length,
    teachers: rows.filter((row) => row.role === "teacher").length,
    admins: rows.filter((row) => row.role === "admin").length,
    schoolStaff: rows.filter((row) => row.role === "school_staff").length,
    vendors: rows.filter((row) => row.role === "canteen_vendor").length,
    inactive: rows.filter((row) => row.status === "inactive").length,
  };

  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) =>
      `${row.full_name} ${row.email} ${row.class?.name ?? ""}`.toLowerCase().includes(search),
    );
  }
  if (options.role) rows = rows.filter((row) => row.role === (options.role as UserRole));
  if (options.classId) rows = rows.filter((row) => row.class_id === options.classId);
  if (options.status) rows = rows.filter((row) => row.status === options.status);

  if (options.sort === "newest") {
    rows = [...rows].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } else if (options.sort === "class") {
    rows = [...rows].sort((a, b) => (a.class?.name ?? "").localeCompare(b.class?.name ?? "", "th"));
  } else {
    rows = [...rows].sort((a, b) => a.full_name.localeCompare(b.full_name, "th"));
  }

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / MEMBER_PAGE_SIZE));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const start = (page - 1) * MEMBER_PAGE_SIZE;

  return {
    rows: rows.slice(start, start + MEMBER_PAGE_SIZE),
    total,
    page,
    pageCount,
    counts,
    classes: (classes ?? []) as { id: string; name: string }[],
  };
}

export async function getMember(id: string, viewer: SessionUser) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      `id, email, full_name, avatar_url, role, status, class_id, created_at, updated_at,
       class:class_id (id, name, grade_level, room)`,
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  if (viewer.role === "teacher") {
    const [{ data: homeroom }, { data: taught }] = await Promise.all([
      supabase.from("classes").select("id").eq("homeroom_teacher_id", viewer.id),
      supabase.from("subjects").select("class_id").eq("teacher_id", viewer.id),
    ]);
    const allowed = new Set<string>();
    (homeroom ?? []).forEach((room) => allowed.add(room.id));
    (taught ?? []).forEach((subject) => subject.class_id && allowed.add(subject.class_id));
    if (data.id !== viewer.id && (!data.class_id || !allowed.has(data.class_id))) return null;
  }

  const [{ data: progress }, { count: assignmentCount }] = await Promise.all([
    supabase
      .from("assignment_progress")
      .select(
        `status, updated_at, assignment:assignments!assignment_progress_assignment_id_fkey (id, title, due_date,
           subject:subjects (name, color))`,
      )
      .eq("user_id", id)
      .order("updated_at", { ascending: false })
      .limit(10),
    supabase.from("assignment_progress").select("assignment_id", { count: "exact", head: true }).eq("user_id", id),
  ]);

  return {
    member: data as unknown as MemberRow & {
      class: { id: string; name: string; grade_level: string; room: string | null } | null;
    },
    progress: (progress ?? []) as unknown as {
      status: "pending" | "in_progress" | "completed";
      updated_at: string;
      assignment: { id: string; title: string; due_date: string; subject: { name: string; color: string } | null } | null;
    }[],
    assignmentCount: assignmentCount ?? 0,
  };
}
