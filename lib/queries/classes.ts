import { createClient } from "@/lib/supabase/server";
import type { ClassRoom, MemberRow, Subject } from "@/types";

export type ClassWithStats = ClassRoom & {
  teacher: { id: string; full_name: string; avatar_url: string | null; email: string } | null;
  memberCount: number;
  subjectCount: number;
  assignmentCount: number;
};

export async function listClasses(): Promise<ClassWithStats[]> {
  const supabase = await createClient();
  const [{ data: classes, error }, { data: profiles }, { data: subjects }, { data: assignments }] = await Promise.all([
    supabase
      .from("classes")
      .select(
        `id, name, grade_level, room, description, homeroom_teacher_id, created_at, updated_at,
         teacher:profiles!classes_homeroom_teacher_fkey (id, full_name, avatar_url, email)`,
      )
      .order("name"),
    supabase.from("profiles").select("id, class_id, role, status"),
    supabase.from("subjects").select("id, class_id"),
    supabase.from("assignments").select("id, class_id"),
  ]);

  if (error) throw new Error(error.message);

  const memberCounts = new Map<string, number>();
  (profiles ?? []).forEach((profile) => {
    if (profile.role === "student" && profile.class_id) {
      memberCounts.set(profile.class_id, (memberCounts.get(profile.class_id) ?? 0) + 1);
    }
  });
  const subjectCounts = new Map<string, number>();
  (subjects ?? []).forEach((subject) => {
    if (subject.class_id) subjectCounts.set(subject.class_id, (subjectCounts.get(subject.class_id) ?? 0) + 1);
  });
  const assignmentCounts = new Map<string, number>();
  (assignments ?? []).forEach((assignment) => {
    assignmentCounts.set(assignment.class_id, (assignmentCounts.get(assignment.class_id) ?? 0) + 1);
  });

  return ((classes ?? []) as unknown as ClassWithStats[]).map((room) => ({
    ...room,
    memberCount: memberCounts.get(room.id) ?? 0,
    subjectCount: subjectCounts.get(room.id) ?? 0,
    assignmentCount: assignmentCounts.get(room.id) ?? 0,
  }));
}

export async function getClass(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select(
      `id, name, grade_level, room, description, homeroom_teacher_id, created_at, updated_at,
       teacher:profiles!classes_homeroom_teacher_fkey (id, full_name, avatar_url, email)`,
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const [{ data: members }, { data: subjects }, assignmentsResult, timetableResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, full_name, avatar_url, role, status, class_id, created_at, updated_at")
      .eq("class_id", id)
      .order("full_name"),
    supabase
      .from("subjects")
      .select("id, name, code, color, teacher:profiles!subjects_teacher_id_fkey (id, full_name)")
      .eq("class_id", id)
      .order("name"),
    supabase.from("assignments").select("id", { count: "exact", head: true }).eq("class_id", id),
    supabase.from("timetable_entries").select("id", { count: "exact", head: true }).eq("class_id", id),
  ]);

  return {
    room: data as unknown as ClassWithStats,
    members: (members ?? []) as MemberRow[],
    subjects: (subjects ?? []) as unknown as (Pick<Subject, "id" | "name" | "code" | "color"> & {
      teacher: { id: string; full_name: string } | null;
    })[],
    assignmentCount: (assignmentsResult as { count?: number | null }).count ?? 0,
    timetableCount: (timetableResult as { count?: number | null }).count ?? 0,
  };
}

export async function listMemberOptions() {
  const supabase = await createClient();
  const [{ data: classes }, { data: teachers }] = await Promise.all([
    supabase.from("classes").select("id, name, grade_level").order("name"),
    supabase.from("profiles").select("id, full_name").eq("role", "teacher").order("full_name"),
  ]);
  return { classes: classes ?? [], teachers: teachers ?? [] };
}
