import type { SupabaseClient } from "@supabase/supabase-js";
import type { NotificationType } from "@/types";

export async function logActivity(
  supabase: SupabaseClient,
  actorId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
) {
  const { error } = await supabase.from("activity_logs").insert({
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
  });
  if (error) console.error("activity log failed", error.message);
}

export async function notifyUsers(
  supabase: SupabaseClient,
  userIds: string[],
  payload: {
    title: string;
    body?: string;
    type: NotificationType;
    link?: string;
    entityType?: string;
    entityId?: string;
    dedupeKey?: string;
  },
) {
  if (!userIds.length) return;
  const rows = userIds.map((userId) => ({
    user_id: userId,
    title: payload.title,
    body: payload.body ?? null,
    type: payload.type,
    link: payload.link ?? null,
    entity_type: payload.entityType ?? null,
    entity_id: payload.entityId ?? null,
    dedupe_key: payload.dedupeKey ?? null,
  }));
  const { error } = await supabase.from("notifications").insert(rows);
  if (error) console.error("notification insert failed", error.message);
}

export async function getClassStudentIds(supabase: SupabaseClient, classId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("class_id", classId)
    .eq("role", "student")
    .eq("status", "active");
  return (data ?? []).map((row) => row.id);
}

export function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}
