import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getCollectionData } from "@/lib/queries/treasury";
import { APP_TIMEZONE } from "@/lib/utils";

function escapeCsv(value: string | number | null | undefined) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const supabase = await createClient();
  const url = new URL(request.url);
  const classId = url.searchParams.get("class");
  const weekId = url.searchParams.get("week") ?? undefined;

  if (!classId) return new Response("ไม่พบห้องเรียน", { status: 400 });

  // ตรวจสิทธิ์ซ้ำที่ฝั่งเซิร์ฟเวอร์: ต้องเป็นผู้ดูแลการเงิน/ครูของห้อง/ผู้ดูแลระบบ
  const { count } = await supabase
    .from("treasury_officers")
    .select("id", { count: "exact", head: true })
    .eq("class_id", classId)
    .eq("user_id", user.id)
    .is("effective_to", null);

  const { data: homeroom } = await supabase
    .from("classes")
    .select("id")
    .eq("id", classId)
    .eq("homeroom_teacher_id", user.id)
    .maybeSingle();

  const allowed = user.role === "admin" || (count ?? 0) > 0 || Boolean(homeroom);
  if (!allowed) return new Response("Forbidden", { status: 403 });

  const data = await getCollectionData(classId, weekId);
  if (!data.selected) return new Response("ไม่พบรอบสัปดาห์", { status: 404 });

  const header = [
    "สัปดาห์",
    "วันเริ่มรอบ",
    "วันครบกำหนด",
    "นักเรียน",
    "ต้องชำระ",
    "ชำระแล้ว",
    "คงเหลือ",
    "สถานะ",
    "วันที่จ่ายจริง",
    "ผู้บันทึกรับเงิน",
    "หมายเหตุ",
  ];

  const rows = data.rows.map((row) => [
    row.week_no,
    row.starts_on,
    row.due_on,
    row.full_name,
    row.amount_due.toFixed(2),
    row.amount_paid.toFixed(2),
    Math.max(0, row.balance).toFixed(2),
    row.status,
    row.paid_on ?? "",
    row.recorded_by ?? "",
    row.note ?? "",
  ]);

  const csv = [header, ...rows].map((line) => line.map(escapeCsv).join(",")).join("\r\n");
  const stamped = new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE }).format(new Date());

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="treasury-week-${data.selected.week_no}-${stamped}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
