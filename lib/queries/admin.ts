import { createClient } from "@/lib/supabase/server";
import type { ActivityLog } from "@/types";
import { addDaysToKey, isValidDateKey } from "@/lib/utils";

export const ACTIVITY_PAGE_SIZE = 15;

export async function listActivity(
  options: { q?: string; action?: string; entity?: string; category?: string; from?: string; to?: string; page?: number } = {},
) {
  const supabase = await createClient();
  let query = supabase
    .from("activity_logs")
    .select(
      `id, actor_id, action, entity_type, entity_id, summary, created_at,
       actor:profiles!activity_logs_actor_id_fkey (id, full_name, avatar_url, role)`,
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (isValidDateKey(options.from)) query = query.gte("created_at", new Date(`${options.from}T00:00:00+07:00`).toISOString());
  if (isValidDateKey(options.to)) query = query.lt("created_at", new Date(`${addDaysToKey(options.to, 1)}T00:00:00+07:00`).toISOString());

  const { data, error } = await query;

  if (error) throw new Error(error.message);

  type Row = ActivityLog & {
    actor: { id: string; full_name: string; avatar_url: string | null; role: string } | null;
  };

  let rows = (data ?? []) as unknown as Row[];
  const actions = Array.from(new Set(rows.map((row) => row.action))).sort();
  const entities = Array.from(new Set(rows.map((row) => row.entity_type))).sort();
  const categories = Array.from(new Set(rows.map((row) => row.action.split(".")[0]))).sort();

  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) =>
      `${row.summary} ${row.action} ${row.actor?.full_name ?? ""}`.toLowerCase().includes(search),
    );
  }
  if (options.action) rows = rows.filter((row) => row.action === options.action);
  if (options.entity) rows = rows.filter((row) => row.entity_type === options.entity);
  if (options.category) rows = rows.filter((row) => row.action.split(".")[0] === options.category);

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / ACTIVITY_PAGE_SIZE));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const start = (page - 1) * ACTIVITY_PAGE_SIZE;

  return { rows: rows.slice(start, start + ACTIVITY_PAGE_SIZE), total, page, pageCount, actions, entities, categories };
}

export async function getAdminStats() {
  const supabase = await createClient();
  const [profiles, classes, subjects, assignments, notifications] = await Promise.all([
    supabase.from("profiles").select("role, status"),
    supabase.from("classes").select("id", { count: "exact", head: true }),
    supabase.from("subjects").select("id", { count: "exact", head: true }),
    supabase.from("assignments").select("id", { count: "exact", head: true }),
    supabase.from("notifications").select("id", { count: "exact", head: true }),
  ]);

  return {
    members: profiles.data?.length ?? 0,
    activeMembers: (profiles.data ?? []).filter((profile) => profile.status === "active").length,
    classes: classes.count ?? 0,
    subjects: subjects.count ?? 0,
    assignments: assignments.count ?? 0,
    notifications: notifications.count ?? 0,
  };
}
