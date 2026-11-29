"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { formString, logActivity } from "@/lib/actions/helpers";
import { isValidStudentId } from "@/lib/validation";
import type { ActionResult } from "@/types";

export type QrPayload = { token: string; expiresAt: string | null };

function normalizeQr(data: unknown): QrPayload | null {
  if (typeof data === "string") return { token: data, expiresAt: null };
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  const token = [row.token, row.qr_token, row.code, row.value].find((entry) => typeof entry === "string") as string | undefined;
  if (!token) return null;
  const expiresAt = [row.expires_at, row.qr_expires_at, row.expiresAt].find((entry) => typeof entry === "string") as
    | string
    | undefined;
  return { token, expiresAt: expiresAt ?? null };
}

export async function issueMyStudentQr(): Promise<ActionResult<QrPayload>> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, message: "เฉพาะนักเรียนเท่านั้นที่สร้างบัตร QR ได้" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("issue_student_qr");
  if (error) return { ok: false, message: error.message };

  const payload = normalizeQr(data);
  if (!payload) return { ok: false, message: "ไม่สามารถสร้าง QR ได้ กรุณาติดต่อผู้ดูแลระบบ" };
  await logActivity(supabase, user.id, "student_id.qr_issued", "student_identity", user.id, "สร้าง QR บัตรนักเรียน");
  revalidatePath("/student-id");
  return { ok: true, data: payload, message: "สร้าง QR ใหม่แล้ว QR เดิมจะใช้ไม่ได้ทันที" };
}

export async function searchStudentById(_prev: ActionResult<Record<string, unknown>> | null, formData: FormData): Promise<ActionResult<Record<string, unknown>>> {
  const user = await requireUser();
  if (!hasPermission(user, "students.search_id")) return { ok: false, message: "คุณไม่มีสิทธิ์ค้นหานักเรียนด้วยรหัส" };
  const studentId = formString(formData, "student_id").trim();
  if (!studentId) return { ok: false, message: "กรุณากรอกรหัสนักเรียน" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_student_by_id", { p_student_id: studentId });
  if (error) return { ok: false, message: error.message };
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { ok: false, message: "ไม่พบนักเรียนตามรหัสที่ระบุ" };

  await logActivity(supabase, user.id, "student_id.searched", "student_identity", null, studentId);
  return { ok: true, data: row as Record<string, unknown>, message: "พบข้อมูลนักเรียน" };
}

export async function verifyStudentQr(
  _prev: ActionResult<Record<string, unknown>> | null,
  formData: FormData,
): Promise<ActionResult<Record<string, unknown>>> {
  const user = await requireUser();
  if (!hasPermission(user, "student_id.verify")) return { ok: false, message: "คุณไม่มีสิทธิ์ตรวจสอบ QR บัตรนักเรียน" };
  const token = formString(formData, "token").trim();
  if (!token) return { ok: false, message: "กรุณาวางหรือสแกน QR" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_student_qr", { p_token: token });
  if (error) return { ok: false, message: error.message };

  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
  if (!row) return { ok: false, message: "QR ไม่ถูกต้องหรือหมดอายุ" };
  if (row.valid === false || row.is_valid === false) {
    return { ok: false, message: String(row.message ?? "QR ไม่ถูกต้องหรือหมดอายุ") };
  }

  await logActivity(supabase, user.id, "student_id.verified", "student_identity", null, token.slice(0, 8));
  return { ok: true, data: row, message: "QR ถูกต้อง" };
}

export async function saveStudentIdentity(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireAdmin();
  const profileId = formString(formData, "profile_id");
  const studentId = formString(formData, "student_id").trim();
  if (!profileId) return { ok: false, message: "ไม่พบสมาชิก" };
  if (!isValidStudentId(studentId)) return { ok: false, message: "รหัสนักเรียนต้องมี 4-20 ตัว อักษรหรือตัวเลข" };

  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("id, role").eq("id", profileId).maybeSingle();
  if (!profile) return { ok: false, message: "ไม่พบสมาชิก" };
  if (profile.role !== "student") return { ok: false, message: "กำหนดรหัสนักเรียนได้เฉพาะบัญชีนักเรียน" };

  const { error } = await supabase
    .from("student_identities")
    .upsert({ profile_id: profileId, student_id: studentId, updated_at: new Date().toISOString() }, { onConflict: "profile_id" });
  if (error) return { ok: false, message: error.code === "23505" ? "รหัสนักเรียนนี้ถูกใช้งานแล้ว" : error.message };

  await logActivity(supabase, user.id, "student_id.updated", "student_identity", profileId, studentId);
  revalidatePath(`/members/${profileId}`);
  revalidatePath("/members");
  revalidatePath("/profile");
  return { ok: true, message: "บันทึกรหัสนักเรียนเรียบร้อยแล้ว" };
}

export async function setStaffPermission(formData: FormData): Promise<ActionResult> {
  const user = await requireAdmin();
  const profileId = formString(formData, "profile_id");
  const permission = formString(formData, "permission");
  const enabled = formString(formData, "enabled") === "true";
  if (!profileId || !permission) return { ok: false, message: "ข้อมูลไม่ครบถ้วน" };

  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("id, role").eq("id", profileId).maybeSingle();
  if (!profile || !["teacher", "school_staff"].includes(profile.role)) {
    return { ok: false, message: "กำหนดสิทธิ์เพิ่มเติมได้เฉพาะครูและเจ้าหน้าที่โรงเรียน" };
  }

  const { error } = enabled
    ? await supabase
        .from("staff_permissions")
        .upsert({ profile_id: profileId, permission, granted_by: user.id }, { onConflict: "profile_id,permission" })
    : await supabase.from("staff_permissions").delete().eq("profile_id", profileId).eq("permission", permission);
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, enabled ? "permission.granted" : "permission.revoked", "staff_permission", profileId, permission);
  revalidatePath(`/members/${profileId}`);
  revalidatePath("/members");
  revalidatePath("/admin/permissions");
  return { ok: true, message: enabled ? "เพิ่มสิทธิ์เรียบร้อยแล้ว" : "ถอดสิทธิ์เรียบร้อยแล้ว" };
}