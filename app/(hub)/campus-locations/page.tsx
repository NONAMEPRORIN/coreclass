import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, MapPin, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { listCampusLocations } from "@/lib/queries/campus";
import { isAdmin } from "@/lib/permissions";

export const metadata: Metadata = { title: "สถานที่ในโรงเรียน" };

const TYPE_LABEL: Record<string, string> = {
  building: "อาคาร",
  room: "ห้อง",
  canteen: "โรงอาหาร",
  field: "สนาม",
  parking: "ที่จอดรถ",
  restroom: "ห้องน้ำ",
  other: "อื่น ๆ",
};

export default function CampusLocationsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CampusLocationsView />
    </Suspense>
  );
}

async function CampusLocationsView() {
  const user = await requireUser();
  const locations = await listCampusLocations();
  const grouped = new Map<string, typeof locations>();
  for (const location of locations) {
    grouped.set(location.location_type, [...(grouped.get(location.location_type) ?? []), location]);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="สถานที่ในโรงเรียน"
        eyebrow="Campus map"
        description="รายชื่ออาคาร ห้องเรียน โรงอาหาร และพื้นที่ต่าง ๆ ที่ใช้ในระบบแจ้งปัญหาและของหาย"
        actions={
          isAdmin(user) ? (
            <Link href="/admin/campus-settings" className="inline-flex h-10 items-center gap-2 rounded-md border-2 border-ink bg-white px-4 text-[13px] font-semibold text-ink">
              <Settings2 className="size-4" /> จัดการสถานที่
            </Link>
          ) : null
        }
      />

      {locations.length === 0 ? (
        <Card>
          <EmptyState
            icon={<MapPin className="size-5" />}
            title="ยังไม่มีข้อมูลสถานที่"
            description="ผู้ดูแลระบบสามารถเพิ่มสถานที่ได้จากหน้าตั้งค่า campus"
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {[...grouped.entries()].map(([type, rows]) => (
            <Card key={type}>
              <CardContent>
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Building2 className="size-4" /> {TYPE_LABEL[type] ?? type}
                  <Badge tone="neutral">{rows.length}</Badge>
                </h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {rows.map((location) => (
                    <div key={location.id} className="rounded border border-line bg-surface-muted/40 p-3">
                      <p className="text-sm font-semibold text-ink">{location.name}</p>
                      <p className="text-[11px] text-muted">
                        {[
                          location.building_no ? `อาคาร ${location.building_no}` : null,
                          location.floor_no ? `ชั้น ${location.floor_no}` : null,
                          location.room_no ? `ห้อง ${location.room_no}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "ไม่ระบุตำแหน่ง"}
                      </p>
                      {location.description ? <p className="mt-1 text-xs leading-5 text-muted">{location.description}</p> : null}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}