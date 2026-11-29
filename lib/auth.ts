import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  status: "pending" | "active" | "inactive";
  classId: string | null;
  className: string | null;
  gradeLevel: string | null;
  studentId: string | null;
  permissions: string[];
};

/**
 * Data Access Layer entry point. Always read the user through this helper so
 * authorization can never rely on client-provided values.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, avatar_url, role, status, class_id, classes:class_id (name, grade_level)",
    )
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  const classInfo = profile.classes as unknown as { name: string; grade_level: string } | null;

  const [{ data: identity }, { data: permissionRows }] = await Promise.all([
    supabase.from("student_identities").select("student_id").eq("profile_id", user.id).maybeSingle(),
    supabase.from("staff_permissions").select("permission").eq("profile_id", user.id),
  ]);

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    avatarUrl: profile.avatar_url,
    role: profile.role as UserRole,
    status: profile.status as "pending" | "active" | "inactive",
    classId: profile.class_id,
    className: classInfo?.name ?? null,
    gradeLevel: classInfo?.grade_level ?? null,
    studentId: (identity as { student_id?: string } | null)?.student_id ?? null,
    permissions: (permissionRows ?? []).map((row) => row.permission as string),
  };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "active") redirect("/pending");
  return user;
}

export async function requireRole(roles: UserRole[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard?error=forbidden");
  return user;
}

export async function requireStaff(): Promise<SessionUser> {
  return requireRole(["admin", "teacher"]);
}

export async function requireSchoolStaff(): Promise<SessionUser> {
  return requireRole(["admin", "teacher", "school_staff"]);
}

export async function requireStudent(): Promise<SessionUser> {
  return requireRole(["student"]);
}

export async function requireAdmin(): Promise<SessionUser> {
  return requireRole(["admin"]);
}
