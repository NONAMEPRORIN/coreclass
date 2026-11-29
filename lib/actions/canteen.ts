"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { imageFile, uploadCampusImage } from "@/lib/actions/media";
import { formString, logActivity } from "@/lib/actions/helpers";
import { isCanteenOrderStatus, parseAmount } from "@/lib/validation";
import type { ActionResult } from "@/types";

function revalidateCanteen() {
  revalidatePath("/canteen");
  revalidatePath("/canteen/orders");
  revalidatePath("/canteen/manage");
}

/** Reads the current user's membership role in a shop (null when not a member). */
async function shopMembership(supabase: SupabaseClient, userId: string, shopId: string) {
  const { data } = await supabase
    .from("canteen_shop_members")
    .select("member_role")
    .eq("shop_id", shopId)
    .eq("profile_id", userId)
    .maybeSingle();
  return (data?.member_role as string | undefined) ?? null;
}

export async function createCanteenOrder(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, message: "การสั่งอาหารเปิดให้เฉพาะบัญชีนักเรียน" };
  const shopId = formString(formData, "shop_id");
  const slotId = formString(formData, "slot_id");
  const note = formString(formData, "note") || null;
  if (!shopId || !slotId) return { ok: false, message: "กรุณาเลือกร้านและรอบรับอาหาร" };

  const items: { menu_item_id: string; quantity: number }[] = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("qty_") || typeof value !== "string") continue;
    const quantity = Number(value);
    if (Number.isInteger(quantity) && quantity > 0) {
      items.push({ menu_item_id: key.slice(4), quantity: Math.min(quantity, 20) });
    }
  }
  if (!items.length) return { ok: false, message: "กรุณาเลือกเมนูอย่างน้อย 1 รายการ" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("canteen_create_order", {
    p_shop_id: shopId,
    p_slot_id: slotId,
    p_items: items,
    p_note: note,
    p_idempotency_key: crypto.randomUUID(),
  });
  if (error) return { ok: false, message: error.message };

  const result = data as { order_id?: string; order_no?: string } | null;
  await logActivity(supabase, user.id, "canteen.order_created", "canteen_order", result?.order_id ?? null, `สั่งอาหาร ${result?.order_no ?? ""}`);
  revalidateCanteen();
  return { ok: true, message: `สั่งอาหารสำเร็จ เลขที่ ${result?.order_no ?? "-"}` };
}

