"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { imageFile, uploadCampusImage } from "@/lib/actions/media";
import { formString, logActivity } from "@/lib/actions/helpers";
import { isMomentStatus, isMomentVisibility } from "@/lib/validation";
import type { ActionResult } from "@/types";

function revalidateMoments() {
  revalidatePath("/moments");
  revalidatePath("/dashboard");
}

function canManage(user: Awaited<ReturnType<typeof requireUser>>) {
  return hasPermission(user, "campus_moments.manage") || user.role === "teacher";
}

export async function saveMomentAlbum(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!canManage(user)) return { ok: false, message: "คุณไม่มีสิทธิ์สร้างอัลบั้มภาพกิจกรรม" };

  const id = formString(formData, "id");
  const title = formString(formData, "title");
  const description = formString(formData, "description") || null;
  const eventDate = formString(formData, "event_date");
  const visibility = formString(formData, "visibility") || "school";
  const status = formString(formData, "status") || "draft";

  const fieldErrors: Record<string, string> = {};
  if (title.length < 2 || title.length > 180) fieldErrors.title = "ชื่ออัลบั้มต้องมี 2-180 ตัวอักษร";
  if (!eventDate) fieldErrors.event_date = "กรุณาระบุวันที่จัดกิจกรรม";
  if (!isMomentVisibility(visibility)) fieldErrors.visibility = "การมองเห็นไม่ถูกต้อง";
  if (!isMomentStatus(status)) fieldErrors.status = "สถานะไม่ถูกต้อง";
  if (Object.keys(fieldErrors).length) return { ok: false, message: "กรุณาตรวจสอบข้อมูล", fieldErrors };

  const supabase = await createClient();
  const upload = await uploadCampusImage(supabase, user.id, "moments", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  const payload: Record<string, unknown> = {
    title,
    description,
    event_date: eventDate,
    visibility,
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
  };
  if (upload?.ok) payload.cover_path = upload.path;

  let albumId = id;
  if (id) {
    const { error } = await supabase.from("campus_moment_albums").update(payload).eq("id", id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { data, error } = await supabase
      .from("campus_moment_albums")
      .insert({ ...payload, created_by: user.id })
      .select("id")
      .single();
    if (error) return { ok: false, message: error.message };
    albumId = data.id;
  }

  const files = formData.getAll("photos").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length) {
    for (const [index, file] of files.slice(0, 20).entries()) {
      const photoUpload = await uploadCampusImage(supabase, user.id, "moments", file);
      if (!photoUpload?.ok) continue;
      await supabase.from("campus_moment_photos").insert({
        album_id: albumId,
        storage_path: photoUpload.path,
        caption: formString(formData, "caption") || null,
        position: index,
        created_by: user.id,
      });
    }
  }

  await logActivity(supabase, user.id, id ? "moments.updated" : "moments.created", "campus_moment_album", albumId, title);
  revalidateMoments();
  return { ok: true, message: "บันทึกอัลบั้มภาพเรียบร้อยแล้ว" };
}

export async function deleteMomentPhoto(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const photoId = formString(formData, "photo_id");
  if (!photoId || !canManage(user)) return { ok: false, message: "คุณไม่มีสิทธิ์ลบภาพนี้" };
  const supabase = await createClient();
  const { data: photo } = await supabase
    .from("campus_moment_photos")
    .select("storage_path, album_id")
    .eq("id", photoId)
    .maybeSingle();
  const { error } = await supabase.from("campus_moment_photos").delete().eq("id", photoId);
  if (error) return { ok: false, message: error.message };
  if (photo?.storage_path) await supabase.storage.from("campus-media").remove([photo.storage_path]);
  revalidateMoments();
  return { ok: true, message: "ลบภาพเรียบร้อยแล้ว" };
}