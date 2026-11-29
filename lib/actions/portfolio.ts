"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { imageFile, uploadCampusImage } from "@/lib/actions/media";
import { formString, logActivity } from "@/lib/actions/helpers";
import { isPortfolioItemType, isPortfolioVisibility } from "@/lib/validation";
import type { ActionResult } from "@/types";

function revalidatePortfolio() {
  revalidatePath("/portfolio");
  revalidatePath("/profile");
}

function parseList(value: string) {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export async function savePortfolio(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, message: "พอร์ตโฟลิโอเปิดใช้งานสำหรับบัญชีนักเรียน" };
  const headline = formString(formData, "headline") || null;
  const bio = formString(formData, "bio") || null;
  const visibility = formString(formData, "visibility") || "private";
  const interests = parseList(formString(formData, "interests"));
  const skills = parseList(formString(formData, "skills"));

  if (!isPortfolioVisibility(visibility)) return { ok: false, message: "การมองเห็นไม่ถูกต้อง" };
  if (headline && headline.length > 160) return { ok: false, message: "คำโปรยต้องไม่เกิน 160 ตัวอักษร" };
  if (bio && bio.length > 2000) return { ok: false, message: "แนะนำตัวต้องไม่เกิน 2,000 ตัวอักษร" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("student_portfolios")
    .select("profile_id, share_slug")
    .eq("profile_id", user.id)
    .maybeSingle();

  const shareSlug =
    existing?.share_slug ??
    (visibility === "public" ? `${user.id.slice(0, 8)}-${crypto.randomUUID().slice(0, 6)}` : null);

  const { error } = await supabase.from("student_portfolios").upsert(
    {
      profile_id: user.id,
      headline,
      bio,
      visibility,
      interests,
      skills,
      share_slug: shareSlug,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "profile_id" },
  );
  if (error) return { ok: false, message: error.message };

  await logActivity(supabase, user.id, "portfolio.updated", "student_portfolio", user.id, "อัปเดตพอร์ตโฟลิโอ");
  revalidatePortfolio();
  return { ok: true, message: "บันทึกพอร์ตโฟลิโอเรียบร้อยแล้ว" };
}

export async function savePortfolioItem(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, message: "พอร์ตโฟลิโอเปิดใช้งานสำหรับบัญชีนักเรียน" };
  const id = formString(formData, "id");
  const title = formString(formData, "title");
  const description = formString(formData, "description") || null;
  const itemType = formString(formData, "item_type") || "activity";
  const externalUrl = formString(formData, "external_url") || null;
  const issuedOn = formString(formData, "issued_on") || null;
  const isFeatured = formString(formData, "is_featured") === "on";

  if (title.length < 2 || title.length > 180) return { ok: false, message: "ชื่อผลงานต้องมี 2-180 ตัวอักษร" };
  if (!isPortfolioItemType(itemType)) return { ok: false, message: "ประเภทผลงานไม่ถูกต้อง" };
  if (externalUrl) {
    try {
      const parsed = new URL(externalUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("bad protocol");
    } catch {
      return { ok: false, message: "ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://" };
    }
  }

  const supabase = await createClient();
  const upload = await uploadCampusImage(supabase, user.id, "portfolio", imageFile(formData));
  if (upload && !upload.ok) return { ok: false, message: upload.message };

  const payload: Record<string, unknown> = {
    profile_id: user.id,
    title,
    description,
    item_type: itemType,
    external_url: externalUrl,
    issued_on: issuedOn,
    is_featured: isFeatured,
    updated_at: new Date().toISOString(),
  };
  if (upload?.ok) payload.media_path = upload.path;

  const { error } = id
    ? await supabase.from("portfolio_items").update(payload).eq("id", id).eq("profile_id", user.id)
    : await supabase.from("portfolio_items").insert(payload);
  if (error) return { ok: false, message: error.message };

  revalidatePortfolio();
  return { ok: true, message: "บันทึกผลงานเรียบร้อยแล้ว" };
}

export async function deletePortfolioItem(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, message: "พอร์ตโฟลิโอเปิดใช้งานสำหรับบัญชีนักเรียน" };
  const id = formString(formData, "id");
  if (!id) return { ok: false, message: "ไม่พบผลงาน" };
  const supabase = await createClient();
  const { error } = await supabase.from("portfolio_items").delete().eq("id", id).eq("profile_id", user.id);
  if (error) return { ok: false, message: error.message };
  revalidatePortfolio();
  return { ok: true, message: "ลบผลงานเรียบร้อยแล้ว" };
}