export type SpecialRankDefinition = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  rank_level: number;
  max_holders: number | null;
  is_active: boolean;
  is_system: boolean;
  created_at: string;
  updated_at: string;
  /** จำนวนผู้ดำรงตำแหน่งปัจจุบัน (คำนวณจาก assignment ที่ยังไม่สิ้นสุด) */
  holders: number;
};

export type RankAssignment = {
  id: string;
  class_id: string;
  user_id: string;
  rank_id: string;
  appointed_by: string | null;
  approved_by: string | null;
  reason: string;
  effective_from: string;
  appointed_at: string;
  ended_on: string | null;
  ended_at: string | null;
  ended_by: string | null;
  end_reason: string | null;
  rank: { id: string; code: string; name: string; rank_level: number } | null;
  user: { id: string; full_name: string; avatar_url: string | null; role: string } | null;
  appointer: { full_name: string } | null;
  ender: { full_name: string } | null;
};

export type RankMember = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: "admin" | "teacher" | "student";
  status: string;
  created_at: string;
  ranks: { id: string; assignment_id: string; code: string; name: string; rank_level: number; effective_from: string }[];
  /** ระดับอำนาจต่ำสุด (เลขน้อย = สูงกว่า), 100 = ไม่มีตำแหน่ง */
  level: number;
};

export type RankContextInfo = {
  classId: string | null;
  classes: { id: string; name: string }[];
  actorLevel: number;
  canManage: boolean;
  isAdmin: boolean;
  isStaff: boolean;
};

export type SystemRoleChange = {
  id: string;
  user_id: string;
  actor_id: string | null;
  old_role: "admin" | "teacher" | "student";
  new_role: "admin" | "teacher" | "student";
  reason: string | null;
  created_at: string;
  user: { full_name: string } | null;
  actor: { full_name: string } | null;
};

export type RankPageData = {
  members: RankMember[];
  current: RankAssignment[];
  history: RankAssignment[];
  definitions: SpecialRankDefinition[];
};
