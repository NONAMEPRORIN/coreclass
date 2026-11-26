"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { formString } from "@/lib/actions/helpers";
import { messageFromError } from "@/lib/validation";
import type { ActionResult } from "@/types";

type TreasuryClient = Awaited<ReturnType<typeof createClient>>;
type RpcResult = { error: { message: string } | null };

function revalidateTreasury(extra?: string) {
  [
    "/financial-ledger",
    "/financial-ledger/transactions",
    "/financial-ledger/expenses",
    "/financial-ledger/voting",
    "/financial-ledger/reconciliation",
    "/financial-ledger/my-payments",
    "/treasury",
    "/treasury/fees",
    "/treasury/collections",
    "/treasury/expenses",
    "/treasury/rates",
    "/treasury/officers",
    "/treasury/reconcile",
    "/dashboard",
  ].forEach((path) => revalidatePath(path));
  if (extra) revalidatePath(extra);
}

async function callRpc(
  run: (client: TreasuryClient) => PromiseLike<RpcResult>,
  successMessage: string,
  extraPath?: string,
): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await run(supabase);
    if (error) return { ok: false, message: error.message };
    revalidateTreasury(extraPath);
    return { ok: true, message: successMessage };
  } catch (error) {
    return { ok: false, message: messageFromError(error) };
  }
}

function amount(value: FormDataEntryValue | null, label: string) {
  const raw = typeof value === "string" ? value.trim() : "";
  const parsed = Number(raw);
  if (!raw || Number.isNaN(parsed)) return { value: null, error: `${label}ไม่ถูกต้อง` };
  return { value: parsed, error: null };
}

function bool(value: FormDataEntryValue | null) {
  return value === "true" || value === "on" || value === "1";
}

export async function saveTreasurySettings(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const opening = amount(formData.get("opening_balance") ?? "0", "ยอดยกมา");
  const fee = amount(formData.get("default_fee_amount") ?? "0", "อัตราค่าใช้จ่าย");
  if (!classId) return { ok: false, message: "ไม่พบห้องเรียน" };
  if (opening.error || opening.value === null) return { ok: false, message: opening.error ?? "" };
  if (fee.error || fee.value === null) return { ok: false, message: fee.error ?? "" };

  const firstWeek = formString(formData, "first_week_start");
  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_update_settings", {
        p_class: classId,
        p_opening_balance: opening.value,
        p_allow_partial: bool(formData.get("allow_partial_payment")),
        p_first_week_start: firstWeek || null,
        p_default_fee: fee.value,
      }),
    "บันทึกการตั้งค่ากองทุนแล้ว",
  );
}

export async function requestOfficerChange(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const kind = formString(formData, "kind");
  const target = formString(formData, "target_user_id");
  const effectiveFrom = formString(formData, "effective_from");
  const reason = formString(formData, "reason");

  if (!classId || !target) return { ok: false, message: "กรุณาเลือกผู้ดูแลการเงิน" };
  if (kind !== "appoint" && kind !== "remove") return { ok: false, message: "ประเภทคำขอไม่ถูกต้อง" };
  if (reason.length < 5) return { ok: false, message: "กรุณาระบุเหตุผลอย่างน้อย 5 ตัวอักษร" };

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_request_officer_change", {
        p_class: classId,
        p_kind: kind,
        p_target: target,
        p_effective_from: effectiveFrom || new Date().toISOString().slice(0, 10),
        p_reason: reason,
      }),
    "ส่งคำขอเปลี่ยนผู้ดูแลการเงินแล้ว รอการอนุมัติ",
    "/treasury/officers",
  );
}

export async function decideOfficerChange(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const requestId = formString(formData, "request_id");
  if (!requestId) return { ok: false, message: "ไม่พบคำขอ" };
  const approve = bool(formData.get("approve"));

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_decide_officer_change", {
        p_request: requestId,
        p_approve: approve,
        p_note: formString(formData, "note") || null,
      }),
    approve ? "อนุมัติการเปลี่ยนผู้ดูแลแล้ว" : "ปฏิเสธคำขอแล้ว",
    "/treasury/officers",
  );
}

export async function proposeFeeRate(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const rate = amount(formData.get("amount"), "อัตราค่าใช้จ่าย");
  const effectiveFrom = formString(formData, "effective_from");
  const reason = formString(formData, "reason");

  if (!classId) return { ok: false, message: "ไม่พบห้องเรียน" };
  if (rate.error || rate.value === null) return { ok: false, message: rate.error ?? "" };
  if (!effectiveFrom) return { ok: false, message: "กรุณาระบุวันที่มีผล" };
  if (reason.length < 5) return { ok: false, message: "กรุณาระบุเหตุผลอย่างน้อย 5 ตัวอักษร" };

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_propose_fee_rate", {
        p_class: classId,
        p_amount: rate.value,
        p_effective_from: effectiveFrom,
        p_reason: reason,
      }),
    "ส่งข้อเสนออัตราค่าใช้จ่ายแล้ว รอลงคะแนน 2 ใน 3",
    "/treasury/rates",
  );
}

