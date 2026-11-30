"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { formString } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

type ReviewError = { code?: string; message: string; details?: string | null };

/**
 * Maps a database/RPC failure to a safe Thai message. Raw PostgreSQL text is
 * logged on the server only, so no schema or policy detail leaks to the user.
 */
function messageFromReviewError(error: ReviewError) {
  const normalized = `${error.message ?? ""} ${error.details ?? ""}`;

  if (normalized.includes("registration_already_resolved")) {
    return "คำขอนี้ถูกดำเนินการโดยผู้ตรวจสอบคนอื่นแล้ว กรุณารีเฟรชรายการ";
  }
  if (normalized.includes("registration_forbidden_class")) {
    return "คุณไม่มีสิทธิ์อนุมัติคำขอของห้องเรียนนี้ (ต้องเป็นครูประจำชั้นของห้องที่ผู้สมัครขอเข้า)";
  }
  if (normalized.includes("registration_forbidden")) {
    return "คุณไม่มีสิทธิ์ดำเนินการกับคำขอลงทะเบียน";
  }
  if (normalized.includes("registration_unauthorized")) {
    return "เซสชันของคุณหมดอายุ กรุณาเข้าสู่ระบบใหม่";
  }
  if (normalized.includes("registration_reason_required")) {
    return "กรุณาระบุเหตุผลการไม่อนุมัติอย่างน้อย 3 ตัวอักษร";
  }
  if (normalized.includes("registration_not_found") || normalized.includes("registration_applicant_missing")) {
    return "ไม่พบคำขอลงทะเบียนหรือบัญชีผู้สมัคร";
  }
  if (normalized.includes("registration_invalid_decision")) {
    return "รูปแบบการตัดสินใจไม่ถูกต้อง";
  }
  if (normalized.includes("บัญชีที่รออนุมัติต้องดำเนินการผ่านหน้าคำขอลงทะเบียน")) {
    return "บัญชีนี้ต้องเปิดใช้งานผ่านหน้าคำขอลงทะเบียนเท่านั้น";
  }
  if (normalized.includes("ไม่สามารถเปิดใช้งานบัญชีที่คำขอลงทะเบียนยังไม่ได้รับการอนุมัติ")) {
    return "คำขอลงทะเบียนของบัญชีนี้ยังไม่ได้รับการอนุมัติ";
  }
  if (normalized.includes("ต้องมีผู้ดูแลระบบที่ใช้งานอยู่อย่างน้อย")) {
    return "ไม่สามารถปิดใช้งานผู้ดูแลระบบคนสุดท้ายได้";
  }
  if (error.code === "42501" || /permission denied/i.test(normalized)) {
    return "บัญชีของคุณไม่มีสิทธิ์เรียกใช้การอนุมัติในฐานข้อมูล กรุณาแจ้งผู้ดูแลระบบ";
  }
  if (error.code === "PGRST202" || /could not find the function|schema cache/i.test(normalized)) {
    return "ฐานข้อมูลยังไม่มีฟังก์ชันอนุมัติที่ตรงกับเวอร์ชันนี้ กรุณาแจ้งผู้ดูแลระบบ";
  }
  if (/duplicate key|23505/i.test(normalized)) {
    return "คำขอนี้ถูกบันทึกผลการตัดสินใจไปแล้ว กรุณารีเฟรชรายการ";
  }
  return "ไม่สามารถดำเนินการได้ กรุณาลองใหม่";
}

function reportReviewFailure(decision: "approve" | "reject", requestId: string, error: ReviewError) {
  console.error("[registrations] review_registration failed", {
    decision,
    requestId,
    code: error.code,
    message: error.message,
    details: error.details,
  });
}

function isValidId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/**
 * Confirms the applicant profile really became active. Returns null when the
 * profile cannot be read (for example when RLS hides it), so callers never
 * report a false failure.
 */
