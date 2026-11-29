"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff, requireUser } from "@/lib/auth";
import { formString, logActivity, notifyUsers, staffCanAccessClass } from "@/lib/actions/helpers";
import { parseDateTimeInput } from "@/lib/utils";
import type { ActionResult } from "@/types";

function revalidatePolls() {
  revalidatePath("/polls");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

type PollRpcResult = { ok?: boolean; poll_id?: string; message?: string };

export async function createPoll(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const classId = formString(formData, "class_id");
  const title = formString(formData, "title");
  const description = formString(formData, "description");
  const closesInput = formString(formData, "closes_at");
  const isAnonymous = formString(formData, "is_anonymous") === "1";
  const options = formData
    .getAll("options")
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);

  const fieldErrors: Record<string, string> = {};
  if (!classId) fieldErrors.class_id = "กรุณาเลือกห้องเรียน";
  if (title.length < 3) fieldErrors.title = "ชื่อโพลต้องมีอย่างน้อย 3 ตัวอักษร";
  if (title.length > 160) fieldErrors.title = "ชื่อโพลต้องไม่เกิน 160 ตัวอักษร";
  if (options.length < 2) fieldErrors.options = "ต้องมีอย่างน้อย 2 ตัวเลือก";
  if (options.length > 8) fieldErrors.options = "ต้องมีไม่เกิน 8 ตัวเลือก";
  if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
    fieldErrors.options = "ตัวเลือกต้องไม่ซ้ำกัน";
  }
  const closesAt = parseDateTimeInput(closesInput);
  if (!closesInput || Number.isNaN(closesAt.getTime()) || closesAt.getTime() <= Date.now()) {
    fieldErrors.closes_at = "กำหนดปิดโพลต้องอยู่ในอนาคต";
  }
  if (Object.keys(fieldErrors).length) {
    return { ok: false, message: "กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors };
  }

  const supabase = await createClient();
  if (!(await staffCanAccessClass(supabase, classId))) {
    return { ok: false, message: "คุณไม่มีสิทธิ์สร้างโพลในห้องเรียนนี้" };
  }

  const { data, error } = await supabase.rpc("classroom_poll_create", {
    p_class_id: classId,
    p_title: title,
    p_description: description || null,
    p_closes_at: closesAt.toISOString(),
    p_is_anonymous: isAnonymous,
    p_options: options,
  });

  if (error) return { ok: false, message: error.message };
  const result = data as unknown as PollRpcResult;
  if (!result?.ok || !result.poll_id) return { ok: false, message: result?.message ?? "สร้างโพลไม่สำเร็จ" };

  const { data: recipients } = await supabase
    .from("profiles")
    .select("id")
    .eq("class_id", classId)
    .eq("role", "student")
    .eq("status", "active")
    .neq("id", user.id);

  await notifyUsers(
    supabase,
    (recipients ?? []).map((recipient) => recipient.id),
    {
      title: `โพลใหม่: ${title}`,
      body: `เปิดรับความคิดเห็นถึง ${closesAt.toLocaleString("th-TH")}${isAnonymous ? " • โหวตแบบไม่ระบุตัวตน" : ""}`,
      type: "poll",
      link: "/polls",
      entityType: "classroom_poll",
      entityId: result.poll_id,
      dedupeKey: `classroom_poll:${result.poll_id}`,
    },
  );

  await logActivity(supabase, user.id, "poll.created", "classroom_poll", result.poll_id, `สร้างโพล "${title}"`);
  revalidatePolls();
  return { ok: true, message: "สร้างโพลและแจ้งเตือนนักเรียนแล้ว" };
}

export async function votePoll(formData: FormData): Promise<ActionResult> {
  await requireUser();
  const pollId = formString(formData, "poll_id");
  const optionId = formString(formData, "option_id");
  if (!pollId || !optionId) return { ok: false, message: "ข้อมูลการโหวตไม่ครบถ้วน" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("classroom_poll_vote", {
    p_poll: pollId,
    p_option: optionId,
  });
  if (error) return { ok: false, message: error.message };
  const result = data as unknown as PollRpcResult;
  if (!result?.ok) return { ok: false, message: result?.message ?? "บันทึกคะแนนโหวตไม่สำเร็จ" };

  revalidatePolls();
  return { ok: true, message: result.message ?? "บันทึกคะแนนโหวตแล้ว" };
}

export async function closePoll(formData: FormData): Promise<ActionResult> {
  const user = await requireStaff();
  const pollId = formString(formData, "poll_id");
  if (!pollId) return { ok: false, message: "ไม่พบโพล" };

  const supabase = await createClient();
  const { data: poll } = await supabase
    .from("classroom_polls")
    .select("id, title, created_by, class_id")
    .eq("id", pollId)
    .maybeSingle();
  if (!poll) return { ok: false, message: "ไม่พบโพลหรือคุณไม่มีสิทธิ์" };
  if (user.role !== "admin" && poll.created_by !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์ปิดโพลนี้" };
  }

  const { data, error } = await supabase.rpc("classroom_poll_close", { p_poll: pollId });
  if (error) return { ok: false, message: error.message };
  const result = data as unknown as PollRpcResult;
  if (!result?.ok) return { ok: false, message: result?.message ?? "ปิดโพลไม่สำเร็จ" };

  await logActivity(supabase, user.id, "poll.closed", "classroom_poll", pollId, `ปิดโพล "${poll.title}"`);
  revalidatePolls();
  return { ok: true, message: "ปิดโพลแล้ว" };
}
