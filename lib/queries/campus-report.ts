import { createClient } from "@/lib/supabase/server";
import type { CampusReport } from "@/types";

const REPORT_SELECT = `id, ticket_no, reporter_id, title, description, category, location_id, priority, status,
  assigned_to, image_path, resolution_note, resolution_image_path, closed_at, created_at, updated_at,
  reporter:profiles!campus_reports_reporter_id_fkey (id, full_name, avatar_url),
  location:campus_locations (id, name),
  assignee:profiles!campus_reports_assigned_to_fkey (id, full_name, avatar_url),
  updates:campus_report_updates (id, report_id, author_id, status_from, status_to, note, image_path, is_internal, created_at,
    author:profiles!campus_report_updates_author_id_fkey (id, full_name, avatar_url))`;

export async function listCampusReportAssignees() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .in("role", ["teacher", "school_staff"])
    .eq("status", "active")
    .order("full_name");
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; full_name: string; role: string }[];
}

export async function listCampusReports(options: { status?: string; category?: string; q?: string } = {}) {
  const supabase = await createClient();
  let query = supabase.from("campus_reports").select(REPORT_SELECT).order("created_at", { ascending: false }).limit(200);
  if (options.status) query = query.eq("status", options.status);
  if (options.category) query = query.eq("category", options.category);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let rows = (data ?? []) as unknown as CampusReport[];
  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((report) =>
      `${report.ticket_no} ${report.title} ${report.description} ${report.location?.name ?? ""}`
        .toLowerCase()
        .includes(search),
    );
  }
  return rows.map((report) => ({
    ...report,
    updates: [...(report.updates ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));
}