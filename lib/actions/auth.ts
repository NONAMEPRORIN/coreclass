"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isStrongPassword, isValidEmail, messageFromError } from "@/lib/validation";
import type { ActionResult } from "@/types";

export async function signIn(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  if (!isValidEmail(email)) return { ok: false, message: "รูปแบบอีเมลไม่ถูกต้อง" };
  if (!password) return { ok: false, message: "กรุณากรอกรหัสผ่าน" };

  const supabase = await createClient();
  const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const message =
      /invalid login credentials/i.test(error.message)
        ? "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
        : /email not confirmed/i.test(error.message)
          ? "อีเมลนี้ยังไม่ได้รับการยืนยัน กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"
          : error.message;
    return { ok: false, message };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", signInData.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return { ok: false, message: "ไม่พบข้อมูลบัญชี กรุณาติดต่อผู้ดูแลระบบ" };
  }

  if (profile.status === "pending") {
    revalidatePath("/", "layout");
    redirect("/pending");
  }

  if (profile.status === "inactive") {
    const { data: request } = await supabase
      .from("registration_requests")
      .select("status")
      .eq("profile_id", signInData.user.id)
      .maybeSingle();

    if (request?.status === "rejected") {
      revalidatePath("/", "layout");
      redirect("/pending");
    }

    await supabase.auth.signOut();
    return { ok: false, message: "บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ" };
  }

  const destination = next.startsWith("/") && !next.startsWith("//") && next !== "/pending" ? next : "/dashboard";
  revalidatePath("/", "layout");
  redirect(destination);
}

export async function signUp(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");
  const requestedClassId = String(formData.get("class_id") ?? "").trim();

  if (fullName.length < 3) return { ok: false, message: "กรุณากรอกชื่อ-นามสกุลอย่างน้อย 3 ตัวอักษร" };
  if (!isValidEmail(email)) return { ok: false, message: "รูปแบบอีเมลไม่ถูกต้อง" };
  if (!isStrongPassword(password)) {
    return { ok: false, message: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร และประกอบด้วยตัวอักษรกับตัวเลข" };
  }
  if (password !== confirmPassword) return { ok: false, message: "รหัสผ่านยืนยันไม่ตรงกัน" };

  const supabase = await createClient();

  if (requestedClassId) {
    const { data: options, error: optionsError } = await supabase.rpc("get_registration_class_options");
    if (optionsError) {
      return { ok: false, message: "ไม่สามารถตรวจสอบรายการห้องเรียนได้ กรุณาลองใหม่" };
    }
    const classes = (options ?? []) as { id: string }[];
    if (!classes.some((room) => room.id === requestedClassId)) {
      return { ok: false, message: "ไม่พบห้องเรียนที่เลือก กรุณาเลือกใหม่" };
    }
  }

  let destination = "/pending";

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          requested_class_id: requestedClassId || null,
        },
      },
    });
    if (error) {
      return {
        ok: false,
        message: /already registered|already exists/i.test(error.message)
          ? "อีเมลนี้ถูกใช้งานแล้ว"
          : error.message,
      };
    }
    if (!data.session) {
      return {
        ok: true,
        message:
          "สมัครสมาชิกสำเร็จ กรุณายืนยันอีเมล แล้วเข้าสู่ระบบเพื่อติดตามสถานะการอนุมัติจากครูประจำชั้นหรือผู้ดูแลระบบ",
      };
    }

    if (!data.user) {
      return { ok: false, message: "ไม่พบข้อมูลบัญชี กรุณาติดต่อผู้ดูแลระบบ" };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("status")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.status === "active") destination = "/dashboard";
  } catch (error) {
    return { ok: false, message: messageFromError(error) };
  }

  revalidatePath("/", "layout");
  redirect(destination);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
