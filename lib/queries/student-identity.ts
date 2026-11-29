import { createClient } from "@/lib/supabase/server";

export async function getMyStudentIdentity(profileId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("student_identities").select("*").eq("profile_id", profileId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data ?? null) as Record<string, unknown> | null;
}

export async function listStaffPermissions(profileId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("staff_permissions").select("*").eq("profile_id", profileId);
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; profile_id: string; permission: string; granted_by: string | null; created_at: string }[];
}

export async function listPermissionedStaff() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_permissions")
    .select("id, profile_id, permission, granted_by, created_at, profile:profiles!staff_permissions_profile_id_fkey (id, full_name, role, avatar_url)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as {
    id: string;
    profile_id: string;
    permission: string;
    granted_by: string | null;
    created_at: string;
    profile: { id: string; full_name: string; role: string; avatar_url: string | null } | null;
  }[];
}

export async function listPermissionCandidates() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, avatar_url, status")
    .in("role", ["teacher", "school_staff"])
    .eq("status", "active")
    .order("full_name");
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; full_name: string; email: string; role: string; avatar_url: string | null; status: string }[];
}