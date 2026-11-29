import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, message: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";

    const caller = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authError } = await caller.auth.getUser();
    if (authError || !authData.user) return json({ ok: false, message: "Unauthorized" }, 401);

    const { data: profile } = await caller
      .from("profiles")
      .select("role, status")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (!profile || profile.role !== "admin" || profile.status !== "active") {
      return json({ ok: false, message: "เฉพาะผู้ดูแลระบบเท่านั้นที่สร้างบัญชีได้" }, 403);
    }

    const body = await req.json().catch(() => null) as
      | { full_name?: string; email?: string; password?: string; role?: string; class_id?: string | null }
      | null;

    const fullName = (body?.full_name ?? "").trim();
    const email = (body?.email ?? "").trim().toLowerCase();
    const password = body?.password ?? "";
    const role = body?.role ?? "student";
    const classId = role === "student" ? (body?.class_id ?? null) : null;

    if (fullName.length < 3) return json({ ok: false, message: "ชื่อต้องมีอย่างน้อย 3 ตัวอักษร" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, message: "รูปแบบอีเมลไม่ถูกต้อง" }, 400);
    if (password.length < 8) return json({ ok: false, message: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" }, 400);
    if (!["admin", "teacher", "student", "school_staff", "canteen_vendor"].includes(role)) return json({ ok: false, message: "บทบาทไม่ถูกต้อง" }, 400);
    if (role === "student" && !classId) return json({ ok: false, message: "นักเรียนต้องมีห้องเรียน" }, 400);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
      // app_metadata is service-role-only. handle_new_user() uses this marker
      // to create an active, admin-provisioned account without a registration
      // request or approval notifications.
      app_metadata: {
        provisioned_by: "admin",
        role,
        class_id: classId,
      },
    });

    if (createError || !created.user) {
      const duplicated = /already|exists|registered/i.test(createError?.message ?? "");
      return json(
        {
          ok: false,
          message: duplicated ? "อีเมลนี้ถูกใช้งานแล้ว" : createError?.message ?? "สร้างบัญชีไม่สำเร็จ",
        },
        400,
      );
    }

    const { error: updateError } = await admin
      .from("profiles")
      .update({ role, class_id: classId, full_name: fullName, status: "active" })
      .eq("id", created.user.id);

    if (updateError) {
      await admin.auth.admin.deleteUser(created.user.id).catch(() => undefined);
      return json({ ok: false, message: updateError.message }, 400);
    }

    // handle_new_user() may run before GoTrue persists app_metadata, so an
    // admin-provisioned account can briefly get a pending request. The service
    // role has already activated the profile above; remove that transient row,
    // its notifications, and its submitted activity log.
    const { data: transientRequest } = await admin
      .from("registration_requests")
      .select("id")
      .eq("profile_id", created.user.id)
      .maybeSingle();

    if (transientRequest) {
      const { error: notificationError } = await admin
        .from("notifications")
        .delete()
        .eq("entity_id", transientRequest.id);
      if (notificationError) console.error("registration notification cleanup failed", notificationError.message);

      const { error: activityError } = await admin
        .from("activity_logs")
        .delete()
        .eq("entity_id", transientRequest.id);
      if (activityError) console.error("registration activity cleanup failed", activityError.message);

      const { error: cleanupError } = await admin
        .from("registration_requests")
        .delete()
        .eq("id", transientRequest.id);
      if (cleanupError) console.error("registration cleanup failed", cleanupError.message);
    }

    await admin.from("activity_logs").insert({
      actor_id: authData.user.id,
      action: "member.created",
      entity_type: "profile",
      entity_id: created.user.id,
      summary: `สร้างบัญชี ${fullName} (${email}) บทบาท ${role}`,
    });

    return json({ ok: true, userId: created.user.id });
  } catch (error) {
    console.error(error);
    return json({ ok: false, message: "เกิดข้อผิดพลาดภายในระบบ" }, 500);
  }
});