export async function voteFeeRate(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const proposalId = formString(formData, "proposal_id");
  const vote = formString(formData, "vote");
  if (!proposalId) return { ok: false, message: "ไม่พบข้อเสนอ" };
  if (vote !== "approve" && vote !== "reject") return { ok: false, message: "คะแนนไม่ถูกต้อง" };

  return callRpc(
    (supabase) => supabase.rpc("treasury_vote_fee_rate", { p_proposal: proposalId, p_vote: vote }),
    vote === "approve" ? "ลงคะแนนเห็นชอบแล้ว" : "ลงคะแนนไม่เห็นชอบแล้ว",
    "/treasury/rates",
  );
}

export async function generateTreasuryWeeks(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const count = Number(formString(formData, "count") || "1");
  if (!classId) return { ok: false, message: "ไม่พบห้องเรียน" };
  if (!Number.isInteger(count) || count < 1 || count > 12) {
    return { ok: false, message: "จำนวนรอบต้องอยู่ระหว่าง 1–12" };
  }

  return callRpc(
    (supabase) => supabase.rpc("treasury_ensure_weeks", { p_class: classId, p_count: count }),
    `สร้างรอบสัปดาห์ ${count} รอบ พร้อมภาระการชำระเงินของสมาชิกแล้ว`,
    "/treasury/collections",
  );
}

export async function recordFeePayment(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const studentId = formString(formData, "student_id");
  const weekIds = formData
    .getAll("week_ids")
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  const paid = amount(formData.get("amount"), "จำนวนเงิน");
  const paidOn = formString(formData, "paid_on");

  if (!classId || !studentId) return { ok: false, message: "กรุณาเลือกนักเรียน" };
  if (!weekIds.length) return { ok: false, message: "กรุณาเลือกอย่างน้อย 1 สัปดาห์" };
  if (paid.error || paid.value === null) return { ok: false, message: paid.error ?? "" };
  if (!paidOn) return { ok: false, message: "กรุณาระบุวันที่รับเงินจริง" };

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_record_fee_payment", {
        p_class: classId,
        p_student: studentId,
        p_week_ids: weekIds,
        p_amount: paid.value,
        p_paid_on: paidOn,
        p_note: formString(formData, "note") || null,
      }),
    "บันทึกการรับเงินและปรับสถานะการชำระเรียบร้อยแล้ว",
    "/treasury/collections",
  );
}

export async function waiveCharge(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const chargeId = formString(formData, "charge_id");
  const reason = formString(formData, "reason");
  if (!chargeId) return { ok: false, message: "ไม่พบภาระการชำระเงิน" };
  if (reason.length < 5) return { ok: false, message: "กรุณาระบุเหตุผลการยกเว้นอย่างน้อย 5 ตัวอักษร" };

  return callRpc(
    (supabase) => supabase.rpc("treasury_waive_charge", { p_charge: chargeId, p_reason: reason }),
    "ยกเว้นค่าบำรุงของสัปดาห์นี้แล้ว",
    "/treasury/collections",
  );
}

export async function adjustCharge(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const chargeId = formString(formData, "charge_id");
  const next = amount(formData.get("new_amount"), "ยอดใหม่");
  const reason = formString(formData, "reason");
  if (!chargeId) return { ok: false, message: "ไม่พบภาระการชำระเงิน" };
  if (next.error || next.value === null) return { ok: false, message: next.error ?? "" };
  if (reason.length < 5) return { ok: false, message: "กรุณาระบุเหตุผลการปรับยอดอย่างน้อย 5 ตัวอักษร" };

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_adjust_charge", { p_charge: chargeId, p_new_amount: next.value, p_reason: reason }),
    "ปรับยอดและบันทึกประวัติการแก้ไขแล้ว",
    "/treasury/collections",
  );
}

export async function createExpense(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const title = formString(formData, "title");
  const purpose = formString(formData, "purpose");
  const category = formString(formData, "category") || "อื่น ๆ";
  const money = amount(formData.get("amount"), "จำนวนเงิน");

  if (!classId) return { ok: false, message: "ไม่พบห้องเรียน" };
  if (title.length < 3) return { ok: false, message: "ชื่อรายการต้องมีอย่างน้อย 3 ตัวอักษร" };
  if (purpose.length < 5) return { ok: false, message: "วัตถุประสงค์ต้องมีอย่างน้อย 5 ตัวอักษร" };
  if (money.error || money.value === null || money.value <= 0) {
    return { ok: false, message: money.error ?? "จำนวนเงินต้องมากกว่า 0" };
  }

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_create_expense", {
        p_class: classId,
        p_title: title,
        p_purpose: purpose,
        p_category: category,
        p_amount: money.value,
      }),
    "สร้างคำขอเบิกแล้ว รอผู้ดูแลการเงินลงคะแนน",
    "/treasury/expenses",
  );
}

