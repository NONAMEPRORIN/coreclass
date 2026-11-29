"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { formString, logActivity, notifyUsers, staffCanAccessClass } from "@/lib/actions/helpers";
import { isAdmin } from "@/lib/permissions";
import { isCalendarCategory } from "@/lib/validation";
import { dateKey, parseDateTimeInput } from "@/lib/utils";
import type { ActionResult, CalendarEventCategory } from "@/types";

function revalidateCalendar() {
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function saveCalendarEvent(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  const title = formString(formData, "title");
  const description = formString(formData, "description");
  const categoryValue = formString(formData, "category") || "class";
  const location = formString(formData, "location");
  const classId = formString(formData, "class_id") || null;
  const allDay = formString(formData, "all_day") === "1";
  const startsInput = formString(formData, "starts_at");
  const endsInput = formString(formData, "ends_at");

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "ชื่อกิจกรรมต้องมีอย่างน้อย 3 ตัวอักษร";
  if (title.length > 160) fieldErrors.title = "ชื่อกิจกรรมต้องไม่เกิน 160 ตัวอักษร";
  if (!isCalendarCategory(categoryValue)) fieldErrors.category = "หมวดกิจกรรมไม่ถูกต้อง";
  const startsAt = parseDateTimeInput(startsInput);
  const endsAt = parseDateTimeInput(endsInput);
  if (!startsInput || Number.isNaN(startsAt.getTime())) fieldErrors.starts_at = "กรุณาเลือกวันเวลาเริ่ม";
  if (!endsInput || Number.isNaN(endsAt.getTime())) fieldErrors.ends_at = "กรุณาเลือกวันเวลาสิ้นสุด";
  if (!Number.isNaN(startsAt.getTime()) && !Number.isNaN(endsAt.getTime()) && endsAt <= startsAt) {
    fieldErrors.ends_at = "เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม";
  }

  const category = categoryValue as CalendarEventCategory;
  if (!isAdmin(user)) {
    if (!classId) fieldErrors.class_id = "ครูผู้สอนต้องเลือกห้องเรียนสำหรับกิจกรรม";
    if (category === "school") fieldErrors.category = "เฉพาะผู้ดูแลระบบที่สร้างกิจกรรมทั้งสถานศึกษาได้";
  }
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();
  if (!isAdmin(user)) {
    if (!classId || !(await staffCanAccessClass(supabase, classId))) {
      return { ok: false, message: "คุณไม่มีสิทธิ์สร้างกิจกรรมในห้องเรียนนี้" };
    }
  }

  const payload = {
    title,
    description: description || null,
    category,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    all_day: allDay,
    location: location || null,
    class_id: classId,
  };

  if (id) {
    const { data: existing } = await supabase
      .from("calendar_events")
      .select("id, title, created_by, class_id")
      .eq("id", id)
      .maybeSingle();
    if (!existing) return { ok: false, message: "ไม่พบกิจกรรมหรือคุณไม่มีสิทธิ์แก้ไข" };
    if (!isAdmin(user) && existing.created_by !== user.id) {
      return { ok: false, message: "คุณไม่มีสิทธิ์แก้ไขกิจกรรมนี้" };
    }
    const { error } = await supabase.from("calendar_events").update(payload).eq("id", id);
    if (error) return { ok: false, message: error.message };
    await logActivity(supabase, user.id, "calendar.updated", "calendar_event", id, `แก้ไขกิจกรรม "${title}"`);
  } else {
    const { data: created, error } = await supabase
      .from("calendar_events")
      .insert({ ...payload, created_by: user.id })
      .select("id")
      .single();
    if (error) return { ok: false, message: error.message };

    let recipientQuery = supabase.from("profiles").select("id").eq("status", "active").neq("id", user.id);
    if (classId) recipientQuery = recipientQuery.eq("class_id", classId);
    const { data: recipients } = await recipientQuery;
    await notifyUsers(
      supabase,
      (recipients ?? []).map((recipient) => recipient.id),
      {
        title: `กิจกรรมใหม่: ${title}`,
        body: `${classId ? "กิจกรรมห้องเรียน" : "กิจกรรมสถานศึกษา"} • ${dateKey(startsAt.toISOString())}`,
        type: "event",
        link: `/calendar?view=agenda&date=${dateKey(startsAt.toISOString())}`,
        entityType: "calendar_event",
        entityId: created.id,
        dedupeKey: `calendar_event:${created.id}`,
      },
    );
    await logActivity(supabase, user.id, "calendar.created", "calendar_event", created.id, `สร้างกิจกรรม "${title}"`);
  }

  revalidateCalendar();
  return { ok: true, message: id ? "แก้ไขกิจกรรมแล้ว" : "สร้างกิจกรรมและแจ้งเตือนแล้ว" };
}

export async function deleteCalendarEvent(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบกิจกรรม" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("calendar_events")
    .select("id, title, created_by")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, message: "ไม่พบกิจกรรมหรือคุณไม่มีสิทธิ์" };
  if (!isAdmin(user) && existing.created_by !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์ลบกิจกรรมนี้" };
  }

  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await logActivity(supabase, user.id, "calendar.deleted", "calendar_event", id, `ลบกิจกรรม "${existing.title}"`);
  revalidateCalendar();
  return { ok: true, message: "ลบกิจกรรมแล้ว" };
}
