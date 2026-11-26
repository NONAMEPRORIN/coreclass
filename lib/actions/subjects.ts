"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { canManageSubject } from "@/lib/permissions";
import { formString, getClassStudentIds, logActivity, notifyUsers } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

function revalidateSubjects(id?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/subjects");
  revalidatePath("/timetable");
  revalidatePath("/assignments");
  if (id) revalidatePath(`/subjects/${id}`);
  revalidatePath("/admin");
}

export async function saveSubject(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();

  const id = formString(formData, "id");
  const name = formString(formData, "name");
  const code = formString(formData, "code").toUpperCase();
  const description = formString(formData, "description");
  const classId = formString(formData, "class_id");
  const color = formString(formData, "color") || "#6366f1";
  const teacherId = user.role === "admin" ? formString(formData, "teacher_id") || null : user.id;

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "ชื่อวิชาต้องมีอย่างน้อย 2 ตัวอักษร";
  if (!code) fieldErrors.code = "กรุณากรอกรหัสวิชา";
  if (!/^[A-Z0-9-]{2,12}$/.test(code)) fieldErrors.code = "รหัสวิชาใช้ A-Z, 0-9 หรือ - ความยาว 2-12 ตัว";
  if (!classId) fieldErrors.class_id = "กรุณาเลือกห้องเรียน";
  if (user.role === "admin" && !teacherId) fieldErrors.teacher_id = "กรุณาเลือกครูผู้สอน";
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();

  if (id) {
    const { data: existing } = await supabase
      .from("subjects")
      .select("id, name, class_id, teacher_id")
      .eq("id", id)
      .maybeSingle();
    if (!existing) return { ok: false, message: "ไม่พบวิชาที่ต้องการแก้ไข" };
    if (!canManageSubject(user, existing)) return { ok: false, message: "คุณไม่มีสิทธิ์แก้ไขวิชานี้" };

    const { error } = await supabase
      .from("subjects")
      .update({
        name,
        code,
        description: description || null,
        class_id: classId,
        teacher_id: teacherId,
        color,
      })
      .eq("id", id);

    if (error) {
      return {
        ok: false,
        message: /duplicate|unique/i.test(error.message) ? "รหัสวิชานี้ถูกใช้งานแล้ว" : error.message,
      };
    }

    await logActivity(supabase, user.id, "subject.updated", "subject", id, `แก้ไขวิชา ${name} (${code})`);
    revalidateSubjects(id);
    return { ok: true, message: "แก้ไขวิชาเรียบร้อยแล้ว" };
  }

  const { data: created, error } = await supabase
    .from("subjects")
    .insert({
      name,
      code,
      description: description || null,
      class_id: classId,
      teacher_id: teacherId,
      color,
    })
    .select("id")
    .single();

  if (error) {
    return {
      ok: false,
      message: /duplicate|unique/i.test(error.message) ? "รหัสวิชานี้ถูกใช้งานแล้ว" : error.message,
    };
  }

  const studentIds = await getClassStudentIds(supabase, classId);
  await notifyUsers(supabase, studentIds, {
    title: `เพิ่มวิชาใหม่: ${name}`,
    body: `วิชา ${code} ถูกเพิ่มในห้องเรียนของคุณแล้ว`,
    type: "announcement",
    link: `/subjects/${created.id}`,
    entityType: "subject",
    entityId: created.id,
    dedupeKey: `subject_new:${created.id}`,
  });
  await logActivity(supabase, user.id, "subject.created", "subject", created.id, `เพิ่มวิชา ${name} (${code})`);

  revalidateSubjects(created.id);
  return { ok: true, message: "เพิ่มวิชาเรียบร้อยแล้ว" };
}

export async function deleteSubject(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรหัสวิชา" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("subjects")
    .select("id, name, teacher_id")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, message: "ไม่พบวิชาที่ต้องการลบ" };
  if (!canManageSubject(user, existing)) return { ok: false, message: "คุณไม่มีสิทธิ์ลบวิชานี้" };

  const { count } = await supabase
    .from("assignments")
    .select("id", { count: "exact", head: true })
    .eq("subject_id", id);

  if ((count ?? 0) > 0) {
    return { ok: false, message: `ไม่สามารถลบได้ เนื่องจากมีงานที่ผูกกับวิชานี้ ${count} รายการ` };
  }

  const { error } = await supabase.from("subjects").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, "subject.deleted", "subject", id, `ลบวิชา ${existing.name}`);
  revalidateSubjects(id);
  return { ok: true, message: "ลบวิชาเรียบร้อยแล้ว" };
}
