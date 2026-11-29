"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { formString } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

function messageFromReviewError(message: string) {
  if (message.includes("registration_already_resolved")) {
    return "คำขอนี้ถูกดำเนินการโดยผู้ตรวจสอบคนอื่นแล้ว กรุณารีเฟรชรายการ";
  }
  if (message.includes("registration_forbidden_class")) {
    return "คุณไม่มีสิทธิ์อนุมัติคำขอของห้องเรียนนี้";
  }
  if (message.includes("registration_forbidden")) {
    return "คุณไม่มีสิทธิ์ดำเนินการกับคำขอลงทะเบียน";
  }
  if (message.includes("registration_reason_required")) {
    return "กรุณาระบุเหตุผลการไม่อนุมัติอย่างน้อย 3 ตัวอักษร";
  }
  if (message.includes("registration_not_found") || message.includes("registration_applicant_missing")) {
    return "ไม่พบคำขอลงทะเบียนหรือบัญชีผู้สมัคร";
  }
  if (message.includes("registration_invalid_decision")) {
    return "รูปแบบการตัดสินใจไม่ถูกต้อง";
  }
  return "ไม่สามารถดำเนินการได้ กรุณาลองใหม่";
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

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_registration", {
    p_request_id: requestId,
    p_decision: "approved",
    p_reason: null,
  });

  if (error) return { ok: false, message: messageFromReviewError(error.message) };

  revalidateRegistrationViews();
  return { ok: true, message: `อนุมัติคำขอลงทะเบียนโดย ${user.fullName} เรียบร้อยแล้ว` };
}

export async function rejectRegistration(formData: FormData): Promise<ActionResult> {
  await requireStaff();
  const requestId = formString(formData, "request_id");
  const reason = formString(formData, "reason");

  if (!requestId) return { ok: false, message: "ไม่พบคำขอลงทะเบียน" };
  if (reason.length < 3) return { ok: false, message: "กรุณาระบุเหตุผลการไม่อนุมัติอย่างน้อย 3 ตัวอักษร" };
  if (reason.length > 500) return { ok: false, message: "เหตุผลต้องไม่เกิน 500 ตัวอักษร" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_registration", {
    p_request_id: requestId,
    p_decision: "rejected",
    p_reason: reason,
  });

  if (error) return { ok: false, message: messageFromReviewError(error.message) };

  revalidateRegistrationViews();
  return { ok: true, message: "บันทึกการไม่อนุมัติและแจ้งผู้สมัครเรียบร้อยแล้ว" };
}
