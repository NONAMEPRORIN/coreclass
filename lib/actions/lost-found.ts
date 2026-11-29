"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { imageFile, uploadCampusImage } from "@/lib/actions/media";
import { formString, logActivity } from "@/lib/actions/helpers";
import { isLostFoundStatus } from "@/lib/validation";
import { parseDateTimeInput } from "@/lib/utils";
import type { ActionResult } from "@/types";

function revalidateLostFound() {
  revalidatePath("/lost-found");
  revalidatePath("/dashboard");
}

export async function createLostFoundPost(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const kind = formString(formData, "kind");
  const itemName = formString(formData, "item_name");
  const category = formString(formData, "category") || "อื่น ๆ";
  const color = formString(formData, "color") || null;
  const description = formString(formData, "description") || null;
  const locationId = formString(formData, "location_id") || null;
  const occurredAt = formString(formData, "occurred_at");

  const fieldErrors: Record<string, string> = {};
  if (kind !== "lost" && kind !== "found") fieldErrors.kind = "เลือกประเภทประกาศ";
  if (itemName.length < 2 || itemName.length > 160) fieldErrors.item_name = "ชื่อสิ่งของต้องมี 2-160 ตัวอักษร";
  if (description && description.length > 2000) fieldErrors.description = "รายละเอียดต้องไม่เกิน 2,000 ตัวอักษร";
  if (Object.keys(fieldErrors).length) return { ok: false, message: "กรุณาตรวจสอบข้อมูล", fieldErrors };

  const supabase = await createClient();
  let imagePath: string | null = null;
  const upload = await uploadCampusImage(supabase, user.id, "lost-found", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };
  if (upload?.ok) imagePath = upload.path;

  const { data, error } = await supabase
    .from("lost_found_posts")
    .insert({
      reporter_id: user.id,
      kind,
      item_name: itemName,
      category,
      color,
      description,
      location_id: locationId,
      occurred_at: occurredAt ? parseDateTimeInput(occurredAt).toISOString() : null,
      image_path: imagePath,
      status: "open",
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, "lost_found.created", "lost_found_post", data.id, `สร้างประกาศของหาย: ${itemName}`);
  revalidateLostFound();
  return { ok: true, message: "ประกาศของคุณถูกเผยแพร่แล้ว" };
}

export async function createLostFoundClaim(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const postId = formString(formData, "post_id");
  const message = formString(formData, "message");
  const proof = formString(formData, "proof") || null;
  if (!postId) return { ok: false, message: "ไม่พบประกาศ" };
  if (message.length < 5 || message.length > 1000) {
    return { ok: false, message: "กรุณาอธิบายรายละเอียดอย่างน้อย 5 ตัวอักษร", fieldErrors: { message: "5-1,000 ตัวอักษร" } };
  }

  const supabase = await createClient();
  const { data: post } = await supabase
    .from("lost_found_posts")
    .select("id, reporter_id, item_name, status, kind")
    .eq("id", postId)
    .maybeSingle();
  if (!post) return { ok: false, message: "ไม่พบประกาศหรือคุณไม่มีสิทธิ์เข้าถึง" };
  if (post.kind !== "found") return { ok: false, message: "ขอรับคืนได้เฉพาะประกาศของที่พบ" };
  if (post.reporter_id === user.id) return { ok: false, message: "ไม่สามารถเคลมประกาศของตนเองได้" };
  if (!["open", "found"].includes(post.status)) return { ok: false, message: "ประกาศนี้ไม่เปิดรับการเคลมแล้ว" };

  const { error } = await supabase.from("lost_found_claims").insert({
    post_id: postId,
    claimant_id: user.id,
    message,
    proof,
    status: "pending",
  });
  if (error) return { ok: false, message: error.message };

  revalidateLostFound();
  return { ok: true, message: "ส่งคำขอเคลมเรียบร้อยแล้ว" };
}

export async function reviewLostFoundClaim(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const claimId = formString(formData, "claim_id");
  const action = formString(formData, "action");
  const reviewNote = formString(formData, "review_note") || null;
  if (!claimId) return { ok: false, message: "ไม่พบคำขอเคลม" };
  if (!["approved", "rejected", "returned"].includes(action)) return { ok: false, message: "คำสั่งไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: claim } = await supabase
    .from("lost_found_claims")
    .select("id, post_id, claimant_id, status")
    .eq("id", claimId)
    .maybeSingle();
  if (!claim) return { ok: false, message: "ไม่พบคำขอเคลม" };

  const { data: post } = await supabase
    .from("lost_found_posts")
    .select("id, reporter_id, item_name")
    .eq("id", claim.post_id)
    .maybeSingle();
  const canManage =
    hasPermission(user, "lost_found.review") || hasPermission(user, "lost_found.manage") || post?.reporter_id === user.id;
  if (!canManage) return { ok: false, message: "คุณไม่มีสิทธิ์ตรวจสอบคำขอเคลม" };

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("lost_found_claims")
    .update({
      status: action,
      review_note: reviewNote,
      reviewed_by: user.id,
      reviewed_at: now,
      returned_at: action === "returned" ? now : null,
    })
    .eq("id", claimId);
  if (error) return { ok: false, message: error.message };

  if (action === "rejected") {
    await supabase
      .from("lost_found_posts")
      .update({ status: "open" })
      .eq("id", claim.post_id)
      .eq("status", "claim_pending");
  }

  await logActivity(
    supabase,
    user.id,
    `lost_found.claim_${action}`,
    "lost_found_claim",
    claimId,
    `ตรวจสอบคำขอเคลม: ${action}`,
  );
  revalidateLostFound();
  return { ok: true, message: "อัปเดตคำขอเคลมเรียบร้อยแล้ว" };
}

export async function updateLostFoundStatus(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const postId = formString(formData, "post_id");
  const status = formString(formData, "status");
  const reviewNote = formString(formData, "review_note") || null;
  if (!postId || !isLostFoundStatus(status)) return { ok: false, message: "ข้อมูลไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: post } = await supabase
    .from("lost_found_posts")
    .select("id, reporter_id, item_name, status")
    .eq("id", postId)
    .maybeSingle();
  if (!post) return { ok: false, message: "ไม่พบประกาศ" };

  const canManage = hasPermission(user, "lost_found.manage") || hasPermission(user, "lost_found.review");
  if (post.reporter_id !== user.id && !canManage) return { ok: false, message: "คุณไม่มีสิทธิ์แก้ไขประกาศนี้" };

  const { error } = await supabase
    .from("lost_found_posts")
    .update({
      status,
      review_note: reviewNote,
      reviewed_by: canManage ? user.id : null,
      reviewed_at: canManage ? new Date().toISOString() : null,
    })
    .eq("id", postId);
  if (error) return { ok: false, message: error.message };

  await logActivity(
    supabase,
    user.id,
    "lost_found.status_changed",
    "lost_found_post",
    postId,
    `เปลี่ยนสถานะ "${post.item_name}" เป็น ${status}`,
  );
  revalidateLostFound();
  return { ok: true, message: "อัปเดตสถานะประกาศแล้ว" };
}