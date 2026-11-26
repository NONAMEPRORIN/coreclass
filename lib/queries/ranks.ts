import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type {
  RankAssignment,
  RankContextInfo,
  RankMember,
  RankPageData,
  SpecialRankDefinition,
  SystemRoleChange,
} from "@/types/ranks";

/** ระดับอำนาจที่ใช้แสดงผล (เลขน้อย = สูงกว่า) */
export const RANK_LEVEL_META: Record<number, string> = {
  1: "ผู้ดูแลระบบ",
  2: "ครูที่ปรึกษา",
  3: "หัวหน้าห้อง",
};

export function rankLevelLabel(level: number) {
  if (level <= 0 || level >= 100) return "สมาชิกทั่วไป";
  return RANK_LEVEL_META[level] ?? `ตำแหน่งระดับ ${level}`;
}

const NONE_LEVEL = 100;

/**
 * ห้องเรียนที่ผู้ใช้จัดการตำแหน่งได้
 * - Admin: ทุกห้อง
 * - Teacher: เฉพาะห้องที่ตนเป็นครูที่ปรึกษา (สิทธิ์แต่งตั้งตาม Rank Hierarchy)
 * - Student: เฉพาะห้องของตนเอง และต้องดำรงตำแหน่งหัวหน้าห้องจึงจัดการได้
 */
export async function resolveRankContext(user: SessionUser, requested?: string): Promise<RankContextInfo> {
  const supabase = await createClient();
  let classes: { id: string; name: string }[] = [];

  if (user.role === "admin") {
    const { data } = await supabase.from("classes").select("id, name").order("name");
    classes = (data ?? []) as { id: string; name: string }[];
  } else if (user.role === "teacher") {
    const { data } = await supabase
      .from("classes")
      .select("id, name")
      .eq("homeroom_teacher_id", user.id)
      .order("name");
    classes = (data ?? []) as { id: string; name: string }[];
  } else if (user.classId) {
    const { data } = await supabase.from("classes").select("id, name").eq("id", user.classId);
    classes = (data ?? []) as { id: string; name: string }[];
  }

  const classId =
    requested && classes.some((room) => room.id === requested) ? requested : classes[0]?.id ?? null;

  let actorLevel = NONE_LEVEL;
  if (classId) {
    const { data } = await supabase.rpc("rank_level_of", { p_user: user.id, p_class: classId });
    if (typeof data === "number") actorLevel = data;
  }

  return {
    classId,
    classes,
    actorLevel,
    canManage: actorLevel <= 3,
    isAdmin: user.role === "admin",
    isStaff: user.role !== "student",
  };
}

/** ใช้ตัดสินการแสดงเมนูเท่านั้น — การบังคับใช้จริงอยู่ที่ RPC/RLS */
export async function isRankManager(user: SessionUser) {
  if (user.role !== "student") return true;
  if (!user.classId) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("special_rank_my_level", { p_class: user.classId });
  return typeof data === "number" && data <= 3;
}

type AssignmentRow = Omit<RankAssignment, "rank" | "user" | "appointer" | "ender"> & {
  rank: RankAssignment["rank"] | RankAssignment["rank"][];
  user: RankAssignment["user"] | RankAssignment["user"][];
  appointer: { full_name: string } | { full_name: string }[] | null;
  ender: { full_name: string } | { full_name: string }[] | null;
};

function one<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function getRankPageData(classId: string): Promise<RankPageData> {
  const supabase = await createClient();

  const [definitionsResult, assignmentsResult, membersResult] = await Promise.all([
    supabase.from("special_rank_definitions").select("*").order("rank_level").order("name"),
    supabase
      .from("special_rank_assignments")
      .select(
        "id, class_id, user_id, rank_id, appointed_by, approved_by, reason, effective_from, appointed_at, ended_on, ended_at, ended_by, end_reason," +
          " rank:special_rank_definitions!special_rank_assignments_rank_id_fkey(id, code, name, rank_level)," +
          " user:profiles!special_rank_assignments_user_id_fkey(id, full_name, avatar_url, role)," +
          " appointer:profiles!special_rank_assignments_appointed_by_fkey(full_name)," +
          " ender:profiles!special_rank_assignments_ended_by_fkey(full_name)",
      )
      .eq("class_id", classId)
      .order("appointed_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role, status, created_at")
      .eq("class_id", classId)
      .order("full_name"),
  ]);

  const definitions: SpecialRankDefinition[] = (definitionsResult.data ?? []).map((row) => ({
    ...(row as Omit<SpecialRankDefinition, "holders">),
    holders: 0,
  }));

  const assignmentRows = (assignmentsResult.data ?? []) as unknown as AssignmentRow[];
  const assignments: RankAssignment[] = assignmentRows.map((row) => ({
    ...row,
    rank: one(row.rank),
    user: one(row.user),
    appointer: one(row.appointer),
    ender: one(row.ender),
  }));

  const current = assignments.filter((row) => row.ended_at === null);
  const history = assignments.filter((row) => row.ended_at !== null);

  const holders = new Map<string, number>();
  current.forEach((row) => {
    holders.set(row.rank_id, (holders.get(row.rank_id) ?? 0) + 1);
  });
  definitions.forEach((definition) => {
    definition.holders = holders.get(definition.id) ?? 0;
  });

  const members: RankMember[] = (
    (membersResult.data ?? []) as {
      id: string;
      full_name: string;
      avatar_url: string | null;
      role: RankMember["role"];
      status: string;
      created_at: string;
    }[]
  ).map((profile) => {
    const ranks = current
      .filter((row) => row.user_id === profile.id && row.rank)
      .map((row) => ({
        id: row.rank_id,
        assignment_id: row.id,
        code: row.rank!.code,
        name: row.rank!.name,
        rank_level: row.rank!.rank_level,
        effective_from: row.effective_from,
      }));
    const level =
      profile.role === "admin" ? 1 : profile.role === "teacher" ? 2 : ranks.length ? Math.min(...ranks.map((rank) => rank.rank_level)) : NONE_LEVEL;
    return { ...profile, ranks, level };
  });

  return { members, current, history, definitions };
}

export type StaffMember = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: "admin" | "teacher";
  status: string;
  created_at: string;
};

/** ผู้ดูแลระบบและครู (รวมคนที่อยู่นอกห้องเรียน) — ใช้เฉพาะหน้าจอ Admin */
export async function getStaffMembers(): Promise<StaffMember[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, role, status, created_at")
    .in("role", ["admin", "teacher"])
    .order("role")
    .order("full_name");
  return (data ?? []) as StaffMember[];
}

type RoleChangeRow = Omit<SystemRoleChange, "user" | "actor"> & {
  user: { full_name: string } | { full_name: string }[] | null;
  actor: { full_name: string } | { full_name: string }[] | null;
};

/** ประวัติเปลี่ยน System Role — RLS อนุญาตเฉพาะ Admin และเจ้าของบัญชี */
export async function getSystemRoleChanges(limit = 15): Promise<SystemRoleChange[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("system_role_changes")
    .select(
      "id, user_id, actor_id, old_role, new_role, reason, created_at," +
        " user:profiles!system_role_changes_user_id_fkey(full_name)," +
        " actor:profiles!system_role_changes_actor_id_fkey(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  return ((data ?? []) as unknown as RoleChangeRow[]).map((row) => ({
    ...row,
    user: one(row.user),
    actor: one(row.actor),
  }));
}
