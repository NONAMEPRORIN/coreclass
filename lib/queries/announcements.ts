import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/permissions";
import type { Announcement, AnnouncementStatus } from "@/types";
import type { SessionUser } from "@/lib/auth";

export const ANNOUNCEMENT_PAGE_SIZE = 8;

const ANNOUNCEMENT_SELECT = `
  id, title, summary, body, cover_url, category, priority, status,
  publish_at, expires_at, class_id, created_by, created_at, updated_at,
  author:profiles!announcements_created_by_fkey (id, full_name, avatar_url, role),
  class:classes (id, name)
`;

function publishedCutoff() {
  const now = new Date().toISOString();
  return {
    now,
    expiryFilter: `expires_at.is.null,expires_at.gt.${now}`,
  };
}

/** Published, not-yet-expired announcements for the signed-in user's scope (RLS enforced). */
export async function getPublishedAnnouncements(limit = 6): Promise<Announcement[]> {
  const supabase = await createClient();
  const { now, expiryFilter } = publishedCutoff();
  const { data, error } = await supabase
    .from("announcements")
    .select(ANNOUNCEMENT_SELECT)
    .eq("status", "published")
    .lte("publish_at", now)
    .or(expiryFilter)
    .order("priority", { ascending: false })
    .order("publish_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Announcement[];
}

export async function getDashboardAnnouncements(limit = 6) {
  return getPublishedAnnouncements(limit);
}

export type AnnouncementListResult = {
  rows: Announcement[];
  total: number;
  page: number;
  pageCount: number;
  counts: Record<AnnouncementStatus, number>;
};

export async function listAnnouncements(
  user: SessionUser,
  options: { q?: string; status?: string; page?: number } = {},
): Promise<AnnouncementListResult> {
  const supabase = await createClient();
  const { now, expiryFilter } = publishedCutoff();

  let query = supabase.from("announcements").select(ANNOUNCEMENT_SELECT);
  if (user.role === "student") {
    query = query
      .eq("status", "published")
      .lte("publish_at", now)
      .or(expiryFilter)
      .order("priority", { ascending: false })
      .order("publish_at", { ascending: false });
  } else {
    query = query.order("updated_at", { ascending: false });
  }

  const { data, error } = await query.limit(200);
  if (error) throw new Error(error.message);

  let rows = (data ?? []) as unknown as Announcement[];

  const counts: Record<AnnouncementStatus, number> = {
    draft: rows.filter((row) => row.status === "draft").length,
    published: rows.filter((row) => row.status === "published").length,
    archived: rows.filter((row) => row.status === "archived").length,
  };

  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) =>
      `${row.title} ${row.summary ?? ""} ${row.body}`.toLowerCase().includes(search),
    );
  }

  if (options.status && ["draft", "published", "archived"].includes(options.status)) {
    rows = rows.filter((row) => row.status === options.status);
  }

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / ANNOUNCEMENT_PAGE_SIZE));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const start = (page - 1) * ANNOUNCEMENT_PAGE_SIZE;

  return {
    rows: rows.slice(start, start + ANNOUNCEMENT_PAGE_SIZE),
    total,
    page,
    pageCount,
    counts,
  };
}

export async function getAnnouncementClassOptions(user: SessionUser) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("id, name, homeroom_teacher_id")
    .order("name");

  if (error) throw new Error(error.message);

  const classes = (data ?? []) as { id: string; name: string; homeroom_teacher_id: string | null }[];
  if (isAdmin(user)) return classes.map(({ id, name }) => ({ id, name }));

  const { data: subjects } = await supabase
    .from("subjects")
    .select("class_id")
    .eq("teacher_id", user.id);

  const accessible = new Set(
    classes.filter((room) => room.homeroom_teacher_id === user.id).map((room) => room.id),
  );
  (subjects ?? []).forEach((subject) => {
    if (subject.class_id) accessible.add(subject.class_id);
  });

  return classes.filter((room) => accessible.has(room.id)).map(({ id, name }) => ({ id, name }));
}

export async function getAnnouncementById(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .select(ANNOUNCEMENT_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data ?? null) as unknown as Announcement | null;
}
