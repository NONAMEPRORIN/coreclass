"use client";

import { useState, useTransition } from "react";
import { Loader2, QrCode, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { issueMyStudentQr, type QrPayload } from "@/lib/actions/student-identity";

export function QrPanel() {
  const [qr, setQr] = useState<QrPayload | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const issue = () => {
    startTransition(async () => {
      const result = await issueMyStudentQr();
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setQr(result.data ?? null);
      toast.success(result.message ?? "สร้าง QR ใหม่แล้ว");
    });
  };

  return (
    <div className="space-y-4">
      {qr ? (
        <div className="flex flex-col items-center gap-3 rounded-md border-2 border-ink bg-white p-4">
          {/* External QR renderer: the token itself is never stored in the image URL after this page closes. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(qr.token)}`}
            alt="QR บัตรนักเรียน"
            width={240}
            height={240}
            className="size-60"
          />
          <p className="break-all rounded bg-surface-muted px-2 py-1 font-mono text-[11px] text-ink">{qr.token}</p>
          {qr.expiresAt ? <p className="text-[11px] text-muted">หมดอายุ {new Date(qr.expiresAt).toLocaleString("th-TH")}</p> : null}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-md border-2 border-dashed border-ink/30 bg-surface-muted px-4 py-8 text-center">
          <QrCode className="size-10 text-muted" />
          <p className="text-sm font-semibold text-ink">ยังไม่ได้สร้าง QR ในรอบนี้</p>
          <p className="max-w-sm text-xs leading-5 text-muted">
            QR จะถูกสร้างใหม่ทุกครั้งและ QR เดิมจะใช้ไม่ได้ทันที เหมาะสำหรับแสดงที่จุดตรวจหรือโรงอาหาร
          </p>
        </div>
      )}

      <Button type="button" onClick={issue} disabled={pending} className="w-full">
        {pending ? <Loader2 className="size-4 animate-spin" /> : qr ? <RefreshCw className="size-4" /> : <ShieldCheck className="size-4" />}
        {qr ? "สร้าง QR ใหม่" : "สร้าง QR บัตรนักเรียน"}
      </Button>
      <p className="text-[11px] leading-5 text-muted">
        ภาพ QR ใช้บริการสร้างภาพจากภายนอก (api.qrserver.com) โดยส่งเฉพาะ token ชั่วคราว ไม่มีข้อมูลส่วนตัวอื่น
      </p>
    </div>
  );
}