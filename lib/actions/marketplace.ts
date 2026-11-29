"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { imageFile, uploadCampusImage } from "@/lib/actions/media";
import { formString, logActivity, notifyUsers } from "@/lib/actions/helpers";
import { isMarketplaceCondition, isMarketplaceStatus, parseAmount } from "@/lib/validation";
import type { ActionResult } from "@/types";

function revalidateMarketplace() {
  revalidatePath("/marketplace");
}

export async function saveMarketplaceListing(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, message: "ตลาดมือสองเปิดให้เฉพาะนักเรียนที่ยืนยันตัวตนแล้ว" };
  if (!user.studentId) return { ok: false, message: "กรุณายืนยันตัวตนนักเรียนก่อนลงประกาศ" };

  const id = formString(formData, "id");
  const title = formString(formData, "title");
  const description = formString(formData, "description");
  const category = formString(formData, "category") || "อื่น ๆ";
  const price = parseAmount(formString(formData, "price"));
  const condition = formString(formData, "condition") || "used";
  const contactNote = formString(formData, "contact_note") || null;

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3 || title.length > 160) fieldErrors.title = "ชื่อประกาศต้องมี 3-160 ตัวอักษร";
  if (description.length < 5 || description.length > 3000) fieldErrors.description = "รายละเอียดต้องมี 5-3,000 ตัวอักษร";
  if (price === null) fieldErrors.price = "กรุณาระบุราคาเป็นตัวเลข";
  if (!isMarketplaceCondition(condition)) fieldErrors.condition = "สภาพสินค้าไม่ถูกต้อง";
  if (Object.keys(fieldErrors).length) return { ok: false, message: "กรุณาตรวจสอบข้อมูล", fieldErrors };

  const supabase = await createClient();
  const upload = await uploadCampusImage(supabase, user.id, "marketplace", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const payload: Record<string, unknown> = {
    seller_id: user.id,
    title,
    description,
    category,
    price,
    condition,
    contact_note: contactNote,
    expires_at: expiresAt,
  };
  if (upload?.ok) payload.image_path = upload.path;

  if (id) {
    const { error } = await supabase
      .from("marketplace_listings")
      .update({ ...payload, moderation_status: "pending", moderation_note: null, reviewed_by: null })
      .eq("id", id)
      .eq("seller_id", user.id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase
      .from("marketplace_listings")
      .insert({ ...payload, status: "available", moderation_status: "pending" });
    if (error) return { ok: false, message: error.message };
  }

  await logActivity(supabase, user.id, id ? "marketplace.updated" : "marketplace.created", "marketplace_listing", id || null, title);
  revalidateMarketplace();
  return { ok: true, message: "ส่งประกาศเพื่อรอตรวจสอบแล้ว" };
}

export async function updateListingStatus(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = formString(formData, "id");
  const status = formString(formData, "status");
  if (!id || !isMarketplaceStatus(status)) return { ok: false, message: "ข้อมูลไม่ถูกต้อง" };
  if (status === "removed") return { ok: false, message: "ใช้การลบประกาศแทน" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("marketplace_listings")
    .update({ status })
    .eq("id", id)
    .eq("seller_id", user.id);
  if (error) return { ok: false, message: error.message };
  revalidateMarketplace();
  return { ok: true, message: "อัปเดตสถานะประกาศแล้ว" };
}

export async function moderateMarketplaceListing(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!hasPermission(user, "marketplace.moderate")) return { ok: false, message: "คุณไม่มีสิทธิ์ตรวจสอบประกาศ" };
  const id = formString(formData, "id");
  const decision = formString(formData, "decision");
  const note = formString(formData, "note") || null;
  if (!id || !["approved", "rejected"].includes(decision)) return { ok: false, message: "ข้อมูลไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("marketplace_listings")
    .select("id, seller_id, title")
    .eq("id", id)
    .maybeSingle();
  if (!listing) return { ok: false, message: "ไม่พบประกาศ" };

  const { error } = await supabase
    .from("marketplace_listings")
    .update({ moderation_status: decision, moderation_note: note, reviewed_by: user.id })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  await notifyUsers(supabase, [listing.seller_id], {
    title: decision === "approved" ? "ประกาศได้รับอนุมัติ" : "ประกาศไม่ผ่านการตรวจสอบ",
    body: note ?? listing.title,
    type: "marketplace",
    link: "/marketplace",
    entityType: "marketplace_listing",
    entityId: id,
  });
  await logActivity(supabase, user.id, `marketplace.${decision}`, "marketplace_listing", id, listing.title);
  revalidateMarketplace();
  return { ok: true, message: decision === "approved" ? "อนุมัติประกาศแล้ว" : "ปฏิเสธประกาศแล้ว" };
}

export async function deleteMarketplaceListing(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบประกาศ" };
  const supabase = await createClient();
  const { error } = await supabase.from("marketplace_listings").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidateMarketplace();
  return { ok: true, message: "ลบประกาศเรียบร้อยแล้ว" };
}