"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { canManageTimetable } from "@/lib/permissions";
import { DAY_NAMES, formatTime } from "@/lib/utils";
import { parseTime } from "@/lib/validation";
import { formString, getClassStudentIds, logActivity, notifyUsers } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

function revalidateTimetable() {
  revalidatePath("/timetable");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function saveTimetableEntry(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireStaff();

  const id = formString(formData, "id");
  const classId = formString(formData, "class_id");
  const subjectId = formString(formData, "subject_id");
  const day = Number(formString(formData, "day_of_week"));
  const start = parseTime(formString(formData, "start_time"));
  const end = parseTime(formString(formData, "end_time"));
  const room = formString(formData, "room");

  const fieldErrors: Record<string, string> = {};
  if (!classId) fieldErrors.class_id = "กรุณาเลือกห้องเรียน";
  if (!subjectId) fieldErrors.subject_id = "กรุณาเลือกวิชา";
  if (!day || day < 1 || day > 7) fieldErrors.day_of_week = "กรุณาเลือกวัน";
  if (!start) fieldErrors.start_time = "เวลาเริ่มไม่ถูกต้อง";
  if (!end) fieldErrors.end_time = "เวลาเลิกไม่ถูกต้อง";
  if (start && end && end <= start) fieldErrors.end_time = "เวลาเลิกต้องอยู่หลังเวลาเริ่ม";
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }
  if (!start || !end) return { ok: false, message: "เวลาไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: subject } = await supabase
    .from("subjects")
    .select("id, name, class_id, teacher_id, color")
    .eq("id", subjectId)
    .maybeSingle();

  if (!subject) return { ok: false, message: "ไม่พบวิชาที่เลือก" };
  if (subject.class_id !== classId) {
    return { ok: false, message: "วิชาที่เลือกไม่ได้อยู่ในห้องเรียนนี้" };
  }
  if (user.role === "teacher" && subject.teacher_id !== user.id) {
    return { ok: false, message: "คุณสามารถจัดตารางได้เฉพาะวิชาที่คุณสอน" };
  }

  const teacherId = subject.teacher_id;
  const payload = {
    class_id: classId,
    subject_id: subjectId,
    teacher_id: teacherId,
    day_of_week: day,
    start_time: start,
    end_time: end,
    room: room || null,
  };

  if (id) {
    const { data: existing } = await supabase
      .from("timetable_entries")
      .select("id, teacher_id, class_id")
      .eq("id", id)
      .maybeSingle();
    if (!existing) return { ok: false, message: "ไม่พบคาบเรียนที่ต้องการแก้ไข" };
    if (!canManageTimetable(user, existing)) return { ok: false, message: "คุณไม่มีสิทธิ์แก้ไขคาบเรียนนี้" };

    const { error } = await supabase.from("timetable_entries").update(payload).eq("id", id);
    if (error) return { ok: false, message: error.message };

    const studentIds = await getClassStudentIds(supabase, classId);
    await notifyUsers(supabase, studentIds, {
      title: "ตารางเรียนมีการเปลี่ยนแปลง",
      body: `วิชา${subject.name} ${DAY_NAMES[day]} ${formatTime(start)}-${formatTime(end)}`,
      type: "timetable_update",
      link: "/timetable",
      entityType: "timetable",
      entityId: id,
    });
    await logActivity(supabase, user.id, "timetable.updated", "timetable", id, `แก้ไขคาบเรียนวิชา ${subject.name}`);
    revalidateTimetable();
    return { ok: true, message: "แก้ไขตารางเรียนเรียบร้อยแล้ว" };
  }

  const { data: created, error } = await supabase
    .from("timetable_entries")
    .insert(payload)
    .select("id")
    .single();

  if (error) return { ok: false, message: error.message };

  const studentIds = await getClassStudentIds(supabase, classId);
  await notifyUsers(supabase, studentIds, {
    title: `เพิ่มคาบเรียน: ${subject.name}`,
    body: `${DAY_NAMES[day]} เวลา ${formatTime(start)}-${formatTime(end)}`,
    type: "timetable_update",
    link: "/timetable",
    entityType: "timetable",
    entityId: created.id,
    dedupeKey: `timetable_new:${created.id}`,
  });
  await logActivity(
    supabase,
    user.id,
    "timetable.created",
    "timetable",
    created.id,
    `เพิ่มคาบเรียนวิชา ${subject.name} (${DAY_NAMES[day]} ${formatTime(start)})`,
  );

  revalidateTimetable();
  return { ok: true, message: "เพิ่มคาบเรียนเรียบร้อยแล้ว" };
}

export async function deleteTimetableEntry(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรหัสคาบเรียน" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("timetable_entries")
    .select("id, teacher_id, class_id, subject:subjects (name)")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, message: "ไม่พบคาบเรียนที่ต้องการลบ" };
  if (!canManageTimetable(user, existing)) return { ok: false, message: "คุณไม่มีสิทธิ์ลบคาบเรียนนี้" };

  const { error } = await supabase.from("timetable_entries").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, "timetable.deleted", "timetable", id, "ลบคาบเรียนออกจากตาราง");
  revalidateTimetable();
  return { ok: true, message: "ลบคาบเรียนเรียบร้อยแล้ว" };
}
