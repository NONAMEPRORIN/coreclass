"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { isRole, isValidEmail } from "@/lib/validation";
import { formString, logActivity, notifyUsers } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types";

function revalidateMembers() {
  revalidatePath("/members");
  revalidatePath("/classes");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function saveMember(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();

  const id = formString(formData, "id");
  const fullName = formString(formData, "full_name");
  const role = formString(formData, "role");
  const status = formString(formData, "status");
  const classId = formString(formData, "class_id") || null;
  const effectiveClassId = role === "student" ? classId : null;

  const fieldErrors: Record<string, string> = {};
  if (!id) fieldErrors.id = "ไม่พบสมาชิก";
  if (fullName.length < 3) fieldErrors.full_name = "ชื่อต้องมีอย่างน้อย 3 ตัวอักษร";
  if (!isRole(role)) fieldErrors.role = "บทบาทไม่ถูกต้อง";
  if (status !== "active" && status !== "inactive") fieldErrors.status = "สถานะไม่ถูกต้อง";
  if (role === "student" && !classId) fieldErrors.class_id = "นักเรียนต้องอยู่ในห้องเรียน";
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }
  if (id === admin.id && (role !== "admin" || status !== "active")) {
    return { ok: false, message: "ไม่สามารถลดสิทธิ์หรือปิดการใช้งานบัญชีของตนเองได้" };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, full_name, role, status, class_id, email")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, message: "ไม่พบสมาชิกที่ต้องการแก้ไข" };
  if (existing.status === "pending") {
    return { ok: false, message: "บัญชีนี้รออนุมัติ กรุณาดำเนินการที่หน้าคำขอลงทะเบียน" };
  }

  const { data: registration } = await supabase
    .from("registration_requests")
    .select("status")
    .eq("profile_id", id)
    .maybeSingle();
  if (status === "active" && registration?.status === "rejected") {
    return { ok: false, message: "คำขอลงทะเบียนของบัญชีนี้ถูกปฏิเสธแล้ว ไม่สามารถเปิดใช้งานผ่านหน้าสมาชิกได้" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, role, status, class_id: effectiveClassId })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  // ensure the student has progress rows for every assignment in the new class
  if (role === "student" && effectiveClassId) {
    const { data: assignments } = await supabase.from("assignments").select("id").eq("class_id", effectiveClassId);
    if (assignments?.length) {
      await supabase.from("assignment_progress").upsert(
        assignments.map((assignment) => ({
          assignment_id: assignment.id,
          user_id: id,
          status: "pending" as const,
        })),
        { onConflict: "assignment_id,user_id", ignoreDuplicates: true },
      );
    }
  }

  const changes: string[] = [];
  if (existing.role !== role) changes.push(`บทบาทเป็น ${role}`);
  if (existing.status !== status) changes.push(status === "active" ? "เปิดใช้งานบัญชี" : "ปิดใช้งานบัญชี");
  if (existing.class_id !== effectiveClassId) changes.push("ปรับเปลี่ยนห้องเรียน");

  await notifyUsers(supabase, [id], {
    title: "ข้อมูลบัญชีของคุณถูกปรับปรุง",
    body: `ผู้ดูแลระบบได้${changes.join(", ") || "แก้ไขข้อมูลโปรไฟล์"}`,
    type: "account",
    link: "/profile",
    entityType: "profile",
    entityId: id,
  });
  await logActivity(
    supabase,
    admin.id,
    "member.updated",
    "profile",
    id,
    `แก้ไขสมาชิก ${existing.full_name}${changes.length ? `: ${changes.join(", ")}` : ""}`,
  );

  revalidateMembers();
  return { ok: true, message: "บันทึกข้อมูลสมาชิกเรียบร้อยแล้ว" };
}

export async function toggleMemberStatus(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรหัสสมาชิก" };
  if (id === admin.id) return { ok: false, message: "ไม่สามารถปิดการใช้งานบัญชีของตนเองได้" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, full_name, status")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, message: "ไม่พบสมาชิก" };
  if (existing.status === "pending") {
    return { ok: false, message: "บัญชีนี้รออนุมัติ กรุณาดำเนินการที่หน้าคำขอลงทะเบียน" };
  }

  const nextStatus = existing.status === "active" ? "inactive" : "active";
  if (nextStatus === "active") {
    const { data: registration } = await supabase
      .from("registration_requests")
      .select("status")
      .eq("profile_id", id)
      .maybeSingle();
    if (registration && registration.status !== "approved") {
      return { ok: false, message: "ไม่สามารถเปิดใช้งานบัญชีที่คำขอลงทะเบียนยังไม่ได้รับการอนุมัติ" };
    }
  }

  const { error } = await supabase.from("profiles").update({ status: nextStatus }).eq("id", id);
  if (error) return { ok: false, message: error.message };

  await notifyUsers(supabase, [id], {
    title: nextStatus === "active" ? "บัญชีของคุณถูกเปิดใช้งาน" : "บัญชีของคุณถูกปิดใช้งาน",
    body:
      nextStatus === "active"
        ? "คุณสามารถเข้าใช้งานระบบได้ตามปกติแล้ว"
        : "กรุณาติดต่อผู้ดูแลระบบหากต้องการกลับมาใช้งาน",
    type: "account",
    link: "/profile",
    entityType: "profile",
    entityId: id,
  });
  await logActivity(
    supabase,
    admin.id,
    "member.status_changed",
    "profile",
    id,
    `${nextStatus === "active" ? "เปิด" : "ปิด"}ใช้งานบัญชี ${existing.full_name}`,
  );

  revalidateMembers();
  return {
    ok: true,
    message: nextStatus === "active" ? "เปิดใช้งานบัญชีแล้ว" : "ปิดใช้งานบัญชีแล้ว",
  };
}

export async function createMember(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireAdmin();

  const fullName = formString(formData, "full_name");
  const email = formString(formData, "email").toLowerCase();
  const role = formString(formData, "role");
  const password = formString(formData, "password");
  const classId = formString(formData, "class_id") || null;

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 3) fieldErrors.full_name = "ชื่อต้องมีอย่างน้อย 3 ตัวอักษร";
  if (!isValidEmail(email)) fieldErrors.email = "รูปแบบอีเมลไม่ถูกต้อง";
  if (!isRole(role)) fieldErrors.role = "กรุณาเลือกบทบาท";
  if (password.length < 8) fieldErrors.password = "รหัสผ่านชั่วคราวต้องมีอย่างน้อย 8 ตัวอักษร";
  if (role === "student" && !classId) fieldErrors.class_id = "กรุณาเลือกห้องเรียน";
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke<{
    ok: boolean;
    message?: string;
    userId?: string;
  }>("admin-create-member", {
    body: { full_name: fullName, email, password, role, class_id: classId },
  });

  if (error) return { ok: false, message: `ไม่สามารถสร้างบัญชีได้: ${error.message}` };
  if (!data?.ok) return { ok: false, message: data?.message ?? "ไม่สามารถสร้างบัญชีได้" };

  revalidateMembers();
  return { ok: true, message: `สร้างบัญชี ${email} เรียบร้อยแล้ว` };
}

export async function deleteMemberData(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบรหัสสมาชิก" };
  if (id === admin.id) return { ok: false, message: "ไม่สามารถลบบัญชีของตนเองได้" };

  const supabase = await createClient();
  const { data: existing } = await supabase.from("profiles").select("id, full_name").eq("id", id).maybeSingle();
  if (!existing) return { ok: false, message: "ไม่พบสมาชิก" };

  const { data, error } = await supabase.functions.invoke<{ ok: boolean; message?: string }>(
    "admin-delete-member",
    { body: { user_id: id } },
  );
  if (error) return { ok: false, message: `ไม่สามารถลบบัญชีได้: ${error.message}` };
  if (!data?.ok) return { ok: false, message: data?.message ?? "ไม่สามารถลบบัญชีได้" };

  await logActivity(supabase, admin.id, "member.deleted", "profile", id, `ลบบัญชี ${existing.full_name}`);
  revalidateMembers();
  return { ok: true, message: "ลบบัญชีสมาชิกเรียบร้อยแล้ว" };
}

