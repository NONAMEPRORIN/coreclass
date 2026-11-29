"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/auth";
import { formString } from "@/lib/actions/helpers";
import { isRole, messageFromError } from "@/lib/validation";
import type { ActionResult } from "@/types";

type RankClient = Awaited<ReturnType<typeof createClient>>;
type RpcResult = { error: { message: string } | null };

const ROLE_LABEL = {
  admin: "ผู้ดูแลระบบ",
  teacher: "ครูผู้สอน",
  student: "นักเรียน",
  school_staff: "เจ้าหน้าที่โรงเรียน",
  canteen_vendor: "ผู้ค้าโรงอาหาร",
} as const;

function revalidateRanks() {
  [
    "/admin/ranks",
    "/admin",
    "/members",
    "/classes",
    "/classmates",
    "/treasury",
    "/treasury/officers",
    "/financial-ledger",
    "/profile",
    "/dashboard",
  ].forEach((path) => revalidatePath(path));
}

async function callRpc(
  run: (client: RankClient) => PromiseLike<RpcResult>,
  successMessage: string,
): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await run(supabase);
    if (error) return { ok: false, message: error.message };
    revalidateRanks();
    return { ok: true, message: successMessage };
  } catch (error) {
    return { ok: false, message: messageFromError(error) };
  }
}

function uuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function reasonOf(formData: FormData, label = "เหตุผล") {
  const reason = formString(formData, "reason");
  if (reason.length < 5) return { value: null, error: `กรุณาระบุ${label}อย่างน้อย 5 ตัวอักษร` };
  return { value: reason, error: null };
}

export async function appointRank(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const userId = formString(formData, "user_id");
  const rankId = formString(formData, "rank_id");
  const effectiveFrom = formString(formData, "effective_from");
  const reason = reasonOf(formData);

  if (!uuid(classId)) return { ok: false, message: "ไม่พบห้องเรียน" };
  if (!uuid(userId)) return { ok: false, message: "กรุณาเลือกสมาชิกที่จะแต่งตั้ง" };
  if (!uuid(rankId)) return { ok: false, message: "กรุณาเลือกตำแหน่ง" };
  if (reason.error) return { ok: false, message: reason.error };

  return callRpc(
    (supabase) =>
      supabase.rpc("special_rank_appoint", {
        p_class: classId,
        p_user: userId,
        p_rank: rankId,
        p_reason: reason.value,
        p_effective_from: effectiveFrom || null,
      }),
    "แต่งตั้งตำแหน่งแล้ว",
  );
}

export async function revokeRank(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const assignmentId = formString(formData, "assignment_id");
  const reason = reasonOf(formData, "เหตุผลการถอดถอน");
  if (!uuid(assignmentId)) return { ok: false, message: "ไม่พบรายการแต่งตั้ง" };
  if (reason.error) return { ok: false, message: reason.error };

  return callRpc(
    (supabase) => supabase.rpc("special_rank_revoke", { p_assignment: assignmentId, p_reason: reason.value }),
    "ถอดถอนตำแหน่งแล้ว",
  );
}

export async function replaceRank(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const assignmentId = formString(formData, "assignment_id");
  const newUserId = formString(formData, "new_user_id");
  const effectiveFrom = formString(formData, "effective_from");
  const reason = reasonOf(formData);
  if (!uuid(assignmentId)) return { ok: false, message: "ไม่พบรายการแต่งตั้ง" };
  if (!uuid(newUserId)) return { ok: false, message: "กรุณาเลือกผู้ดำรงตำแหน่งใหม่" };
  if (reason.error) return { ok: false, message: reason.error };

  return callRpc(
    (supabase) =>
      supabase.rpc("special_rank_replace", {
        p_assignment: assignmentId,
        p_new_user: newUserId,
        p_reason: reason.value,
        p_effective_from: effectiveFrom || null,
      }),
    "เปลี่ยนผู้ดำรงตำแหน่งแล้ว",
  );
}

export async function saveRankDefinition(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const id = formString(formData, "rank_id");
  const code = formString(formData, "code");
  const name = formString(formData, "name");
  const description = formString(formData, "description");
  const levelRaw = formString(formData, "rank_level");
  const maxRaw = formString(formData, "max_holders");
  const active = formData.get("is_active");

  const level = Number(levelRaw);
  const max = maxRaw ? Number(maxRaw) : null;

  if (name.length < 2) return { ok: false, message: "กรุณาระบุชื่อตำแหน่งอย่างน้อย 2 ตัวอักษร" };
  if (!Number.isInteger(level) || level < (id ? 3 : 4) || level > 99) {
    return {
      ok: false,
      message: id ? "Rank Level ไม่ถูกต้อง" : "ตำแหน่งพิเศษใหม่ต้องมี Rank Level ตั้งแต่ 4 ขึ้นไป",
    };
  }
  if (max !== null && (!Number.isInteger(max) || max < 1)) return { ok: false, message: "จำนวนสูงสุดไม่ถูกต้อง" };
  if (id && !uuid(id)) return { ok: false, message: "ไม่พบตำแหน่งที่ต้องการแก้ไข" };

  return callRpc(
    (supabase) =>
      supabase.rpc("special_rank_upsert", {
        p_id: id || null,
        p_code: code || null,
        p_name: name,
        p_description: description || null,
        p_rank_level: level,
        p_max_holders: max,
        p_is_active: active === "false" ? false : true,
      }),
    id ? "บันทึกประเภทตำแหน่งแล้ว" : "เพิ่มประเภทตำแหน่งแล้ว",
  );
}

/**
 * เปลี่ยน System Role — สิทธิ์ของ Admin เท่านั้น
 * ตรวจซ้ำที่ฐานข้อมูล (admin_set_system_role): admin-only, ห้ามเปลี่ยนตัวเอง,
 * กันไม่ให้เหลือ Admin คนสุดท้าย 0 คน และบันทึกประวัติการเปลี่ยนแปลง
 */
export async function changeSystemRole(formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const userId = formString(formData, "user_id");
  const role = formString(formData, "role");
  const reason = reasonOf(formData, "เหตุผลการเปลี่ยนบทบาท");

  if (!uuid(userId)) return { ok: false, message: "ไม่พบสมาชิกที่ต้องการเปลี่ยนบทบาท" };
  if (!isRole(role)) return { ok: false, message: "บทบาทไม่ถูกต้อง" };
  if (reason.error) return { ok: false, message: reason.error };

  return callRpc(
    (supabase) =>
      supabase.rpc("admin_set_system_role", {
        p_user: userId,
        p_role: role,
        p_reason: reason.value,
      }),
    `เปลี่ยน System Role เป็น ${ROLE_LABEL[role]} แล้ว`,
  );
}
