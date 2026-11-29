"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { formString, logActivity, notifyUsers } from "@/lib/actions/helpers";
import { isAdmin } from "@/lib/permissions";
import { parseDateTimeInput, truncate } from "@/lib/utils";
import type {
  ActionResult,
  AnnouncementCategory,
  AnnouncementPriority,
  AnnouncementStatus,
} from "@/types";

const COVER_BUCKET = "announcement-covers";
const MAX_COVER_BYTES = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const CATEGORIES: AnnouncementCategory[] = ["general", "academic", "activity", "finance", "event"];
const PRIORITIES: AnnouncementPriority[] = ["normal", "important", "urgent"];
const STATUSES: AnnouncementStatus[] = ["draft", "published", "archived"];

function revalidateAnnouncements() {
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

function oneOf<T extends string>(value: string, values: readonly T[]): value is T {
  return (values as readonly string[]).includes(value);
}

function coverPathFromUrl(url: string | null) {
  if (!url) return null;
  const marker = `/object/public/${COVER_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(url.slice(index + marker.length).split("?")[0]);
}

async function assertTeacherClassAccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  classId: string,
) {
  const [{ data: room }, { data: subject }] = await Promise.all([
    supabase.from("classes").select("homeroom_teacher_id").eq("id", classId).maybeSingle(),
    supabase
      .from("subjects")
      .select("id")
      .eq("class_id", classId)
      .eq("teacher_id", userId)
      .maybeSingle(),
  ]);

  return room?.homeroom_teacher_id === userId || Boolean(subject);
}

async function safeRemoveCover(
  supabase: Awaited<ReturnType<typeof createClient>>,
  url: string | null,
) {
  const path = coverPathFromUrl(url);
  if (!path) return;
  await supabase.storage.from(COVER_BUCKET).remove([path]);
}

async function notifyAnnouncement(
  supabase: Awaited<ReturnType<typeof createClient>>,
  options: {
    actorId: string;
    announcementId: string;
    title: string;
    body: string;
    classId: string | null;
  },
) {
  let query = supabase
    .from("profiles")
    .select("id")
    .eq("status", "active")
    .neq("id", options.actorId);

  if (options.classId) query = query.eq("class_id", options.classId);

  const { data: recipients } = await query;
  const ids = (recipients ?? []).map((recipient) => recipient.id);
  await notifyUsers(supabase, ids, {
    title: `ประกาศใหม่: ${options.title}`,
    body: truncate(options.body.replace(/\s+/g, " "), 160),
    type: "announcement",
    link: `/announcements?open=${options.announcementId}`,
    entityType: "announcement",
    entityId: options.announcementId,
  });
}


export async function saveAnnouncement(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireStaff();

  const id = formString(formData, "id");
  const title = formString(formData, "title");
  const summary = formString(formData, "summary");
  const body = formString(formData, "body");
  const categoryValue = formString(formData, "category") || "general";
  const priorityValue = formString(formData, "priority") || "normal";
  const statusValue = formString(formData, "status") || "draft";
  const classId = formString(formData, "class_id") || null;
  const publishAtValue = formString(formData, "publish_at");
  const expiresAtValue = formString(formData, "expires_at");

  const fieldErrors: Record<string, string> = {};

  if (title.length < 3) fieldErrors.title = "หัวข้อประกาศต้องมีอย่างน้อย 3 ตัวอักษร";
  if (title.length > 160) fieldErrors.title = "หัวข้อประกาศต้องไม่เกิน 160 ตัวอักษร";
  if (summary.length > 280) fieldErrors.summary = "คำโปรยต้องไม่เกิน 280 ตัวอักษร";
  if (!body) fieldErrors.body = "กรุณากรอกเนื้อหาประกาศ";

  const category: AnnouncementCategory = oneOf(categoryValue, CATEGORIES) ? categoryValue : "general";
  const priority: AnnouncementPriority = oneOf(priorityValue, PRIORITIES) ? priorityValue : "normal";
  const status: AnnouncementStatus = oneOf(statusValue, STATUSES) ? statusValue : "draft";

  const publishAt = publishAtValue ? parseDateTimeInput(publishAtValue) : new Date();
  const expiresAt = expiresAtValue ? parseDateTimeInput(expiresAtValue) : null;

  if (Number.isNaN(publishAt.getTime())) fieldErrors.publish_at = "วันและเวลาเผยแพร่ไม่ถูกต้อง";
  if (expiresAt && Number.isNaN(expiresAt.getTime())) fieldErrors.expires_at = "วันหมดอายุไม่ถูกต้อง";
  if (expiresAt && !Number.isNaN(expiresAt.getTime()) && expiresAt <= publishAt) {
    fieldErrors.expires_at = "วันหมดอายุต้องอยู่หลังเวลาเผยแพร่";
  }

  if (user.role === "teacher" && !classId) {
    fieldErrors.class_id = "ครูผู้สอนต้องเลือกห้องเรียนสำหรับประกาศ";
  }

  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();

  if (!isAdmin(user) && classId && !(await assertTeacherClassAccess(supabase, user.id, classId))) {
    return { ok: false, message: "คุณไม่มีสิทธิ์ประกาศในห้องเรียนที่เลือก" };
  }

  const { data: existing } = id
    ? await supabase
        .from("announcements")
        .select("id, title, status, cover_url, created_by, class_id, publish_at")
        .eq("id", id)
        .maybeSingle()
    : { data: null };

  if (id && !existing) return { ok: false, message: "ไม่พบประกาศที่ต้องการแก้ไข หรือคุณไม่มีสิทธิ์" };
  if (existing && !isAdmin(user) && existing.created_by !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์แก้ไขประกาศนี้" };
  }

  const cover = formData.get("cover");
  let coverUrl = existing?.cover_url ?? null;
  let uploadedPath: string | null = null;

  if (cover instanceof File && cover.size > 0) {
    const extension = IMAGE_EXTENSIONS[cover.type];
    if (!extension) {
      return { ok: false, message: "รองรับเฉพาะรูปภาพ JPG, PNG, WEBP หรือ GIF" };
    }
    if (cover.size > MAX_COVER_BYTES) {
      return { ok: false, message: "รูปภาพต้องมีขนาดไม่เกิน 5 MB" };
    }

    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(COVER_BUCKET).upload(path, cover, {
      contentType: cover.type,
      cacheControl: "31536000",
      upsert: false,
    });

    if (uploadError) return { ok: false, message: `อัปโหลดรูปภาพไม่สำเร็จ: ${uploadError.message}` };

    uploadedPath = path;
    coverUrl = supabase.storage.from(COVER_BUCKET).getPublicUrl(path).data.publicUrl;
  } else if (formString(formData, "remove_cover") === "1") {
    coverUrl = null;
  }

  const payload = {
    title,
    summary: summary || null,
    body,
    cover_url: coverUrl,
    category,
    priority,
    status,
    publish_at: publishAt.toISOString(),
    expires_at: expiresAt ? expiresAt.toISOString() : null,
    class_id: classId,
  };

  let announcementId = id;

  if (id) {
    const { error } = await supabase.from("announcements").update(payload).eq("id", id);
    if (error) {
      if (uploadedPath) await supabase.storage.from(COVER_BUCKET).remove([uploadedPath]);
      return { ok: false, message: error.message };
    }
    if (existing?.cover_url && existing.cover_url !== coverUrl) {
      await safeRemoveCover(supabase, existing.cover_url);
    }
    await logActivity(supabase, user.id, "announcement.updated", "announcement", id, `แก้ไขประกาศ "${title}"`);
  } else {
    const { data: created, error } = await supabase
      .from("announcements")
      .insert({ ...payload, created_by: user.id })
      .select("id")
      .single();

    if (error) {
      if (uploadedPath) await supabase.storage.from(COVER_BUCKET).remove([uploadedPath]);
      return { ok: false, message: error.message };
    }
    announcementId = created.id;
    await logActivity(
      supabase,
      user.id,
      "announcement.created",
      "announcement",
      created.id,
      `สร้างประกาศ "${title}"`,
    );
  }

  const justPublished = status === "published" && publishAt.getTime() <= Date.now();
  const wasPublished = existing?.status === "published";
  if (justPublished && !wasPublished && announcementId) {
    await notifyAnnouncement(supabase, {
      actorId: user.id,
      announcementId,
      title,
      body: summary || body,
      classId,
    });
  }

  revalidateAnnouncements();
  return {
    ok: true,
    message:
      status === "published" && publishAt.getTime() > Date.now()
        ? "บันทึกประกาศและตั้งเวลาเผยแพร่แล้ว"
        : id
          ? "แก้ไขประกาศเรียบร้อยแล้ว"
          : "สร้างประกาศเรียบร้อยแล้ว",
  };
}

export async function setAnnouncementStatus(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  const statusValue = formString(formData, "status");

  if (!id) return { ok: false, message: "ไม่พบประกาศ" };
  if (!oneOf(statusValue, STATUSES)) return { ok: false, message: "สถานะประกาศไม่ถูกต้อง" };
  const status: AnnouncementStatus = statusValue;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("announcements")
    .select("id, title, status, summary, body, created_by, class_id")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, message: "ไม่พบประกาศหรือคุณไม่มีสิทธิ์" };
  if (!isAdmin(user) && existing.created_by !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์จัดการประกาศนี้" };
  }

  const payload = status === "published" ? { status, publish_at: new Date().toISOString() } : { status };

  const { error } = await supabase.from("announcements").update(payload).eq("id", id);
  if (error) return { ok: false, message: error.message };

  const labels: Record<AnnouncementStatus, string> = {
    draft: "ย้ายประกาศเป็นฉบับร่าง",
    published: "เผยแพร่ประกาศ",
    archived: "เก็บประกาศถาวร",
  };

  await logActivity(
    supabase,
    user.id,
    `announcement.${status}`,
    "announcement",
    id,
    `${labels[status]} "${existing.title}"`,
  );

  if (status === "published" && existing.status !== "published") {
    await notifyAnnouncement(supabase, {
      actorId: user.id,
      announcementId: id,
      title: existing.title,
      body: existing.summary || existing.body,
      classId: existing.class_id,
    });
  }

  revalidateAnnouncements();
  return { ok: true, message: `${labels[status]}แล้ว` };
}

export async function deleteAnnouncement(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบประกาศ" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("announcements")
    .select("id, title, cover_url, created_by")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, message: "ไม่พบประกาศหรือคุณไม่มีสิทธิ์" };
  if (!isAdmin(user) && existing.created_by !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์ลบประกาศนี้" };
  }

  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  await safeRemoveCover(supabase, existing.cover_url);
  await logActivity(
    supabase,
    user.id,
    "announcement.deleted",
    "announcement",
    id,
    `ลบประกาศ "${existing.title}"`,
  );

  revalidateAnnouncements();
  return { ok: true, message: "ลบประกาศเรียบร้อยแล้ว" };
}
