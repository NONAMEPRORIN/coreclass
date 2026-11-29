"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { formString, logActivity } from "@/lib/actions/helpers";
import { isCampusLocationType } from "@/lib/validation";
import type { ActionResult } from "@/types";

function optionalNumber(value: string) {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

export async function saveCampusLocation(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireAdmin();
  const id = formString(formData, "id");
  const name = formString(formData, "name").trim();
  const locationType = formString(formData, "location_type") || "other";
  const parentId = formString(formData, "parent_id") || null;
  const description = formString(formData, "description") || null;

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 120) fieldErrors.name = "ชื่อสถานที่ต้องมี 2-120 ตัวอักษร";
  if (!isCampusLocationType(locationType)) fieldErrors.location_type = "ประเภทสถานที่ไม่ถูกต้อง";
  if (parentId && parentId === id) fieldErrors.parent_id = "ไม่สามารถเลือกสถานที่นี้เป็นสถานที่แม่ได้";
  if (Object.keys(fieldErrors).length) return { ok: false, message: "กรุณาตรวจสอบข้อมูล", fieldErrors };

  const supabase = await createClient();
  const payload = {
    name,
    location_type: locationType,
    building_no: optionalNumber(formString(formData, "building_no")),
    floor_no: optionalNumber(formString(formData, "floor_no")),
    room_no: optionalNumber(formString(formData, "room_no")),
    parent_id: parentId,
    description,
    is_active: formString(formData, "is_active") === "on",
    updated_at: new Date().toISOString(),
  };

  const { error } = id
    ? await supabase.from("campus_locations").update(payload).eq("id", id)
    : await supabase.from("campus_locations").insert(payload);
  if (error) return { ok: false, message: error.code === "23505" ? "มีสถานที่ชื่อนี้อยู่แล้ว" : error.message };

  await logActivity(supabase, user.id, id ? "campus_location.updated" : "campus_location.created", "campus_location", id || null, name);
  revalidatePath("/admin/campus-settings");
  revalidatePath("/campus-locations");
  revalidatePath("/lost-found");
  revalidatePath("/campus-report");
  return { ok: true, message: id ? "บันทึกสถานที่เรียบร้อยแล้ว" : "เพิ่มสถานที่เรียบร้อยแล้ว" };
}

export async function deleteCampusLocation(formData: FormData): Promise<ActionResult> {
  const user = await requireAdmin();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบสถานที่" };
  const supabase = await createClient();
  const { error } = await supabase.from("campus_locations").update({ is_active: false, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  await logActivity(supabase, user.id, "campus_location.archived", "campus_location", id, "ปิดใช้งานสถานที่");
  revalidatePath("/admin/campus-settings");
  revalidatePath("/campus-locations");
  return { ok: true, message: "ปิดใช้งานสถานที่เรียบร้อยแล้ว" };
}

export async function saveFacilityBookingSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireAdmin();
  const enabled = formString(formData, "enabled") === "on";
  const url = formString(formData, "url").trim();
  const description = formString(formData, "description").trim();

  if (url) {
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("bad");
    } catch {
      return { ok: false, message: "ลิงก์จองสถานที่ต้องขึ้นต้นด้วย http:// หรือ https://" };
    }
  }
  if (enabled && !url) return { ok: false, message: "กรุณาระบุลิงก์ระบบจองก่อนเปิดใช้งาน" };

  const supabase = await createClient();
  const { error } = await supabase.from("app_settings").upsert(
    [
      { key: "facility_booking_enabled", value: enabled ? "true" : "false", updated_by: user.id, updated_at: new Date().toISOString() },
      { key: "facility_booking_url", value: url, updated_by: user.id, updated_at: new Date().toISOString() },
      { key: "facility_booking_description", value: description, updated_by: user.id, updated_at: new Date().toISOString() },
    ],
    { onConflict: "key" },
  );
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, "settings.facility_booking", "app_setting", null, enabled ? "เปิดใช้งาน" : "ปิดใช้งาน");
  revalidatePath("/admin/campus-settings");
  revalidatePath("/facility-booking");
  revalidatePath("/dashboard");
  return { ok: true, message: "บันทึกการตั้งค่าการจองสถานที่เรียบร้อยแล้ว" };
}