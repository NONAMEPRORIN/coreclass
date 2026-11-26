"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser, requireStaff } from "@/lib/auth";
import { canManageAssignment } from "@/lib/permissions";
import { parseDateTimeInput } from "@/lib/utils";
import { isAssignmentStatus } from "@/lib/validation";
import { formString, getClassStudentIds, logActivity, notifyUsers } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

function revalidateAssignments(id?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/assignments");
  if (id) revalidatePath(`/assignments/${id}`);
  revalidatePath("/admin");
}

export async function saveAssignment(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireStaff();

  const id = formString(formData, "id");
  const title = formString(formData, "title");
  const description = formString(formData, "description");
  const subjectId = formString(formData, "subject_id");
  const dueInput = formString(formData, "due_date");

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "ชื่อต้องมีอย่างน้อย 3 ตัวอักษร";
  if (title.length > 160) fieldErrors.title = "ชื่อต้องไม่เกิน 160 ตัวอักษร";
  if (!subjectId) fieldErrors.subject_id = "กรุณาเลือกวิชา";
  const dueDate = parseDateTimeInput(dueInput);
  if (!dueInput || Number.isNaN(dueDate.getTime())) fieldErrors.due_date = "กรุณาเลือกวันและเวลากำหนดส่ง";
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();
  const { data: subject, error: subjectError } = await supabase
    .from("subjects")
    .select("id, name, class_id, teacher_id")
    .eq("id", subjectId)
    .maybeSingle();

  if (subjectError) return { ok: false, message: subjectError.message };
  if (!subject || !subject.class_id) {
    return { ok: false, message: "ไม่พบวิชาที่เลือก หรือวิชายังไม่ผูกกับห้องเรียน" };
  }
  if (user.role === "teacher" && subject.teacher_id !== user.id) {
    return { ok: false, message: "คุณสามารถมอบหมายงานได้เฉพาะวิชาที่คุณสอน" };
  }

  if (id) {
    const { data: existing } = await supabase
      .from("assignments")
      .select("id, created_by, class_id")
      .eq("id", id)
      .maybeSingle();
    if (!existing) return { ok: false, message: "ไม่พบงานที่ต้องการแก้ไข" };
    if (!canManageAssignment(user, existing)) return { ok: false, message: "คุณไม่มีสิทธิ์แก้ไขงานนี้" };

    const { error } = await supabase
      .from("assignments")
      .update({
        title,
        description: description || null,
        subject_id: subject.id,
        class_id: subject.class_id,
        due_date: dueDate.toISOString(),
      })
      .eq("id", id);

    if (error) return { ok: false, message: error.message };

    const studentIds = await getClassStudentIds(supabase, subject.class_id);
    await notifyUsers(supabase, studentIds, {
      title: `งานถูกแก้ไข: ${title}`,
      body: `รายละเอียดของงานวิชา${subject.name} ถูกปรับปรุง กรุณาตรวจสอบกำหนดส่งใหม่`,
      type: "assignment_updated",
      link: `/assignments/${id}`,
      entityType: "assignment",
      entityId: id,
    });
    await logActivity(supabase, user.id, "assignment.updated", "assignment", id, `แก้ไขงาน "${title}"`);
    revalidateAssignments(id);
    return { ok: true, message: "แก้ไขงานเรียบร้อยแล้ว" };
  }

  const { data: created, error } = await supabase
    .from("assignments")
    .insert({
      title,
      description: description || null,
      subject_id: subject.id,
      class_id: subject.class_id,
      created_by: user.id,
      due_date: dueDate.toISOString(),
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: error.message };

  const studentIds = await getClassStudentIds(supabase, subject.class_id);
  if (studentIds.length) {
    await supabase.from("assignment_progress").insert(
      studentIds.map((studentId) => ({ assignment_id: created.id, user_id: studentId, status: "pending" })),
    );
  }
  await notifyUsers(supabase, studentIds, {
    title: `งานใหม่: ${title}`,
    body: `วิชา${subject.name} • กำหนดส่ง ${dueDate.toLocaleString("th-TH")}`,
    type: "assignment_new",
    link: `/assignments/${created.id}`,
    entityType: "assignment",
    entityId: created.id,
    dedupeKey: `assignment_new:${created.id}`,
  });
  await logActivity(
    supabase,
    user.id,
    "assignment.created",
    "assignment",
    created.id,
    `มอบหมายงาน "${title}" ให้กับนักเรียน ${studentIds.length} คน`,
  );

  revalidateAssignments(created.id);
  return { ok: true, message: `สร้างงานและแจ้งเตือนนักเรียน ${studentIds.length} คนแล้ว` };
}

export async function deleteAssignment(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรหัสงาน" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("assignments")
    .select("id, title, created_by")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, message: "ไม่พบงานที่ต้องการลบ" };
  if (!canManageAssignment(user, existing)) return { ok: false, message: "คุณไม่มีสิทธิ์ลบงานนี้" };

  const { error } = await supabase.from("assignments").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, "assignment.deleted", "assignment", id, `ลบงาน "${existing.title}"`);
  revalidateAssignments(id);
  return { ok: true, message: "ลบงานเรียบร้อยแล้ว" };
}

export async function updateAssignmentStatus(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = formString(formData, "id");
  const status = formString(formData, "status");
  if (!id || !isAssignmentStatus(status)) return { ok: false, message: "ข้อมูลสถานะไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: assignment } = await supabase
    .from("assignments")
    .select("id, title, class_id")
    .eq("id", id)
    .maybeSingle();

  if (!assignment) return { ok: false, message: "ไม่พบงานนี้" };
  if (user.role === "student" && assignment.class_id !== user.classId) {
    return { ok: false, message: "คุณไม่มีสิทธิ์เปลี่ยนสถานะงานนี้" };
  }

  const { error } = await supabase.from("assignment_progress").upsert(
    {
      assignment_id: id,
      user_id: user.id,
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,user_id" },
  );

  if (error) return { ok: false, message: error.message };

  if (user.role === "student") {
    await logActivity(
      supabase,
      user.id,
      "assignment.status_changed",
      "assignment",
      id,
      `อัปเดตสถานะงาน "${assignment.title}"`,
    );
  }

  revalidateAssignments(id);
  return {
    ok: true,
    message:
      status === "completed"
        ? "ทำเครื่องหมายว่าเสร็จแล้ว"
        : status === "in_progress"
          ? "เปลี่ยนเป็นกำลังทำแล้ว"
          : "เปลี่ยนเป็นยังไม่เริ่มแล้ว",
  };
}

