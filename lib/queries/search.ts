import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type { AssignmentStatus } from "@/types";

export type SearchResults = {
  assignments: {
    id: string;
    title: string;
    due_date: string;
    status: AssignmentStatus;
    subject: { name: string; code: string; color: string } | null;
    class_name: string | null;
  }[];
  subjects: { id: string; name: string; code: string; color: string; class_name: string | null }[];
  members: { id: string; full_name: string; email: string; role: string; avatar_url: string | null; class_name: string | null }[];
  total: number;
};

export async function searchAll(user: SessionUser, rawQuery: string): Promise<SearchResults> {
  const q = rawQuery.trim();
  if (q.length < 2) return { assignments: [], subjects: [], members: [], total: 0 };

  const supabase = await createClient();
  const like = `%${q.replace(/[%_]/g, "")}%`;

  const assignmentsQuery = supabase
    .from("assignments")
    .select(
      `id, title, due_date, subject:subjects (name, code, color), class:classes (name),
       progress:assignment_progress (status, user_id)`,
    )
    .or(`title.ilike.${like},description.ilike.${like}`)
    .limit(8);

  const subjectsQuery = supabase
    .from("subjects")
    .select("id, name, code, color, class:classes (name)")
    .or(`name.ilike.${like},code.ilike.${like},description.ilike.${like}`)
    .limit(8);

  let memberClassIds: string[] | null = null;
  if (user.role === "teacher") {
    const [{ data: homeroom }, { data: taught }] = await Promise.all([
      supabase.from("classes").select("id").eq("homeroom_teacher_id", user.id),
      supabase.from("subjects").select("class_id").eq("teacher_id", user.id),
    ]);
    memberClassIds = Array.from(
      new Set([
        ...(homeroom ?? []).map((room) => room.id),
        ...(taught ?? []).map((subject) => subject.class_id).filter((id): id is string => Boolean(id)),
      ]),
    );
  }

  const membersQuery =
    user.role === "student"
      ? Promise.resolve({ data: [] as unknown[] })
      : memberClassIds
        ? memberClassIds.length
          ? supabase
              .from("profiles")
              .select("id, full_name, email, role, avatar_url, class:class_id (name)")
              .or(`full_name.ilike.${like},email.ilike.${like}`)
              .in("class_id", memberClassIds)
              .limit(8)
          : Promise.resolve({ data: [] as unknown[] })
        : supabase
            .from("profiles")
            .select("id, full_name, email, role, avatar_url, class:class_id (name)")
            .or(`full_name.ilike.${like},email.ilike.${like}`)
            .limit(8);

  const [assignmentsRes, subjectsRes, membersRes] = await Promise.all([
    assignmentsQuery,
    subjectsQuery,
    membersQuery,
  ]);

  type RawAssignment = {
    id: string;
    title: string;
    due_date: string;
    subject: { name: string; code: string; color: string } | null;
    class: { name: string } | null;
    progress: { status: AssignmentStatus; user_id: string }[];
  };

  const assignments = ((assignmentsRes.data ?? []) as unknown as RawAssignment[]).map((row) => ({
    id: row.id,
    title: row.title,
    due_date: row.due_date,
    status: row.progress.find((item) => item.user_id === user.id)?.status ?? ("pending" as AssignmentStatus),
    subject: row.subject,
    class_name: row.class?.name ?? null,
  }));

  const subjects = ((subjectsRes.data ?? []) as unknown as {
    id: string;
    name: string;
    code: string;
    color: string;
    class: { name: string } | null;
  }[]).map((row) => ({
    id: row.id,
    name: row.name,
    code: row.code,
    color: row.color,
    class_name: row.class?.name ?? null,
  }));

  const members = ((membersRes.data ?? []) as unknown as {
    id: string;
    full_name: string;
    email: string;
    role: string;
    avatar_url: string | null;
    class: { name: string } | null;
  }[]).map((row) => ({
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    avatar_url: row.avatar_url,
    class_name: row.class?.name ?? null,
  }));

  return {
    assignments,
    subjects,
    members,
    total: assignments.length + subjects.length + members.length,
  };
}
