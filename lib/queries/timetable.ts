import { createClient } from "@/lib/supabase/server";
import type { TimetableRow } from "@/types";
import type { SessionUser } from "@/lib/auth";

export type TimetableResult = {
  rows: TimetableRow[];
  classes: { id: string; name: string; grade_level: string }[];
  subjects: { id: string; name: string; code: string; teacher_id: string | null; class_id: string | null }[];
  teachers: { id: string; full_name: string }[];
  selectedClassId: string | null;
};

export async function getTimetable(
  user: SessionUser,
  options: { classId?: string } = {},
): Promise<TimetableResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("timetable_entries")
    .select(
      `id, class_id, subject_id, teacher_id, day_of_week, start_time, end_time, room, created_at, updated_at,
       subject:subjects (id, name, code, color),
       teacher:profiles!timetable_entries_teacher_id_fkey (id, full_name),
       class:classes (id, name)`,
    )
    .order("day_of_week")
    .order("start_time");

  if (error) throw new Error(error.message);

  const [{ data: classes }, { data: subjects }, { data: teachers }] = await Promise.all([
    supabase.from("classes").select("id, name, grade_level").order("name"),
    supabase
      .from("subjects")
      .select("id, name, code, teacher_id, class_id")
      .order("name"),
    supabase.from("profiles").select("id, full_name").eq("role", "teacher").order("full_name"),
  ]);

  const allRows = (data ?? []) as unknown as TimetableRow[];
  const classList = (classes ?? []) as TimetableResult["classes"];

  let selectedClassId = options.classId ?? null;
  if (user.role === "student") selectedClassId = user.classId;
  else if (!selectedClassId) selectedClassId = classList[0]?.id ?? null;

  const rows = user.role === "teacher"
    ? allRows
    : selectedClassId
      ? allRows.filter((row) => row.class_id === selectedClassId)
      : allRows;

  return {
    rows,
    classes: classList,
    subjects: subjects ?? [],
    teachers: teachers ?? [],
    selectedClassId,
  };
}
