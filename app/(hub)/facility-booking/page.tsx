import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarCheck2, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getFacilityBookingSettings } from "@/lib/queries/campus";

export const metadata: Metadata = { title: "จองสถานที่" };

export default function FacilityBookingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FacilityBookingView />
    </Suspense>
  );
}

async function FacilityBookingView() {
  await requireUser();
  const settings = await getFacilityBookingSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        title="จองสถานที่"
        eyebrow="Facility booking"
        description="ระบบจองอาคารและพื้นที่ส่วนกลาง ดำเนินการผ่านระบบภายนอกที่โรงเรียนกำหนด"
      />

      {settings.enabled && settings.url ? (
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-md border-2 border-ink bg-brand">
                <CalendarCheck2 className="size-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">เปิดใช้งานระบบจองสถานที่</p>
                <p className="text-xs text-muted">{settings.description || "คลิกปุ่มด้านล่างเพื่อไปยังระบบจอง"}</p>
              </div>
            </div>
            <ButtonLink href={settings.url} target="_blank" rel="noreferrer" variant="primary">
              <ExternalLink className="size-4" /> เปิดระบบจองสถานที่
            </ButtonLink>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon={<CalendarCheck2 className="size-5" />}
            title="ยังไม่เปิดให้จองสถานที่"
            description={settings.description || "ผู้ดูแลระบบยังไม่ได้เปิดใช้งานระบบจองสถานที่ กรุณาติดต่อฝ่ายอาคารสถานที่"}
          />
        </Card>
      )}
    </div>
  );
}