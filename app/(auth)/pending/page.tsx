import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Ban, Clock3, LogOut, Mail, ShieldCheck, XCircle } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { getMyRegistrationRequest } from "@/lib/queries/registrations";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "รอการอนุมัติ" };

export default async function PendingPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "active") redirect("/dashboard");

  const request = await getMyRegistrationRequest(user.id);
  const rejected = request?.status === "rejected";
  const rejectedReason = request?.rejection_reason;

  return (
    <div className="animate-fade-up border-[3px] border-ink bg-white p-6 shadow-[6px_6px_0_#111111] sm:p-7">
      <span className="flex size-11 items-center justify-center border-2 border-ink bg-brand">
        {rejected ? <XCircle className="size-5 text-ink" /> : user.status === "inactive" ? <Ban className="size-5 text-ink" /> : <Clock3 className="size-5 text-ink" />}
      </span>

      <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Registration status</p>
      <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.04em] text-ink">
        {rejected ? "คำขอลงทะเบียนไม่ได้รับการอนุมัติ" : user.status === "inactive" ? "บัญชีนี้ถูกปิดการใช้งาน" : "รอการอนุมัติจากครูหรือผู้ดูแลระบบ"}
      </h1>

      <p className="mt-2 text-[13px] leading-6 text-muted">
        {rejected
          ? "คุณยังเข้าใช้งานพื้นที่เรียนไม่ได้ หากต้องการสมัครใหม่หรือตรวจสอบข้อมูล กรุณาติดต่อผู้ดูแลระบบ"
          : user.status === "inactive"
            ? "บัญชีนี้ยังไม่พร้อมใช้งาน กรุณาติดต่อผู้ดูแลระบบสถานศึกษา"
            : "บัญชีของคุณถูกสร้างแล้ว แต่จะเปิดใช้งานได้หลังครูประจำชั้นหรือผู้ดูแลระบบตรวจสอบและอนุมัติคำขอ"}
      </p>

      <div className="mt-5 space-y-2 border-y border-line py-4 text-[13px]">
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-muted">
            <Mail className="size-3.5" /> อีเมล
          </span>
          <span className="break-all text-right font-semibold text-ink">{user.email}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-muted">
            <ShieldCheck className="size-3.5" /> ห้องที่ขอเข้าเรียน
          </span>
          <span className="text-right font-semibold text-ink">{request?.requested_class_name ?? "ยังไม่ระบุ (ผู้ดูแลจะจัดห้องให้)"}</span>
        </div>
        {request?.created_at ? (
          <div className="flex items-start justify-between gap-4">
            <span className="text-muted">ส่งคำขอเมื่อ</span>
            <span className="text-right font-semibold text-ink">{formatDateTime(request.created_at)}</span>
          </div>
        ) : null}
        {request?.status === "rejected" ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <span className="text-muted">ผู้ตรวจสอบ</span>
              <span className="text-right font-semibold text-ink">{request.decided_by_name ?? "ไม่ทราบ"}</span>
            </div>
            {request.decided_at ? (
              <div className="flex items-start justify-between gap-4">
                <span className="text-muted">ตัดสินใจเมื่อ</span>
                <span className="text-right font-semibold text-ink">{formatDateTime(request.decided_at)}</span>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {rejectedReason ? (
        <div className="mt-4 border-l-[3px] border-rose-400 bg-coral-soft p-3 text-[12px] leading-6 text-rose-800">
          <span className="font-bold">เหตุผล: </span>
          {rejectedReason}
        </div>
      ) : null}

      {!rejected && user.status === "pending" ? (
        <p className="mt-4 border-l-[3px] border-ink bg-brand-soft p-3 text-[12px] leading-6 text-ink">
          ระหว่างรออนุมัติ คุณจะไม่สามารถเข้าถึงงาน ประกาศของห้องเรียน ข้อมูลสมาชิก หรือข้อมูลการเงินได้
          เมื่อได้รับการอนุมัติแล้วให้เข้าสู่ระบบอีกครั้ง
        </p>
      ) : null}

      <form action={signOut} className="mt-5">
        <button type="submit" className={buttonStyles({ variant: "secondary", className: "w-full" })}>
          <LogOut className="size-4" /> ออกจากระบบ
        </button>
      </form>

      <p className="mt-4 text-center text-[11px] leading-5 text-muted">
        หากข้อมูลไม่ถูกต้อง กรุณาติดต่อครูประจำชั้นหรือผู้ดูแลระบบสถานศึกษา
      </p>
    </div>
  );
}