export async function voteExpenseTreasurer(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const requestId = formString(formData, "request_id");
  const vote = formString(formData, "vote");
  if (!requestId) return { ok: false, message: "ไม่พบคำขอเบิก" };
  if (vote !== "approve" && vote !== "reject") return { ok: false, message: "คะแนนไม่ถูกต้อง" };

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_vote_expense_treasurer", {
        p_request: requestId,
        p_vote: vote,
        p_comment: formString(formData, "comment") || null,
      }),
    vote === "approve" ? "ลงคะแนนเห็นชอบแล้ว" : "ลงคะแนนไม่เห็นชอบแล้ว",
    `/financial-ledger/expenses/${requestId}`,
  );
}

export async function voteExpenseStudent(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const requestId = formString(formData, "request_id");
  const vote = formString(formData, "vote");
  if (!requestId) return { ok: false, message: "ไม่พบคำขอเบิก" };
  if (vote !== "approve" && vote !== "reject" && vote !== "abstain") {
    return { ok: false, message: "คะแนนไม่ถูกต้อง" };
  }

  return callRpc(
    (supabase) => supabase.rpc("treasury_vote_expense_student", { p_request: requestId, p_vote: vote }),
    "บันทึกคะแนนของท่านแล้ว (ผลรายบุคคลเป็นความลับ)",
    `/financial-ledger/expenses/${requestId}`,
  );
}

export async function settleExpense(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const requestId = formString(formData, "request_id");
  if (!requestId) return { ok: false, message: "ไม่พบคำขอเบิก" };
  return callRpc(
    (supabase) => supabase.rpc("treasury_settle_expense", { p_request: requestId }),
    "ประเมินผลตามเงื่อนไขและเวลาที่กำหนดแล้ว",
    `/financial-ledger/expenses/${requestId}`,
  );
}

export async function confirmExpensePayment(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const requestId = formString(formData, "request_id");
  const paid = amount(formData.get("amount"), "จำนวนเงินที่จ่ายจริง");
  const paidOn = formString(formData, "paid_on");
  const proofUrl = formString(formData, "proof_url");
  const proofNote = formString(formData, "proof_note");

  if (!requestId) return { ok: false, message: "ไม่พบคำขอเบิก" };
  if (paid.error || paid.value === null || paid.value <= 0) {
    return { ok: false, message: paid.error ?? "จำนวนเงินที่จ่ายจริงต้องมากกว่า 0" };
  }
  if (!paidOn) return { ok: false, message: "กรุณาระบุวันที่จ่ายจริง" };
  if (!proofUrl && !proofNote) return { ok: false, message: "กรุณาบันทึกหลักฐานการจ่ายเงิน" };

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_confirm_expense_payment", {
        p_request: requestId,
        p_amount: paid.value,
        p_paid_on: paidOn,
        p_proof_url: proofUrl || null,
        p_proof_note: proofNote || null,
        p_note: formString(formData, "note") || null,
      }),
    "ยืนยันการจ่ายเงินและบันทึกเป็นรายจ่ายในบัญชีแล้ว",
    `/financial-ledger/expenses/${requestId}`,
  );
}

export async function reverseLedgerEntry(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const entryId = formString(formData, "entry_id");
  const reason = formString(formData, "reason");
  if (!entryId) return { ok: false, message: "ไม่พบรายการบัญชี" };
  if (reason.length < 5) return { ok: false, message: "กรุณาระบุเหตุผลอย่างน้อย 5 ตัวอักษร" };

  return callRpc(
    (supabase) => supabase.rpc("treasury_reverse_ledger_entry", { p_entry: entryId, p_reason: reason }),
    "กลับรายการแล้ว กรุณาบันทึกรายการทดแทนหากจำเป็น",
    "/financial-ledger/transactions",
  );
}

export async function postLedgerAdjustment(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const money = amount(formData.get("amount"), "จำนวนเงิน");
  const reason = formString(formData, "reason");
  if (!classId) return { ok: false, message: "ไม่พบห้องเรียน" };
  if (money.error || money.value === null || money.value === 0) {
    return { ok: false, message: money.error ?? "จำนวนเงินต้องไม่เป็นศูนย์" };
  }
  if (reason.length < 5) return { ok: false, message: "กรุณาระบุเหตุผลอย่างน้อย 5 ตัวอักษร" };

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_post_adjustment", { p_class: classId, p_amount: money.value, p_reason: reason }),
    "บันทึกรายการปรับปรุงบัญชีแล้ว",
    "/financial-ledger/transactions",
  );
}

export async function recordReconciliation(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const classId = formString(formData, "class_id");
  const cash = amount(formData.get("cash_counted"), "ยอดเงินสดจริง");
  const checkedOn = formString(formData, "checked_on");

  if (!classId) return { ok: false, message: "ไม่พบห้องเรียน" };
  if (cash.error || cash.value === null || cash.value < 0) {
    return { ok: false, message: cash.error ?? "ยอดเงินสดต้องไม่ติดลบ" };
  }

  return callRpc(
    (supabase) =>
      supabase.rpc("treasury_record_reconciliation", {
        p_class: classId,
        p_checked_on: checkedOn || new Date().toISOString().slice(0, 10),
        p_cash: cash.value,
        p_notes: formString(formData, "notes") || null,
        p_resolution: formString(formData, "resolution") || null,
      }),
    "บันทึกผลการตรวจนับเงินสดแล้ว",
    "/treasury/reconcile",
  );
}
