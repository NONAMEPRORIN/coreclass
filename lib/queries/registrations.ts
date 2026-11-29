import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type { RegistrationRequest, RegistrationStatus } from "@/types";

export const REGISTRATION_PAGE_SIZE = 12;

export type RegistrationClassOption = {
  id: string;
  name: string;
  grade_level: string;
  room: string | null;
};

export type RegistrationListResult = {
  rows: RegistrationRequest[];
  total: number;
  page: number;
  pageCount: number;
  counts: Record<RegistrationStatus, number>;
  classes: { id: string; name: string }[];
};

export async function getRegistrationClassOptions(): Promise<RegistrationClassOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_registration_class_options");
  if (error) return [];
  return (data ?? []) as RegistrationClassOption[];
}

const REGISTRATION_SELECT = `id, profile_id, applicant_name, applicant_email, requested_class_id, requested_class_name,
  status, decided_by, decided_by_name, decided_at, rejection_reason, created_at, updated_at,
  applicant:profiles!registration_requests_profile_id_fkey (id, full_name, email, avatar_url, role, status, class_id),
  requested_class:classes!registration_requests_requested_class_id_fkey (id, name),
  reviewer:profiles!registration_requests_decided_by_fkey (id, full_name, avatar_url)`;

export async function listRegistrationRequests(
  user: SessionUser,
  options: { q?: string; status?: string; classId?: string; page?: number } = {},
): Promise<RegistrationListResult> {
  const supabase = await createClient();

  const classQuery =
    user.role === "admin"
      ? supabase.from("classes").select("id, name").order("name")
      : supabase.from("classes").select("id, name").eq("homeroom_teacher_id", user.id).order("name");

  const [{ data: requests, error }, { data: classes }] = await Promise.all([
    supabase.from("registration_requests").select(REGISTRATION_SELECT).order("created_at", { ascending: false }),
    classQuery,
  ]);

  if (error) throw new Error(error.message);

  const scoped = (requests ?? []) as unknown as RegistrationRequest[];
  const counts: Record<RegistrationStatus, number> = {
    pending: scoped.filter((row) => row.status === "pending").length,
    approved: scoped.filter((row) => row.status === "approved").length,
    rejected: scoped.filter((row) => row.status === "rejected").length,
  };

  let rows = scoped;
  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) =>
      `${row.applicant?.full_name ?? row.applicant_name} ${row.applicant?.email ?? row.applicant_email} ${
        row.requested_class?.name ?? row.requested_class_name ?? ""
      }`
        .toLowerCase()
        .includes(search),
    );
  }
  if (options.status && ["pending", "approved", "rejected"].includes(options.status)) {
    rows = rows.filter((row) => row.status === options.status);
  }
  if (options.classId) rows = rows.filter((row) => row.requested_class_id === options.classId);

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / REGISTRATION_PAGE_SIZE));
  const page = Math.min(Math.max(1, options.page ?? 1), pageCount);
  const start = (page - 1) * REGISTRATION_PAGE_SIZE;

  return {
    rows: rows.slice(start, start + REGISTRATION_PAGE_SIZE),
    total,
    page,
    pageCount,
    counts,
    classes: (classes ?? []) as { id: string; name: string }[],
  };
}

export async function getPendingRegistrationCount(user: SessionUser): Promise<number> {
  const supabase = await createClient();
  if (user.role === "admin") {
    const { count } = await supabase
      .from("registration_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    return count ?? 0;
  }
  if (user.role !== "teacher") return 0;
  const { data: classes } = await supabase.from("classes").select("id").eq("homeroom_teacher_id", user.id);
  const ids = (classes ?? []).map((room) => room.id);
  if (!ids.length) return 0;
  const { count } = await supabase
    .from("registration_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending")
    .in("requested_class_id", ids);
  return count ?? 0;
}

export type MyRegistrationRequest = Pick<
  RegistrationRequest,
  "status" | "requested_class_name" | "created_at" | "decided_at" | "rejection_reason" | "decided_by_name"
>;

export async function getMyRegistrationRequest(profileId: string): Promise<MyRegistrationRequest | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("registration_requests")
    .select("status, requested_class_name, created_at, decided_at, rejection_reason, decided_by_name")
    .eq("profile_id", profileId)
    .maybeSingle();
  return (data as MyRegistrationRequest | null) ?? null;
}