async function confirmApplicantActivated(
  supabase: Awaited<ReturnType<typeof createClient>>,
  profileId: string | null | undefined,
) {
  if (!profileId) return null;
  const { data, error } = await supabase.from("profiles").select("status").eq("id", profileId).maybeSingle();
  if (error) {
    console.error("[registrations] could not verify applicant status", { profileId, message: error.message });
    return null;
  }
  if (!data) return null;
  return data.status === "active";
}

function revalidateRegistrationViews() {
  revalidatePath("/registrations");
  revalidatePath("/pending");
  revalidatePath("/members");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  revalidatePath("/notifications");
}

export async function approveRegistration(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const requestId = formString(formData, "request_id");
  if (!requestId) return { ok: false, message: "ไม่พบคำขอลงทะเบียน" };
  if (!isValidId(requestId)) return { ok: false, message: "รหัสคำขอลงทะเบียนไม่ถูกต้อง" };

  const supabase = await createClient();

  try {
    const { data, error } = await supabase.rpc("review_registration", {
      p_request_id: requestId,
      p_decision: "approved",
      p_reason: null,
    });

    if (error) {
      reportReviewFailure("approve", requestId, error);
      return { ok: false, message: messageFromReviewError(error) };
    }

    const result = data as { status?: string; profile_id?: string } | null;
    if (result?.status !== "approved") {
      console.error("[registrations] approve returned an unexpected payload", { requestId, result });
      return { ok: false, message: "ระบบบันทึกผลการอนุมัติไม่สมบูรณ์ กรุณารีเฟรชและตรวจสอบสถานะอีกครั้ง" };
    }

    const activated = await confirmApplicantActivated(supabase, result.profile_id);
    if (activated === false) {
      console.error("[registrations] approval committed but applicant is still not active", {
        requestId,
        profileId: result.profile_id,
      });
      revalidateRegistrationViews();
      return {
        ok: true,
        message: "อนุมัติคำขอแล้ว แต่สถานะบัญชีผู้สมัครยังไม่อัปเดต กรุณารีเฟรชหรือตรวจสอบที่หน้าสมาชิก",
      };
    }

    revalidateRegistrationViews();
    return { ok: true, message: `อนุมัติคำขอลงทะเบียนโดย ${user.fullName} แล้ว — บัญชีผู้สมัครเปิดใช้งานทันที` };
  } catch (error) {
    console.error("[registrations] approve threw", { requestId, error });
    return { ok: false, message: "เชื่อมต่อระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }
}

export async function rejectRegistration(formData: FormData): Promise<ActionResult> {
  await requireStaff();
  const requestId = formString(formData, "request_id");
  const reason = formString(formData, "reason");

  if (!requestId) return { ok: false, message: "ไม่พบคำขอลงทะเบียน" };
  if (!isValidId(requestId)) return { ok: false, message: "รหัสคำขอลงทะเบียนไม่ถูกต้อง" };
  if (reason.length < 3) return { ok: false, message: "กรุณาระบุเหตุผลการไม่อนุมัติอย่างน้อย 3 ตัวอักษร" };
  if (reason.length > 500) return { ok: false, message: "เหตุผลต้องไม่เกิน 500 ตัวอักษร" };

  const supabase = await createClient();

  try {
    const { data, error } = await supabase.rpc("review_registration", {
      p_request_id: requestId,
      p_decision: "rejected",
      p_reason: reason,
    });

    if (error) {
      reportReviewFailure("reject", requestId, error);
      return { ok: false, message: messageFromReviewError(error) };
    }

    const result = data as { status?: string } | null;
    if (result?.status !== "rejected") {
      console.error("[registrations] reject returned an unexpected payload", { requestId, result });
      return { ok: false, message: "ระบบบันทึกผลการไม่อนุมัติไม่สมบูรณ์ กรุณารีเฟรชและตรวจสอบสถานะอีกครั้ง" };
    }

    revalidateRegistrationViews();
    return { ok: true, message: "บันทึกการไม่อนุมัติและแจ้งผู้สมัครเรียบร้อยแล้ว" };
  } catch (error) {
    console.error("[registrations] reject threw", { requestId, error });
    return { ok: false, message: "เชื่อมต่อระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }
}
