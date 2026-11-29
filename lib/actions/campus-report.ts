"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { imageFile, uploadCampusImage } from "@/lib/actions/media";
import { formString, logActivity, notifyUsers } from "@/lib/actions/helpers";
import { isCampusReportCategory, isCampusReportPriority, isCampusReportStatus } from "@/lib/validation";
import type { ActionResult } from "@/types";

function revalidateReports() {
  revalidatePath("/campus-report");
  revalidatePath("/dashboard");
}

export async function createCampusReport(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const title = formString(formData, "title");
  const description = formString(formData, "description");
  const category = formString(formData, "category");
  const priority = formString(formData, "priority") || "medium";
  const locationId = formString(formData, "location_id") || null;

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3 || title.length > 180) fieldErrors.title = "หัวเรื่องต้องมี 3-180 ตัวอักษร";
  if (description.length < 5 || description.length > 4000)
    fieldErrors.description = "รายละเอียดต้องมี 5-4,000 ตัวอักษร";
  if (!isCampusReportCategory(category)) fieldErrors.category = "เลือกหมวดหมู่ให้ถูกต้อง";
  if (!isCampusReportPriority(priority)) fieldErrors.priority = "เลือกความเร่งด่วนให้ถูกต้อง";
  if (Object.keys(fieldErrors).length) return { ok: false, message: "กรุณาตรวจสอบข้อมูล", fieldErrors };

  const supabase = await createClient();
  const upload = await uploadCampusImage(supabase, user.id, "campus-reports", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  const { data, error } = await supabase
    .from("campus_reports")
    .insert({
      reporter_id: user.id,
      title,
      description,
      category,
      priority,
      location_id: locationId,
      image_path: upload?.ok ? upload.path : null,
      status: "submitted",
    })
    .select("id, ticket_no")
    .single();
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, "campus_report.created", "campus_report", data.id, `แจ้งปัญหา: ${title}`);
  revalidateReports();
  return { ok: true, message: `ส่งเรื่องเรียบร้อย เลขที่ ${data.ticket_no}` };
}

export async function updateCampusReport(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!hasPermission(user, "campus_report.manage")) return { ok: false, message: "คุณไม่มีสิทธิ์จัดการเรื่องแจ้งปัญหา" };

  const reportId = formString(formData, "report_id");
  const status = formString(formData, "status") || null;
  const priority = formString(formData, "priority") || null;
  const note = formString(formData, "note");
  const isInternal = formString(formData, "is_internal") === "on";
  const resolutionNote = formString(formData, "resolution_note") || null;
  const assignedTo = formString(formData, "assigned_to") || null;
  if (!reportId) return { ok: false, message: "ไม่พบเรื่องแจ้งปัญหา" };
  if (status && !isCampusReportStatus(status)) return { ok: false, message: "สถานะไม่ถูกต้อง" };
  if (priority && !isCampusReportPriority(priority)) return { ok: false, message: "ความเร่งด่วนไม่ถูกต้อง" };

  const supabase = await createClient();
  const { data: report } = await supabase
    .from("campus_reports")
    .select("id, reporter_id, title, status, priority, assigned_to")
    .eq("id", reportId)
    .maybeSingle();
  if (!report) return { ok: false, message: "ไม่พบเรื่องแจ้งปัญหา" };

  if (assignedTo) {
    const { data: assignee } = await supabase
      .from("profiles")
      .select("id, role, status")
      .eq("id", assignedTo)
      .maybeSingle();
    if (!assignee || assignee.status !== "active" || !["teacher", "school_staff"].includes(assignee.role)) {
      return { ok: false, message: "ผู้รับผิดชอบต้องเป็นครูหรือเจ้าหน้าที่ที่ใช้งานอยู่" };
    }
  }

  const upload = await uploadCampusImage(supabase, user.id, "campus-reports", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  const patch: Record<string, unknown> = {};
  if (status) {
    patch.status = status;
    if (status !== report.status) {
      patch.closed_at = status === "closed" || status === "resolved" ? new Date().toISOString() : null;
    }
  }
  if (priority) patch.priority = priority;
  if (resolutionNote) patch.resolution_note = resolutionNote;
  if (assignedTo !== report.assigned_to) patch.assigned_to = assignedTo;
  if (upload?.ok) patch.resolution_image_path = upload.path;

  if (Object.keys(patch).length) {
    const { error } = await supabase.from("campus_reports").update(patch).eq("id", reportId);
    if (error) return { ok: false, message: error.message };
  }

  const statusChanged = Boolean(status && status !== report.status);
  const priorityChanged = Boolean(priority && priority !== report.priority);
  const assignmentChanged = assignedTo !== report.assigned_to;
  const triggerWillLog = statusChanged || priorityChanged || assignmentChanged;

  if (triggerWillLog && note) {
    const { error } = await supabase.from("campus_report_updates").insert({
      report_id: reportId,
      author_id: user.id,
      status_from: null,
      status_to: null,
      note,
      image_path: upload?.ok ? upload.path : null,
      is_internal: isInternal,
    });
    if (error) return { ok: false, message: error.message };
  } else if (!triggerWillLog && (note || resolutionNote || upload?.ok)) {
    const { error } = await supabase.from("campus_report_updates").insert({
      report_id: reportId,
      author_id: user.id,
      status_from: null,
      status_to: null,
      note: note || (resolutionNote ? "อัปเดตผลการแก้ไข" : "แนบรูปผลการแก้ไข"),
      image_path: upload?.ok ? upload.path : null,
      is_internal: isInternal,
    });
    if (error) return { ok: false, message: error.message };
  }

  if (!triggerWillLog && !isInternal && (note || resolutionNote)) {
    await notifyUsers(supabase, [report.reporter_id], {
      title: "เรื่องแจ้งปัญหาได้รับการอัปเดต",
      body: note || resolutionNote || undefined,
      type: "campus_report",
      link: "/campus-report",
      entityType: "campus_report",
      entityId: reportId,
    });
  }
  if (assignedTo && assignedTo !== report.assigned_to) {
    await notifyUsers(supabase, [assignedTo], {
      title: "คุณได้รับมอบหมายเรื่องแจ้งปัญหา",
      body: report.title,
      type: "campus_report",
      link: "/campus-report",
      entityType: "campus_report",
      entityId: reportId,
    });
  }
  await logActivity(supabase, user.id, "campus_report.updated", "campus_report", reportId, `อัปเดตเรื่อง: ${report.title}`);
  revalidateReports();
  return { ok: true, message: "บันทึกการอัปเดตเรียบร้อยแล้ว" };
}