export async function cancelMyCanteenOrder(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const orderId = formString(formData, "order_id");
  if (!orderId) return { ok: false, message: "ไม่พบคำสั่งซื้อ" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("canteen_cancel_my_order", { p_order_id: orderId });
  if (error) return { ok: false, message: error.message };
  revalidateCanteen();
  return { ok: true, message: "ยกเลิกคำสั่งซื้อแล้ว" };
}

export async function transitionCanteenOrder(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const orderId = formString(formData, "order_id");
  const status = formString(formData, "status");
  const note = formString(formData, "note") || null;
  if (!orderId || !isCanteenOrderStatus(status)) return { ok: false, message: "ข้อมูลไม่ถูกต้อง" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("canteen_transition_order", {
    p_order_id: orderId,
    p_status: status,
    p_note: note,
  });
  if (error) return { ok: false, message: error.message };
  await logActivity(supabase, user.id, "canteen.order_status", "canteen_order", orderId, `เปลี่ยนสถานะเป็น ${status}`);
  revalidateCanteen();
  return { ok: true, message: "อัปเดตสถานะคำสั่งซื้อแล้ว" };
}

export async function saveCanteenShop(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = formString(formData, "id");
  const name = formString(formData, "name");
  const shopNo = formString(formData, "shop_no");
  const status = formString(formData, "status") || "pending";
  const locationId = formString(formData, "location_id") || null;
  const foodType = formString(formData, "food_type") || null;
  const description = formString(formData, "description") || null;
  const contactPhone = formString(formData, "contact_phone") || null;
  const cutoff = Number(formString(formData, "order_cutoff_minutes") || "15");
  const acceptingOrders = formString(formData, "accepting_orders") === "on";

  if (!id && user.role !== "admin") return { ok: false, message: "เฉพาะผู้ดูแลระบบเท่านั้นที่สร้างร้านใหม่ได้" };
  if (!hasPermission(user, "canteen.manage") && user.role !== "canteen_vendor") {
    return { ok: false, message: "คุณไม่มีสิทธิ์จัดการร้านค้า" };
  }

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 120) fieldErrors.name = "ชื่อร้านต้องมี 2-120 ตัวอักษร";
  if (!shopNo || shopNo.length > 20) fieldErrors.shop_no = "กรุณาระบุเลขร้าน (ไม่เกิน 20 ตัวอักษร)";
  if (!["pending", "active", "suspended", "closed"].includes(status)) fieldErrors.status = "สถานะไม่ถูกต้อง";
  if (!Number.isInteger(cutoff) || cutoff < 0 || cutoff > 240) fieldErrors.order_cutoff_minutes = "ต้องอยู่ระหว่าง 0-240 นาที";
  if (Object.keys(fieldErrors).length) return { ok: false, message: "กรุณาตรวจสอบข้อมูล", fieldErrors };

  const supabase = await createClient();
  if (id && !hasPermission(user, "canteen.manage")) {
    const membership = await shopMembership(supabase, user.id, id);
    if (membership !== "owner") return { ok: false, message: "คุณไม่มีสิทธิ์แก้ไขร้านนี้" };
  }
  const upload = await uploadCampusImage(supabase, user.id, "canteen", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  const payload: Record<string, unknown> = {
    name,
    shop_no: shopNo,
    status,
    location_id: locationId,
    food_type: foodType,
    description,
    contact_phone: contactPhone,
    order_cutoff_minutes: cutoff,
    accepting_orders: acceptingOrders,
  };
  if (upload?.ok) payload.image_path = upload.path;

  if (id) {
    const { error } = await supabase.from("canteen_shops").update(payload).eq("id", id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { data, error } = await supabase
      .from("canteen_shops")
      .insert({ ...payload, created_by: user.id })
      .select("id")
      .single();
    if (error) return { ok: false, message: error.message };
    await supabase.from("canteen_shop_members").insert({ shop_id: data.id, profile_id: user.id, member_role: "owner" });
  }
  revalidateCanteen();
  return { ok: true, message: id ? "บันทึกร้านเรียบร้อยแล้ว" : "สร้างร้านเรียบร้อยแล้ว" };
}

export async function saveMenuItem(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!hasPermission(user, "canteen.manage") && user.role !== "canteen_vendor") {
    return { ok: false, message: "คุณไม่มีสิทธิ์จัดการเมนู" };
  }
  const id = formString(formData, "id");
  const shopId = formString(formData, "shop_id");
  const name = formString(formData, "name");
  const price = parseAmount(formString(formData, "price"));
  const category = formString(formData, "category") || null;
  const description = formString(formData, "description") || null;
  if (!shopId) return { ok: false, message: "ไม่พบร้านค้า" };
  if (name.length < 2 || name.length > 120) return { ok: false, message: "ชื่อเมนูต้องมี 2-120 ตัวอักษร" };
  if (price === null || price < 0) return { ok: false, message: "ราคาต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป" };

  const supabase = await createClient();
  if (!hasPermission(user, "canteen.manage")) {
    const membership = await shopMembership(supabase, user.id, shopId);
    if (membership !== "owner") return { ok: false, message: "คุณไม่มีสิทธิ์จัดการเมนูของร้านนี้" };
  }
  if (id) {
    const { data: existing } = await supabase.from("canteen_menu_items").select("shop_id").eq("id", id).maybeSingle();
    if (!existing || existing.shop_id !== shopId) return { ok: false, message: "ไม่พบเมนูในร้านนี้" };
  }
  const upload = await uploadCampusImage(supabase, user.id, "canteen", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  const payload: Record<string, unknown> = {
    shop_id: shopId,
    name,
    price,
    category,
    description,
    is_available: formString(formData, "is_available") === "on",
    is_sold_out: formString(formData, "is_sold_out") === "on",
  };
  if (upload?.ok) payload.image_path = upload.path;

  const { error } = id
    ? await supabase.from("canteen_menu_items").update(payload).eq("id", id)
    : await supabase.from("canteen_menu_items").insert(payload);
  if (error) return { ok: false, message: error.message };
  revalidateCanteen();
  return { ok: true, message: "บันทึกเมนูเรียบร้อยแล้ว" };
}

export async function savePickupSlot(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!hasPermission(user, "canteen.manage") && user.role !== "canteen_vendor") {
    return { ok: false, message: "คุณไม่มีสิทธิ์จัดการรอบรับอาหาร" };
  }
  const id = formString(formData, "id");
  const shopId = formString(formData, "shop_id");
  const slotDate = formString(formData, "slot_date");
  const startTime = formString(formData, "start_time");
  const endTime = formString(formData, "end_time");
  const maxOrders = Number(formString(formData, "max_orders") || "20");
  if (!shopId || !slotDate || !startTime || !endTime) return { ok: false, message: "กรุณากรอกข้อมูลรอบรับให้ครบ" };
  if (startTime >= endTime) return { ok: false, message: "เวลาเริ่มต้องก่อนเวลาสิ้นสุด" };
  if (!Number.isInteger(maxOrders) || maxOrders < 1 || maxOrders > 500) return { ok: false, message: "จำนวนออเดอร์ต้องอยู่ระหว่าง 1-500" };

  const supabase = await createClient();
  if (!hasPermission(user, "canteen.manage")) {
    const membership = await shopMembership(supabase, user.id, shopId);
    if (membership !== "owner") return { ok: false, message: "คุณไม่มีสิทธิ์จัดการรอบรับของร้านนี้" };
  }
  if (id) {
    const { data: existing } = await supabase.from("canteen_pickup_slots").select("shop_id").eq("id", id).maybeSingle();
    if (!existing || existing.shop_id !== shopId) return { ok: false, message: "ไม่พบรอบรับในร้านนี้" };
  }
  const payload = {
    shop_id: shopId,
    slot_date: slotDate,
    start_time: startTime,
    end_time: endTime,
    max_orders: maxOrders,
    is_active: formString(formData, "is_active") === "on",
  };
  const { error } = id
    ? await supabase.from("canteen_pickup_slots").update(payload).eq("id", id)
    : await supabase.from("canteen_pickup_slots").insert(payload);
  if (error) return { ok: false, message: error.message };
  revalidateCanteen();
  return { ok: true, message: "บันทึกรอบรับอาหารเรียบร้อยแล้ว" };
}

export async function assignCanteenMember(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!hasPermission(user, "canteen.manage")) return { ok: false, message: "คุณไม่มีสิทธิ์กำหนดผู้ดูแลร้าน" };
  const shopId = formString(formData, "shop_id");
  const profileId = formString(formData, "profile_id");
  const memberRole = formString(formData, "member_role") || "staff";
  if (!shopId || !profileId) return { ok: false, message: "ข้อมูลไม่ครบถ้วน" };
  if (!["owner", "staff"].includes(memberRole)) return { ok: false, message: "บทบาทไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, status")
    .eq("id", profileId)
    .maybeSingle();
  if (!profile || profile.status !== "active" || profile.role !== "canteen_vendor") {
    return { ok: false, message: "มอบหมายได้เฉพาะบัญชีผู้ค้าโรงอาหารที่ใช้งานอยู่" };
  }
  const { error } = await supabase
    .from("canteen_shop_members")
    .upsert({ shop_id: shopId, profile_id: profileId, member_role: memberRole }, { onConflict: "shop_id,profile_id" });
  if (error) return { ok: false, message: error.message };
  revalidateCanteen();
  return { ok: true, message: "เพิ่มผู้ดูแลร้านเรียบร้อยแล้ว" };
}