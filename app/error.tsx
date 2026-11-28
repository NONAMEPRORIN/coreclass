"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="w-full max-w-md border-[3px] border-ink bg-white p-8 text-center shadow-[6px_6px_0_#111111]">
        <div className="mx-auto flex size-11 items-center justify-center border-2 border-ink bg-coral-soft text-coral">
          <TriangleAlert className="size-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-ink">เกิดข้อผิดพลาดบางอย่าง</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          ระบบไม่สามารถดำเนินการต่อได้ กรุณาลองใหม่อีกครั้ง หากยังพบปัญหาโปรดติดต่อผู้ดูแลระบบ
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button type="button" onClick={reset}>
            ลองอีกครั้ง
          </Button>
          <a href="/dashboard" className="inline-flex h-10 items-center rounded-md border-2 border-ink bg-white px-4 text-sm font-semibold text-ink">
            กลับแดชบอร์ด
          </a>
        </div>
      </div>
    </div>
  );
}
