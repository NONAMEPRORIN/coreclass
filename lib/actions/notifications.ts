"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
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
