"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/auth";
import { formString } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

function revalidateNotifications() {
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
}

export async function markNotificationRead(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรายการแจ้งเตือน" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: error.message };
  revalidateNotifications();
  return { ok: true, message: "อ่านแล้ว" };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);

  if (error) return { ok: false, message: error.message };
  revalidateNotifications();
  return { ok: true, message: "อ่านการแจ้งเตือนทั้งหมดแล้ว" };
}

export async function deleteNotification(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรายการแจ้งเตือน" };

  const supabase = await createClient();
  const { error } = await supabase.from("notifications").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, message: error.message };
  revalidateNotifications();
  return { ok: true, message: "ลบการแจ้งเตือนแล้ว" };
}

export async function sendAnnouncement(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const title = formString(formData, "title");
  const body = formString(formData, "body");
  const audience = formString(formData, "audience") || "all";
  const link = formString(formData, "link") || "/dashboard";

  if (title.length < 3) return { ok: false, message: "หัวข้อประกาศต้องมีอย่างน้อย 3 ตัวอักษร" };
  if (!body) return { ok: false, message: "กรุณากรอกรายละเอียดประกาศ" };

  const supabase = await createClient();
  let query = supabase.from("profiles").select("id").eq("status", "active");
  if (audience === "students") query = query.eq("role", "student");
  if (audience === "teachers") query = query.eq("role", "teacher");

  const { data: recipients, error: recipientError } = await query;
  if (recipientError) return { ok: false, message: recipientError.message };
  if (!recipients?.length) return { ok: false, message: "ไม่พบผู้รับตามเงื่อนไขที่เลือก" };

  const { error } = await supabase.from("notifications").insert(
    recipients.map((recipient) => ({
      user_id: recipient.id,
      title,
      body,
      type: "announcement" as const,
      link: link.startsWith("/") ? link : "/dashboard",
    })),
  );
  if (error) return { ok: false, message: error.message };

  await supabase.from("activity_logs").insert({
    actor_id: admin.id,
    action: "announcement.sent",
    entity_type: "notification",
    summary: `ส่งประกาศ "${title}" ให้ผู้ใช้ ${recipients.length} คน`,
  });

  revalidateNotifications();
  revalidatePath("/admin");
  return { ok: true, message: `ส่งประกาศถึงผู้ใช้ ${recipients.length} คนแล้ว` };
}
