import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type { ClassResource, ResourceCategory } from "@/types";

export const RESOURCE_PAGE_SIZE = 12;

export type ResourceListResult = {
  rows: ClassResource[];
  total: number;
  page: number;
  pageCount: number;
  counts: Record<ResourceCategory | "all", number>;
  classes: { id: string; name: string; grade_level: string }[];
  subjects: { id: string; name: string; code: string; class_id: string | null }[];
};

export async function listResources(
  user: SessionUser,
  options: { q?: string; category?: string; classId?: string; subjectId?: string; page?: number } = {},
): Promise<ResourceListResult> {
  const supabase = await createClient();
  const [{ data: classRows }, { data: subjectRows }] = await Promise.all([
    supabase.from("classes").select("id, name, grade_level").order("name"),
    supabase.from("subjects").select("id, name, code, class_id").order("name"),
  ]);

  const classes = (classRows ?? []) as { id: string; name: string; grade_level: string }[];
  const subjects = (subjectRows ?? []) as { id: string; name: string; code: string; class_id: string | null }[];

  let selectedClassId = options.classId ?? null;
  if (user.role === "student") selectedClassId = null;
  if (selectedClassId && !classes.some((room) => room.id === selectedClassId)) selectedClassId = null;

  let query = supabase
    .from("resources")
    .select(
      `id, title, description, category, class_id, subject_id, file_path, external_url, file_name, mime_type, file_size,
       created_by, created_at, updated_at,
       creator:profiles!resources_created_by_fkey (id, full_name, avatar_url),
       class:classes (id, name),
       subject:subjects (id, name, code)`,
    )
    .order("created_at", { ascending: false })
    .limit(400);

  if (selectedClassId) query = query.eq("class_id", selectedClassId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let rows = (data ?? []) as unknown as ClassResource[];
  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((resource) =>
      `${resource.title} ${resource.description ?? ""} ${resource.file_name ?? ""} ${resource.subject?.name ?? ""} ${
        resource.class?.name ?? ""
      }`
        .toLowerCase()
        .includes(search),
    );
  }
  if (options.category && ["document", "image", "link", "other"].includes(options.category)) {
    rows = rows.filter((resource) => resource.category === options.category);
  }
  if (options.subjectId) rows = rows.filter((resource) => resource.subject_id === options.subjectId);

  const counts: Record<ResourceCategory | "all", number> = {
    all: rows.length,
    document: rows.filter((resource) => resource.category === "document").length,
    image: rows.filter((resource) => resource.category === "image").length,
    link: rows.filter((resource) => resource.category === "link").length,
    other: rows.filter((resource) => resource.category === "other").length,
  };

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / RESOURCE_PAGE_SIZE));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const start = (page - 1) * RESOURCE_PAGE_SIZE;

  return {
    rows: rows.slice(start, start + RESOURCE_PAGE_SIZE),
    total,
    page,
    pageCount,
    counts,
    classes,
    subjects,
  };
}
