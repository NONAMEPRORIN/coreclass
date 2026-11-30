"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, Loader2, TriangleAlert, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { approveRegistration, rejectRegistration } from "@/lib/actions/registrations";
import { formatDateTime, REGISTRATION_STATUS_META } from "@/lib/utils";
import type { RegistrationRequest } from "@/types";

export function RegistrationActions({ request }: { request: RegistrationRequest }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [approveError, setApproveError] = useState("");
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const status = REGISTRATION_STATUS_META[request.status];
  const applicantName = request.applicant?.full_name ?? request.applicant_name;
  const applicantEmail = request.applicant?.email ?? request.applicant_email;
  const className = request.requested_class?.name ?? request.requested_class_name ?? "ยังไม่ระบุห้อง";

  const approve = () => {
    if (pending) return;
    setApproveError("");
    startTransition(async () => {
      const formData = new FormData();
      formData.set("request_id", request.id);
      try {
        const result = await approveRegistration(formData);
        if (!result.ok) {
          setApproveError(result.message);
          toast.error(result.message);
          router.refresh();
          return;
        }
        toast.success(result.message ?? "อนุมัติคำขอแล้ว");
        setApproveOpen(false);
        router.refresh();
      } catch (thrown) {
        // A thrown Server Action (expired session redirect, network drop) must
        // never fail silently: keep the dialog open and explain what happened.
        console.error("[registrations] approve action failed", thrown);
        const message = "อนุมัติไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่";
        setApproveError(message);
        toast.error(message);
      }
    });
  };

  const reject = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    if (reason.trim().length < 3) {
      setError("กรุณาระบุเหตุผลอย่างน้อย 3 ตัวอักษร");
      return;
    }
    setError("");
    startTransition(async () => {
      const formData = new FormData();
      formData.set("request_id", request.id);
      formData.set("reason", reason.trim());
      try {
        const result = await rejectRegistration(formData);
        if (!result.ok) {
          setError(result.message);
          toast.error(result.message);
          router.refresh();
          return;
        }
        toast.success(result.message ?? "บันทึกการไม่อนุมัติแล้ว");
        setRejectOpen(false);
        setReason("");
        router.refresh();
      } catch (thrown) {
        console.error("[registrations] reject action failed", thrown);
        setError("บันทึกการไม่อนุมัติไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่");
      }
    });
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => setDetailsOpen(true)} disabled={pending}>
          <Eye className="size-4" /> รายละเอียด
        </Button>
        {request.status === "pending" ? (
          <>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                setApproveError("");
                setApproveOpen(true);
              }}
              disabled={pending}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} อนุมัติ
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => {
                setError("");
                setRejectOpen(true);
              }}
              disabled={pending}
            >
              <X className="size-4" /> ไม่อนุมัติ
            </Button>
          </>
        ) : null}
      </div>

      <Modal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="รายละเอียดคำขอลงทะเบียน"
        description="ข้อมูลผู้สมัครและประวัติการตัดสินใจ"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 border-2 border-ink bg-surface-muted p-3">
            <Avatar name={applicantName} src={request.applicant?.avatar_url ?? null} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{applicantName}</p>
              <p className="truncate text-[12px] text-muted">{applicantEmail}</p>
            </div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>

          <dl className="space-y-2 text-[13px]">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">ห้องที่ขอเข้าเรียน</dt>
              <dd className="text-right font-semibold text-ink">{className}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-line pb-2">
              <dt className="text-muted">ส่งคำขอเมื่อ</dt>
              <dd className="text-right font-semibold text-ink">{formatDateTime(request.created_at)}</dd>
            </div>
            {request.status !== "pending" ? (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">ผู้ตัดสินใจ</dt>
                  <dd className="text-right font-semibold text-ink">
                    {request.reviewer?.full_name ?? request.decided_by_name ?? "ไม่ทราบ"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">ตัดสินใจเมื่อ</dt>
                  <dd className="text-right font-semibold text-ink">
                    {request.decided_at ? formatDateTime(request.decided_at) : "—"}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>

          {request.status === "rejected" ? (
            <div className="border-l-[3px] border-rose-400 bg-coral-soft p-3 text-[12px] leading-6 text-rose-800">
              <span className="font-bold">เหตุผลการไม่อนุมัติ: </span>
              {request.rejection_reason ?? "ไม่ระบุ"}
            </div>
          ) : null}

          {request.status === "pending" ? (
            <p className="border-l-[3px] border-ink bg-brand-soft p-3 text-[12px] leading-6 text-ink">
              การอนุมัติจะมีผลทันทีและคำขอนี้จะถูกปิด ไม่สามารถอนุมัติซ้ำได้
            </p>
          ) : null}
        </div>
      </Modal>


      <Modal
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        title="ยืนยันการอนุมัติ"
        description={`อนุมัติคำขอของ ${applicantName} เข้าห้อง ${className}`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[13px] leading-6 text-muted">
            บัญชีจะเปิดใช้งานทันทีและผู้สมัครจะได้รับการแจ้งเตือน การดำเนินการนี้ไม่สามารถย้อนกลับผ่านคิวนี้ได้
          </p>

          {approveError ? (
            <div className="flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700" role="alert">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span className="leading-5">{approveError}</span>
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setApproveOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <Button type="button" variant="primary" onClick={approve} disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {pending ? "กำลังอนุมัติ…" : "ยืนยันอนุมัติ"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="ไม่อนุมัติคำขอลงทะเบียน"
        description={`ระบุเหตุผลให้ ${applicantName} ทราบ`}
        size="sm"
      >
        <form onSubmit={reject} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor={`reject-reason-${request.id}`} className="text-xs font-bold text-ink">
              เหตุผล <span className="text-coral">*</span>
            </label>
            <Textarea
              id={`reject-reason-${request.id}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="เช่น ไม่พบข้อมูลนักเรียนในทะเบียนของห้องเรียน"
              maxLength={500}
              required
              disabled={pending}
            />
            <p className="text-[11px] text-muted">อย่างน้อย 3 ตัวอักษร และไม่เกิน 500 ตัวอักษร</p>
          </div>

          {error ? (
            <div className="flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => setRejectOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              {pending ? "กำลังบันทึก…" : "ยืนยันไม่อนุมัติ"}
            </Button>
          </div>
        </form>
      </Modal>

    </>
  );
}
