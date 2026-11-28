import { createClient } from "@/lib/supabase/server";
import type { SubjectRow } from "@/types";
import type { SessionUser } from "@/lib/auth";

export async function listSubjects(
  user: SessionUser,
  options: { q?: string; classId?: string } = {},
): Promise<{ rows: SubjectRow[]; classes: { id: string; name: string }[]; teachers: { id: string; full_name: string }[] }> {
  const supabase = await createClient();
  const [{ data, error }, { data: classes }, { data: assignments }] = await Promise.all([
    supabase
      .from("subjects")
      .select(
        `id, name, code, description, teacher_id, class_id, color, created_at, updated_at,
         teacher:profiles!subjects_teacher_id_fkey (id, full_name, avatar_url),
         class:classes (id, name)`,
      )
      .order("name"),
    supabase.from("classes").select("id, name").order("name"),
    supabase.from("assignments").select("subject_id"),
  ]);

  if (error) throw new Error(error.message);

  const assignmentCounts = new Map<string, number>();
  (assignments ?? []).forEach((row) => {
    assignmentCounts.set(row.subject_id, (assignmentCounts.get(row.subject_id) ?? 0) + 1);
  });

  let rows = ((data ?? []) as unknown as SubjectRow[]).map((row) => ({
    ...row,
    assignment_count: assignmentCounts.get(row.id) ?? 0,
  }));

  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) =>
      `${row.name} ${row.code} ${row.description ?? ""}`.toLowerCase().includes(search),
    );
  }
  if (options.classId) rows = rows.filter((row) => row.class_id === options.classId);

  const teacherMap = new Map<string, { id: string; full_name: string }>();
  rows.forEach((row) => {
    if (row.teacher) teacherMap.set(row.teacher.id, { id: row.teacher.id, full_name: row.teacher.full_name });
  });

  return {
    rows,
    classes: classes ?? [],
    teachers: Array.from(teacherMap.values()).sort((a, b) => a.full_name.localeCompare(b.full_name, "th")),
  };
}

export async function getSubject(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subjects")
    .select(
      `id, name, code, description, teacher_id, class_id, color, created_at, updated_at,
       teacher:profiles!subjects_teacher_id_fkey (id, full_name, avatar_url, email),
       class:classes (id, name, grade_level, room)`,
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const [{ data: assignments }, { data: timetable }, { count: memberCount }] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, due_date, created_at")
      .eq("subject_id", id)
      .order("due_date", { ascending: true })
      .limit(12),
    supabase
      .from("timetable_entries")
      .select("id, day_of_week, start_time, end_time, room")
      .eq("subject_id", id)
      .order("day_of_week")
      .order("start_time"),
    data.class_id
      ? supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("class_id", data.class_id)
          .eq("role", "student")
      : Promise.resolve({ count: 0 }),
  ]);

  return {
    subject: data as unknown as SubjectRow,
    assignments: assignments ?? [],
    timetable: timetable ?? [],
    memberCount: memberCount ?? 0,
  };
}

export async function getSubjectOptions() {
  const supabase = await createClient();
  const [{ data: subjects }, { data: classes }, { data: teachers }] = await Promise.all([
    supabase.from("subjects").select("id, name, code"),
    supabase.from("classes").select("id, name, grade_level").order("name"),
    supabase.from("profiles").select("id, full_name, role").eq("role", "teacher").order("full_name"),
  ]);
  return { subjects: subjects ?? [], classes: classes ?? [], teachers: teachers ?? [] };
}

export async function getSubjectColors() {
  return ["#111111", "#E0B400", "#4D77FF", "#FF6B6B", "#304FB0", "#B83D3D", "#6D675A", "#F2CF35"];
}
