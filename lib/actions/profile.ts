"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { isStrongPassword, messageFromError } from "@/lib/validation";
import { formString, logActivity } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

export async function saveProfile(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const fullName = formString(formData, "full_name");
  const avatarUrl = formString(formData, "avatar_url");

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 3) fieldErrors.full_name = "ชื่อต้องมีอย่างน้อย 3 ตัวอักษร";
  if (fullName.length > 120) fieldErrors.full_name = "ชื่อต้องไม่เกิน 120 ตัวอักษร";
  if (avatarUrl && !/^https?:\/\/.+/i.test(avatarUrl)) {
    fieldErrors.avatar_url = "ลิงก์รูปภาพต้องขึ้นต้นด้วย http:// หรือ https://";
  }
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, avatar_url: avatarUrl || null })
    .eq("id", user.id);

  if (error) return { ok: false, message: error.message };

  await supabase.auth.updateUser({ data: { full_name: fullName } });
  await logActivity(supabase, user.id, "profile.updated", "profile", user.id, "อัปเดตข้อมูลโปรไฟล์ของตนเอง");

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
  return { ok: true, message: "บันทึกโปรไฟล์เรียบร้อยแล้ว" };
}

export async function changePassword(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const currentPassword = formString(formData, "current_password");
  const newPassword = formString(formData, "new_password");
  const confirmPassword = formString(formData, "confirm_password");

  if (!currentPassword) return { ok: false, message: "กรุณากรอกรหัสผ่านปัจจุบัน" };
  if (!isStrongPassword(newPassword)) {
    return { ok: false, message: "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร และมีทั้งตัวอักษรกับตัวเลข" };
  }
  if (newPassword !== confirmPassword) return { ok: false, message: "รหัสผ่านใหม่ยืนยันไม่ตรงกัน" };
  if (newPassword === currentPassword) return { ok: false, message: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม" };

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (verifyError) return { ok: false, message: "รหัสผ่านปัจจุบันไม่ถูกต้อง" };

  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, message: error.message };
    await logActivity(supabase, user.id, "profile.password_changed", "profile", user.id, "เปลี่ยนรหัสผ่าน");
  } catch (error) {
    return { ok: false, message: messageFromError(error) };
  }

  return { ok: true, message: "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว" };
}
