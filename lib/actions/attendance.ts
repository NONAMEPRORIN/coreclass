"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { formString, logActivity, notifyUsers, staffCanAccessClass } from "@/lib/actions/helpers";
import { isAttendanceStatus } from "@/lib/validation";
import { isValidDateKey, todayDateKey } from "@/lib/utils";
import type { ActionResult, AttendanceStatus } from "@/types";

function revalidateAttendance() {
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function saveAttendance(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const classId = formString(formData, "class_id");
  const date = formString(formData, "date");

  if (!classId) return { ok: false, message: "กรุณาเลือกห้องเรียน" };
  if (!isValidDateKey(date)) return { ok: false, message: "วันที่ไม่ถูกต้อง" };
  if (date > todayDateKey()) return { ok: false, message: "ไม่สามารถบันทึกการเข้าเรียนล่วงหน้าได้" };

  const supabase = await createClient();
  if (!(await staffCanAccessClass(supabase, classId))) {
    return { ok: false, message: "คุณไม่มีสิทธิ์บันทึกการเข้าเรียนของห้องนี้" };
  }

  const { data: students, error: studentsError } = await supabase
    .from("profiles")
    .select("id, full_name, class_id")
    .eq("class_id", classId)
    .eq("role", "student")
    .eq("status", "active");

  if (studentsError) return { ok: false, message: studentsError.message };
  if (!students?.length) return { ok: false, message: "ยังไม่มีนักเรียนในห้องนี้" };

  const rows: {
    class_id: string;
    student_id: string;
    attendance_date: string;
    status: AttendanceStatus;
    note: string | null;
    recorded_by: string;
  }[] = [];

  for (const student of students) {
    const raw = formString(formData, `status_${student.id}`);
    if (!isAttendanceStatus(raw)) {
      return { ok: false, message: `สถานะของ ${student.full_name} ไม่ถูกต้อง` };
    }
    const note = formString(formData, `note_${student.id}`).slice(0, 500);
    rows.push({
      class_id: classId,
      student_id: student.id,
      attendance_date: date,
      status: raw,
      note: note || null,
      recorded_by: user.id,
    });
  }

  const { error } = await supabase
    .from("attendance_records")
    .upsert(rows, { onConflict: "student_id,attendance_date" });

  if (error) return { ok: false, message: error.message };

  const absent = rows.filter((row) => row.status === "absent");
  await notifyUsers(
    supabase,
    absent.map((row) => row.student_id),
    {
      title: "บันทึกการขาดเรียน",
      body: `คุณถูกบันทึกว่าขาดเรียนในวันที่ ${date} กรุณาติดต่อครูประจำชั้นหากข้อมูลไม่ถูกต้อง`,
      type: "attendance",
      link: "/attendance",
      entityType: "attendance",
      entityId: classId,
      dedupeKey: `attendance_absent:${classId}:${date}`,
    },
  );

  const counts = rows.reduce(
    (acc, row) => {
      acc[row.status] += 1;
      return acc;
    },
    { present: 0, absent: 0, late: 0, excused: 0 } as Record<AttendanceStatus, number>,
  );

  await logActivity(
    supabase,
    user.id,
    "attendance.saved",
    "attendance",
    classId,
    `บันทึกการเข้าเรียนวันที่ ${date}: มา ${counts.present}, ขาด ${counts.absent}, สาย ${counts.late}, ลา ${counts.excused}`,
  );

  revalidateAttendance();
  return { ok: true, message: `บันทึกการเข้าเรียน ${rows.length} คนแล้ว` };
}
