import { createClient } from "@/lib/supabase/server";
import type { Notification, NotificationType } from "@/types";

export const NOTIFICATION_PAGE_SIZE = 12;

export async function getUnreadNotificationCount(userId: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

export async function getNotifications(
  userId: string,
  options: { unreadOnly?: boolean; type?: string; page?: number } = {},
) {
  const supabase = await createClient();

  let query = supabase
    .from("notifications")
    .select("id, user_id, title, body, type, link, entity_type, entity_id, read_at, created_at", {
      count: "exact",
    })
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (options.unreadOnly) query = query.is("read_at", null);
  if (options.type) query = query.eq("type", options.type as NotificationType);

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  const all = (data ?? []) as Notification[];
  const total = count ?? all.length;
  const pageCount = Math.max(1, Math.ceil(total / NOTIFICATION_PAGE_SIZE));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const start = (page - 1) * NOTIFICATION_PAGE_SIZE;

  const { count: unread } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);

  return {
    rows: all.slice(start, start + NOTIFICATION_PAGE_SIZE),
    total,
    page,
    pageCount,
    unread: unread ?? 0,
  };
}

export async function getRecentNotifications(userId: string, limit = 5) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, title, body, type, link, read_at, created_at, user_id, entity_type, entity_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as Notification[];
}

/** Idempotently creates "due soon" notifications for the signed-in student. */
export async function syncDueSoonNotifications() {
  const supabase = await createClient();
  await supabase.rpc("sync_due_soon_notifications");
}
