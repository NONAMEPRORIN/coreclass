import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";

export type MemberRank = {
  id: string;
  code: string;
  name: string;
  rank_level: number;
  effective_from: string;
  class_name: string | null;
};

export type ClassmateProfile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: "admin" | "teacher" | "student";
  status: string;
  class_id: string | null;
  created_at: string;
  ranks: MemberRank[];
};

export type ClassDirectory = {
  classId: string;
  className: string;
  gradeLevel: string | null;
  classes: { id: string; name: string }[];
  homeroomTeacher: { full_name: string; avatar_url: string | null } | null;
  members: ClassmateProfile[];
  rankOptions: { id: string; name: string }[];
};

type AssignmentRow = {
  user_id: string;
  effective_from: string;
  rank: { id: string; code: string; name: string; rank_level: number } | null;
  class: { name: string } | null;
};

const ACTIVE_RANK_SELECT =
  "user_id, effective_from, rank:special_rank_definitions!special_rank_assignments_rank_id_fkey(id, code, name, rank_level), class:classes!special_rank_assignments_class_id_fkey(name)";

async function listActiveRanks(options: { userId?: string; classId?: string }) {
  const supabase = await createClient();
  let query = supabase
    .from("special_rank_assignments")
    .select(ACTIVE_RANK_SELECT)
    .is("ended_at", null)
    .order("effective_from", { ascending: false });
  if (options.userId) query = query.eq("user_id", options.userId);
  if (options.classId) query = query.eq("class_id", options.classId);

  const { data } = await query;
  return ((data ?? []) as unknown as AssignmentRow[])
    .filter((row): row is AssignmentRow & { rank: NonNullable<AssignmentRow["rank"]> } => Boolean(row.rank))
    .map((row) => ({
      user_id: row.user_id,
      rank: {
        id: row.rank.id,
        code: row.rank.code,
        name: row.rank.name,
        rank_level: row.rank.rank_level,
        effective_from: row.effective_from,
        class_name: row.class?.name ?? null,
      } satisfies MemberRank,
    }))
    .sort((a, b) => a.rank.rank_level - b.rank.rank_level);
}

/** ยศพิเศษที่ยังมีผลของผู้ใช้ (ใช้ในหน้าโปรไฟล์ส่วนตัว) */
export async function getMyRanks(userId: string): Promise<MemberRank[]> {
  return (await listActiveRanks({ userId })).map((row) => row.rank);
}

/** ยศพิเศษของผู้ใช้ภายในห้องเรียนหนึ่ง (ใช้ในหน้ารายละเอียดสมาชิก) */
export async function getMemberRanks(classId: string, userId: string): Promise<MemberRank[]> {
  return (await listActiveRanks({ classId, userId })).map((row) => row.rank);
}

async function resolveDirectoryClass(user: SessionUser, requested?: string) {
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

  const classId = requested && classes.some((room) => room.id === requested) ? requested : classes[0]?.id ?? null;
  return { classId, classes };
}

/**
 * ทำเนียบสมาชิกในห้องเรียน + ยศพิเศษที่ยังมีผล
 * ข้อมูลชื่อ/รูป/ยศ เปิดเผยต่อเพื่อนร่วมห้อง (RLS: profiles.class_id = my_class_id)
 */
export async function getClassDirectory(user: SessionUser, requested?: string): Promise<ClassDirectory | null> {
  const { classId, classes } = await resolveDirectoryClass(user, requested);
  if (!classId) return null;

  const supabase = await createClient();
  const [classResult, membersResult, rankOptionsResult, rankRows] = await Promise.all([
    supabase
      .from("classes")
      .select(
        "id, name, grade_level, homeroom_teacher:profiles!classes_homeroom_teacher_fkey(full_name, avatar_url)",
      )
      .eq("id", classId)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role, status, class_id, created_at")
      .eq("class_id", classId)
      .order("role")
      .order("full_name"),
    supabase
      .from("special_rank_definitions")
      .select("id, name, rank_level")
      .eq("is_active", true)
      .order("rank_level"),
    listActiveRanks({ classId }),
  ]);

  const classInfo = classResult.data as unknown as {
    id: string;
    name: string;
    grade_level: string | null;
    homeroom_teacher: { full_name: string; avatar_url: string | null } | null;
  } | null;
  if (!classInfo) return null;

  const ranksByUser = new Map<string, MemberRank[]>();
  rankRows.forEach((row) => {
    const list = ranksByUser.get(row.user_id) ?? [];
    list.push(row.rank);
    ranksByUser.set(row.user_id, list);
  });

  const members = ((membersResult.data ?? []) as {
    id: string;
    full_name: string;
    avatar_url: string | null;
    role: ClassmateProfile["role"];
    status: string;
    class_id: string | null;
    created_at: string;
  }[]).map<ClassmateProfile>((member) => ({
    ...member,
    ranks: ranksByUser.get(member.id) ?? [],
  }));

  return {
    classId,
    className: classInfo.name,
    gradeLevel: classInfo.grade_level,
    classes,
    homeroomTeacher: classInfo.homeroom_teacher ?? null,
    members,
    rankOptions: ((rankOptionsResult.data ?? []) as { id: string; name: string }[]).map((rank) => ({
      id: rank.id,
      name: rank.name,
    })),
  };
}

/** โปรไฟล์ที่เปิดเผยได้ของสมาชิกในห้อง (ไม่แสดงอีเมลหรือข้อมูลการเงิน) */
export async function getClassmate(memberId: string): Promise<ClassmateProfile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, role, status, class_id, created_at")
    .eq("id", memberId)
    .maybeSingle();

  if (!data) return null;
  const profile = data as Omit<ClassmateProfile, "ranks">;
  const ranks = profile.class_id ? await getMemberRanks(profile.class_id, profile.id) : [];
  return { ...profile, ranks };
}

/** ขอบเขตการเห็นโปรไฟล์: Admin ทุกห้อง · ครูเฉพาะห้องที่ปรึกษา/สอน · นักเรียนเฉพาะห้องของตน */
export async function canViewClassmate(user: SessionUser, member: ClassmateProfile) {
  if (user.role === "admin") return true;
  if (!member.class_id) return member.id === user.id;
  if (user.role === "student") return member.class_id === user.classId;

  const supabase = await createClient();
  const [homeroom, taught] = await Promise.all([
    supabase
      .from("classes")
      .select("id")
      .eq("id", member.class_id)
      .eq("homeroom_teacher_id", user.id)
      .maybeSingle(),
    supabase
      .from("subjects")
      .select("id")
      .eq("class_id", member.class_id)
      .eq("teacher_id", user.id)
      .maybeSingle(),
  ]);
  return Boolean(homeroom.data) || Boolean(taught.data);
}