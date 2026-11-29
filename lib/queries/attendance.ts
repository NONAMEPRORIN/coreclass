import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type { AttendanceRecord, AttendanceStatus, AttendanceStudentRow } from "@/types";
import { addDaysToKey, isValidDateKey, todayDateKey } from "@/lib/utils";

export type AttendanceCounts = Record<AttendanceStatus, number> & {
  total: number;
  recorded: number;
};

export type AttendanceHistoryDay = AttendanceCounts & { date: string };

export type AttendanceWorkspace = {
  mode: "staff";
  classes: { id: string; name: string; grade_level: string }[];
  selectedClassId: string | null;
  date: string;
  students: AttendanceStudentRow[];
  counts: AttendanceCounts;
  history: AttendanceHistoryDay[];
};

export type StudentAttendanceHistory = {
  mode: "student";
  records: (AttendanceRecord & { class: { id: string; name: string } | null })[];
  counts: AttendanceCounts;
  rate: number;
  last30: AttendanceCounts;
};

export type AttendanceData = AttendanceWorkspace | StudentAttendanceHistory;

function emptyCounts(): AttendanceCounts {
  return { present: 0, absent: 0, late: 0, excused: 0, total: 0, recorded: 0 };
}

function countRecords(rows: { status: AttendanceStatus }[]): AttendanceCounts {
  const counts = emptyCounts();
  for (const row of rows) {
    counts[row.status] += 1;
    counts.total += 1;
    counts.recorded += 1;
  }
  return counts;
}

export async function getAttendanceWorkspace(
  user: SessionUser,
  options: { classId?: string; date?: string } = {},
): Promise<AttendanceWorkspace> {
  const supabase = await createClient();
  const [{ data: classes }, { data: profiles, error: profilesError }] = await Promise.all([
    supabase.from("classes").select("id, name, grade_level").order("name"),
    supabase.from("profiles").select("id, full_name, avatar_url, email, class_id, role, status").eq("role", "student"),
  ]);

  if (profilesError) throw new Error(profilesError.message);

  const classList = (classes ?? []) as { id: string; name: string; grade_level: string }[];
  const selectedClassId = classList.some((room) => room.id === options.classId)
    ? (options.classId as string)
    : classList[0]?.id ?? null;
  const date = isValidDateKey(options.date) ? options.date : todayDateKey();

  if (!selectedClassId) {
    return { mode: "staff", classes: classList, selectedClassId: null, date, students: [], counts: emptyCounts(), history: [] };
  }

  const students = (profiles ?? [])
    .filter((profile) => profile.class_id === selectedClassId && profile.status === "active")
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "th"))
    .map((profile) => ({
      student: {
        id: profile.id,
        full_name: profile.full_name,
        avatar_url: profile.avatar_url,
        email: profile.email,
      },
      status: "present" as AttendanceStatus,
      note: null,
      recorded_by: null,
    }));

  const historyStart = addDaysToKey(date, -13);
  const [{ data: todayRecords }, { data: historyRecords }] = await Promise.all([
    supabase
      .from("attendance_records")
      .select("id, student_id, status, note, recorded_by")
      .eq("class_id", selectedClassId)
      .eq("attendance_date", date),
    supabase
      .from("attendance_records")
      .select("attendance_date, status")
      .eq("class_id", selectedClassId)
      .gte("attendance_date", historyStart)
      .lte("attendance_date", date),
  ]);

  const recordsByStudent = new Map(
    ((todayRecords ?? []) as { student_id: string; status: AttendanceStatus; note: string | null; recorded_by: string | null }[]).map(
      (record) => [record.student_id, record],
    ),
  );

  const rows = students.map((row) => {
    const record = recordsByStudent.get(row.student.id);
    return record
      ? { student: row.student, status: record.status, note: record.note, recorded_by: record.recorded_by }
      : row;
  });

  const historyMap = new Map<string, { status: AttendanceStatus }[]>();
  for (const record of (historyRecords ?? []) as { attendance_date: string; status: AttendanceStatus }[]) {
    const bucket = historyMap.get(record.attendance_date) ?? [];
    bucket.push(record);
    historyMap.set(record.attendance_date, bucket);
  }

  const history = Array.from({ length: 14 }, (_, index) => addDaysToKey(date, -index))
    .map((day) => ({ date: day, ...countRecords(historyMap.get(day) ?? []) }))
    .filter((day) => day.recorded > 0);

  return {
    mode: "staff",
    classes: classList,
    selectedClassId,
    date,
    students: rows,
    counts: countRecords((todayRecords ?? []) as { status: AttendanceStatus }[]),
    history,
  };
}

export async function getMyAttendance(user: SessionUser): Promise<StudentAttendanceHistory> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("attendance_records")
    .select(
      `id, class_id, student_id, attendance_date, status, note, recorded_by, created_at, updated_at,
       class:classes (id, name)`,
    )
    .eq("student_id", user.id)
    .order("attendance_date", { ascending: false })
    .limit(120);

  if (error) throw new Error(error.message);

  const records = (data ?? []) as unknown as (AttendanceRecord & { class: { id: string; name: string } | null })[];
  const last30Start = addDaysToKey(todayDateKey(), -29);
  const last30 = records.filter((record) => record.attendance_date >= last30Start);
  const counts = countRecords(records);
  const attended = counts.present + counts.late + counts.excused;
  const rate = counts.total ? Math.round((attended / counts.total) * 100) : 0;

  return { mode: "student", records, counts, rate, last30: countRecords(last30) };
}
