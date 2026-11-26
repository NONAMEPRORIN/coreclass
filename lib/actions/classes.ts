"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { formString, logActivity } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

function revalidateClasses() {
  revalidatePath("/classes");
  revalidatePath("/members");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function saveClass(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();

  const id = formString(formData, "id");
  const name = formString(formData, "name");
  const gradeLevel = formString(formData, "grade_level");
  const room = formString(formData, "room");
  const description = formString(formData, "description");
  const teacherId = formString(formData, "homeroom_teacher_id") || null;

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "ชื่อห้องเรียนต้องมีอย่างน้อย 2 ตัวอักษร";
  if (!gradeLevel) fieldErrors.grade_level = "กรุณาระบุระดับชั้น";
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();
  const payload = {
    name,
    grade_level: gradeLevel,
    room: room || null,
    description: description || null,
    homeroom_teacher_id: teacherId,
  };

  if (id) {
    const { error } = await supabase.from("classes").update(payload).eq("id", id);
    if (error) {
      return {
        ok: false,
        message: /duplicate|unique/i.test(error.message) ? "ชื่อห้องเรียนนี้ถูกใช้งานแล้ว" : error.message,
      };
    }
    await logActivity(supabase, admin.id, "class.updated", "class", id, `แก้ไขห้องเรียน ${name}`);
    revalidateClasses();
    return { ok: true, message: "แก้ไขห้องเรียนเรียบร้อยแล้ว" };
  }

  const { data: created, error } = await supabase.from("classes").insert(payload).select("id").single();
  if (error) {
    return {
      ok: false,
      message: /duplicate|unique/i.test(error.message) ? "ชื่อห้องเรียนนี้ถูกใช้งานแล้ว" : error.message,
    };
  }

  await logActivity(supabase, admin.id, "class.created", "class", created.id, `สร้างห้องเรียน ${name}`);
  revalidateClasses();
  return { ok: true, message: "สร้างห้องเรียนเรียบร้อยแล้ว" };
}

export async function deleteClass(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรหัสห้องเรียน" };

  const supabase = await createClient();
  const { data: existing } = await supabase.from("classes").select("id, name").eq("id", id).maybeSingle();
  if (!existing) return { ok: false, message: "ไม่พบห้องเรียนที่ต้องการลบ" };

  const { count: members } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("class_id", id);

  if ((members ?? 0) > 0) {
    return { ok: false, message: `ไม่สามารถลบได้ ยังมีสมาชิกในห้องเรียน ${members} คน กรุณาย้ายสมาชิกก่อน` };
  }

  const { count: assignments } = await supabase
    .from("assignments")
    .select("id", { count: "exact", head: true })
    .eq("class_id", id);

  if ((assignments ?? 0) > 0) {
    return { ok: false, message: `ไม่สามารถลบได้ ยังมีงานในห้องเรียนนี้ ${assignments} รายการ` };
  }

  const { count: subjects } = await supabase
    .from("subjects")
    .select("id", { count: "exact", head: true })
    .eq("class_id", id);

  if ((subjects ?? 0) > 0) {
    return { ok: false, message: `ไม่สามารถลบได้ ยังมีรายวิชาในห้องเรียนนี้ ${subjects} วิชา` };
  }

  const { error } = await supabase.from("classes").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, admin.id, "class.deleted", "class", id, `ลบห้องเรียน ${existing.name}`);
  revalidateClasses();
  return { ok: true, message: "ลบห้องเรียนเรียบร้อยแล้ว" };
}
