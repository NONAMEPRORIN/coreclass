"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { imageFile, uploadCampusImage } from "@/lib/actions/media";
import { formString, logActivity, notifyUsers } from "@/lib/actions/helpers";
import { isVolunteerEventStatus } from "@/lib/validation";
import { parseDateTimeInput } from "@/lib/utils";
import type { ActionResult } from "@/types";

function revalidateVolunteer() {
  revalidatePath("/volunteer");
  revalidatePath("/dashboard");
}

function canManage(user: Awaited<ReturnType<typeof requireUser>>) {
  return hasPermission(user, "volunteer_events.manage") || user.role === "teacher";
}

export async function saveVolunteerEvent(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!canManage(user)) return { ok: false, message: "คุณไม่มีสิทธิ์จัดการกิจกรรมอาสา" };

  const id = formString(formData, "id");
  const title = formString(formData, "title");
  const description = formString(formData, "description");
  const eventType = formString(formData, "event_type") || "internal";
  const status = formString(formData, "status") || "draft";
  const locationId = formString(formData, "location_id") || null;
  const locationText = formString(formData, "location_text") || null;
  const startsAtRaw = formString(formData, "starts_at");
  const endsAtRaw = formString(formData, "ends_at");
  const capacityRaw = formString(formData, "capacity");
  const sourceUrl = formString(formData, "source_url") || null;
  const organizer = formString(formData, "organizer") || null;

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3 || title.length > 180) fieldErrors.title = "ชื่อกิจกรรมต้องมี 3-180 ตัวอักษร";
  if (description.length < 5 || description.length > 4000) fieldErrors.description = "รายละเอียดต้องมี 5-4,000 ตัวอักษร";
  if (eventType !== "internal" && eventType !== "external") fieldErrors.event_type = "ประเภทกิจกรรมไม่ถูกต้อง";
  if (!isVolunteerEventStatus(status)) fieldErrors.status = "สถานะไม่ถูกต้อง";
  if (eventType === "internal" && !startsAtRaw) fieldErrors.starts_at = "กรุณาระบุวันเวลาเริ่มกิจกรรม";
  if (eventType === "external") {
    if (!sourceUrl) fieldErrors.source_url = "กรุณาระบุลิงก์แหล่งข้อมูล";
    else {
      try {
        const parsed = new URL(sourceUrl);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("bad");
      } catch {
        fieldErrors.source_url = "ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://";
      }
    }
  }
  const capacity = capacityRaw ? Number(capacityRaw) : null;
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) fieldErrors.capacity = "จำนวนรับสมัครต้องมากกว่า 0";
  if (startsAtRaw && endsAtRaw && parseDateTimeInput(startsAtRaw) > parseDateTimeInput(endsAtRaw)) {
    fieldErrors.ends_at = "เวลาสิ้นสุดต้องหลังเวลาเริ่ม";
  }
  if (Object.keys(fieldErrors).length) return { ok: false, message: "กรุณาตรวจสอบข้อมูล", fieldErrors };

  const supabase = await createClient();
  const upload = await uploadCampusImage(supabase, user.id, "volunteer", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  let shouldNotify = status === "published";
  if (id) {
    const { data: existing } = await supabase.from("volunteer_events").select("id, status").eq("id", id).maybeSingle();
    if (!existing) return { ok: false, message: "ไม่พบกิจกรรมอาสา" };
    shouldNotify = status === "published" && existing.status !== "published";
  }

  const payload: Record<string, unknown> = {
    title,
    description,
    event_type: eventType,
    status,
    location_id: locationId,
    location_text: locationText,
    starts_at: eventType === "internal" && startsAtRaw ? parseDateTimeInput(startsAtRaw).toISOString() : null,
    ends_at: endsAtRaw ? parseDateTimeInput(endsAtRaw).toISOString() : null,
    capacity,
    source_url: eventType === "external" ? sourceUrl : null,
    organizer,
  };
  if (upload?.ok) payload.cover_path = upload.path;

  let eventId = id;
  if (id) {
    const { error } = await supabase.from("volunteer_events").update(payload).eq("id", id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { data, error } = await supabase
      .from("volunteer_events")
      .insert({ ...payload, created_by: user.id })
      .select("id")
      .single();
    if (error) return { ok: false, message: error.message };
    eventId = data.id;
  }

  if (shouldNotify) {
    const { data: students } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "student")
      .eq("status", "active");
    await notifyUsers(
      supabase,
      (students ?? []).map((row) => row.id),
      {
        title: "กิจกรรมอาสาใหม่",
        body: title,
        type: "volunteer",
        link: "/volunteer",
        entityType: "volunteer_event",
        entityId: eventId,
      },
    );
  }

  await logActivity(supabase, user.id, id ? "volunteer.updated" : "volunteer.created", "volunteer_event", eventId, title);
  revalidateVolunteer();
  return { ok: true, message: "บันทึกกิจกรรมอาสาเรียบร้อยแล้ว" };
}

export async function registerForVolunteerEvent(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, message: "กิจกรรมนี้เปิดรับสมัครสำหรับนักเรียนเท่านั้น" };
  const eventId = formString(formData, "event_id");
  if (!eventId) return { ok: false, message: "ไม่พบกิจกรรม" };

  const supabase = await createClient();
  const { data: event } = await supabase
    .from("volunteer_events")
    .select("id, status, title, created_by, capacity, event_type")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) return { ok: false, message: "ไม่พบกิจกรรมหรือกิจกรรมยังไม่เผยแพร่" };
  if (event.status !== "published") return { ok: false, message: "กิจกรรมนี้ไม่เปิดรับสมัครแล้ว" };
  if (event.event_type === "external") return { ok: false, message: "กิจกรรมภายนอกให้ติดตามรายละเอียดจากลิงก์ต้นทาง" };

  const { data: existing } = await supabase
    .from("volunteer_registrations")
    .select("event_id, status")
    .eq("event_id", eventId)
    .eq("student_id", user.id)
    .maybeSingle();
  if (existing?.status === "registered") return { ok: false, message: "คุณลงทะเบียนกิจกรรมนี้แล้ว" };

  const { error } = existing
    ? await supabase
        .from("volunteer_registrations")
        .update({ status: "registered", updated_at: new Date().toISOString() })
        .eq("event_id", eventId)
        .eq("student_id", user.id)
    : await supabase.from("volunteer_registrations").insert({ event_id: eventId, student_id: user.id, status: "registered" });
  if (error) return { ok: false, message: error.message };

  await notifyUsers(supabase, [event.created_by], {
    title: "มีผู้สมัครกิจกรรมอาสา",
    body: `${user.fullName} ลงทะเบียน "${event.title}"`,
    type: "volunteer",
    link: "/volunteer",
    entityType: "volunteer_event",
    entityId: eventId,
  });
  revalidateVolunteer();
  return { ok: true, message: "ลงทะเบียนกิจกรรมอาสาเรียบร้อยแล้ว" };
}

export async function cancelVolunteerRegistration(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const eventId = formString(formData, "event_id");
  if (!eventId) return { ok: false, message: "ไม่พบกิจกรรม" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("volunteer_registrations")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("event_id", eventId)
    .eq("student_id", user.id);
  if (error) return { ok: false, message: error.message };
  revalidateVolunteer();
  return { ok: true, message: "ยกเลิกการลงทะเบียนแล้ว" };
}