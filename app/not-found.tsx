import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Compass className="size-7" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ink">ไม่พบหน้าที่ต้องการ</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          หน้านี้อาจถูกย้าย ลบ หรือคุณไม่มีสิทธิ์เข้าถึง กรุณากลับไปยังแดชบอร์ด
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/dashboard" className={buttonStyles({ variant: "primary" })}>
            กลับแดชบอร์ด
          </Link>
          <Link href="/login" className={buttonStyles({ variant: "secondary" })}>
            เข้าสู่ระบบ
          </Link>
        </div>
      </div>
    </div>
  );
}
