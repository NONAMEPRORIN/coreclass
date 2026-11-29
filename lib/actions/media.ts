import type { SupabaseClient } from "@supabase/supabase-js";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export type UploadResult = { ok: true; path: string } | { ok: false; message: string };

/** Uploads an image to the private campus-media bucket and returns its object path. */
export async function uploadCampusImage(
  supabase: SupabaseClient,
  userId: string,
  folder: string,
  file: File | null,
): Promise<UploadResult | null> {
  if (!file || file.size === 0) return null;
  if (!IMAGE_TYPES.has(file.type)) return { ok: false, message: "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG, WEBP หรือ GIF" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, message: "ไฟล์รูปภาพต้องมีขนาดไม่เกิน 10 MB" };

  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  // Storage RLS requires the first folder to be the uploader's user id.
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("campus-media").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) return { ok: false, message: `อัปโหลดรูปไม่สำเร็จ: ${error.message}` };
  return { ok: true, path };
}

export function imageFile(formData: FormData, key = "image") {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : null;
}