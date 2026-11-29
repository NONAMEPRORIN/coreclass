"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { formString, logActivity, notifyUsers, staffCanAccessClass } from "@/lib/actions/helpers";
import { isAdmin } from "@/lib/permissions";
import { isHttpUrl } from "@/lib/validation";
import { truncate } from "@/lib/utils";
import type { ActionResult, ResourceCategory } from "@/types";

const BUCKET = "class-resources";
const MAX_BYTES = 20 * 1024 * 1024;

const ALLOWED_MIME: Record<string, ResourceCategory> = {
  "application/pdf": "document",
  "application/msword": "document",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "document",
  "application/vnd.ms-excel": "document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "document",
  "application/vnd.ms-powerpoint": "document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "document",
  "text/plain": "document",
  "text/csv": "document",
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/gif": "image",
};

function revalidateResources() {
  revalidatePath("/resources");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function saveResource(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const title = formString(formData, "title");
  const description = formString(formData, "description");
  const classId = formString(formData, "class_id") || null;
  const subjectId = formString(formData, "subject_id") || null;
  const link = formString(formData, "external_url");
  const file = formData.get("file");

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "ชื่อแหล่งเรียนรู้ต้องมีอย่างน้อย 3 ตัวอักษร";
  if (title.length > 160) fieldErrors.title = "ชื่อแหล่งเรียนรู้ต้องไม่เกิน 160 ตัวอักษร";
  if (!isAdmin(user) && !classId) fieldErrors.class_id = "ครูผู้สอนต้องเลือกห้องเรียน";

  const hasFile = file instanceof File && file.size > 0;
  if (hasFile && link) fieldErrors.external_url = "เลือกอัปโหลดไฟล์หรือแนบลิงก์อย่างใดอย่างหนึ่ง";
  if (!hasFile && !link) fieldErrors.file = "กรุณาเลือกไฟล์หรือแนบลิงก์ภายนอก";
  if (link && !isHttpUrl(link)) fieldErrors.external_url = "ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://";

  let category: ResourceCategory = "link";
  if (hasFile) {
    if (file.size > MAX_BYTES) fieldErrors.file = "ไฟล์ต้องมีขนาดไม่เกิน 20 MB";
    category = ALLOWED_MIME[file.type];
    if (!category) fieldErrors.file = "ไม่รองรับชนิดไฟล์นี้";
  }

  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();
  if (!isAdmin(user) && classId && !(await staffCanAccessClass(supabase, classId))) {
    return { ok: false, message: "คุณไม่มีสิทธิ์เพิ่มแหล่งเรียนรู้ในห้องเรียนนี้" };
  }

  if (subjectId) {
    const { data: subject } = await supabase.from("subjects").select("id, class_id").eq("id", subjectId).maybeSingle();
    if (!subject || subject.class_id !== classId) {
      return { ok: false, message: "วิชาที่เลือกต้องอยู่ในห้องเรียนเดียวกับแหล่งเรียนรู้" };
    }
  }

  let filePath: string | null = null;
  let uploadedPath: string | null = null;
  let fileName: string | null = null;
  let mimeType: string | null = null;
  let fileSize: number | null = null;

  if (hasFile) {
    const extensionMatch = /\.([a-z0-9]{1,10})$/i.exec(file.name);
    const extension = extensionMatch?.[1]?.toLowerCase() ?? "bin";
    const folder = classId ?? "school";
    const path = `${folder}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });
    if (uploadError) return { ok: false, message: `อัปโหลดไฟล์ไม่สำเร็จ: ${uploadError.message}` };
    uploadedPath = path;
    filePath = path;
    fileName = file.name.slice(0, 255);
    mimeType = file.type;
    fileSize = file.size;
  }

  const { data: created, error } = await supabase
    .from("resources")
    .insert({
      title,
      description: description || null,
      category,
      class_id: classId,
      subject_id: subjectId,
      file_path: filePath,
      external_url: filePath ? null : link,
      file_name: fileName,
      mime_type: mimeType,
      file_size: fileSize,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) {
    if (uploadedPath) await supabase.storage.from(BUCKET).remove([uploadedPath]);
    return { ok: false, message: error.message };
  }

  let recipientQuery = supabase.from("profiles").select("id").eq("status", "active").neq("id", user.id);
  if (classId) recipientQuery = recipientQuery.eq("class_id", classId);
  const { data: recipients } = await recipientQuery;

  await notifyUsers(
    supabase,
    (recipients ?? []).map((recipient) => recipient.id),
    {
      title: `แหล่งเรียนรู้ใหม่: ${title}`,
      body: truncate(description || fileName || link, 160),
      type: "resource",
      link: "/resources",
      entityType: "resource",
      entityId: created.id,
      dedupeKey: `resource:${created.id}`,
    },
  );
  await logActivity(supabase, user.id, "resource.created", "resource", created.id, `เพิ่มแหล่งเรียนรู้ "${title}"`);

  revalidateResources();
  return { ok: true, message: "เพิ่มแหล่งเรียนรู้และแจ้งเตือนแล้ว" };
}

export async function deleteResource(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบแหล่งเรียนรู้" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("resources")
    .select("id, title, file_path, created_by, class_id")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, message: "ไม่พบแหล่งเรียนรู้หรือคุณไม่มีสิทธิ์" };
  if (!isAdmin(user) && existing.created_by !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์ลบแหล่งเรียนรู้นี้" };
  }

  const { error } = await supabase.from("resources").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  if (existing.file_path) {
    await supabase.storage.from(BUCKET).remove([existing.file_path]);
  }
  await logActivity(supabase, user.id, "resource.deleted", "resource", id, `ลบแหล่งเรียนรู้ "${existing.title}"`);
  revalidateResources();
  return { ok: true, message: "ลบแหล่งเรียนรู้แล้ว" };
}

