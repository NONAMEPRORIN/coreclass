import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MapPin, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/campus/action-form";
import { ActionButton } from "@/components/ui/action-button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { getFacilityBookingSettings, listCampusLocations } from "@/lib/queries/campus";
import { deleteCampusLocation, saveCampusLocation, saveFacilityBookingSettings } from "@/lib/actions/campus";
import type { CampusLocation } from "@/types";

export const metadata: Metadata = { title: "ตั้งค่า Campus" };

const TYPE_OPTIONS = [
  { value: "building", label: "อาคาร" },
  { value: "room", label: "ห้อง" },
  { value: "canteen", label: "โรงอาหาร" },
  { value: "field", label: "สนาม" },
  { value: "parking", label: "ที่จอดรถ" },
  { value: "restroom", label: "ห้องน้ำ" },
  { value: "other", label: "อื่น ๆ" },
];

export default function CampusSettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CampusSettingsView />
    </Suspense>
  );
}

async function CampusSettingsView() {
  const user = await requireAdmin();
  if (user.role !== "admin") redirect("/dashboard");
  const [locations, booking] = await Promise.all([listCampusLocations({ includeInactive: true }), getFacilityBookingSettings()]);
  const parents = locations.filter((location) => location.location_type !== "room");

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตั้งค่า Campus"
        eyebrow="Campus settings"
        description="จัดการสถานที่ในโรงเรียน เปิดใช้งานระบบจองภายนอก และดูแลข้อมูลพื้นฐานที่ฟีเจอร์ campus ใช้ร่วมกัน"
        breadcrumbs={[{ label: "ผู้ดูแลระบบ", href: "/admin" }, { label: "ตั้งค่า Campus" }]}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="size-4" /> สถานที่ ({locations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {locations.map((location) => (
              <div key={location.id} className="rounded border border-line p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-ink">{location.name}</p>
                      <Badge tone={location.is_active ? "success" : "neutral"}>{location.is_active ? "ใช้งาน" : "ปิดใช้งาน"}</Badge>
                      <Badge tone="neutral">{TYPE_OPTIONS.find((option) => option.value === location.location_type)?.label ?? location.location_type}</Badge>
                    </div>
                    <p className="text-[11px] text-muted">
                      {[location.building_no ? `อาคาร ${location.building_no}` : null, location.floor_no ? `ชั้น ${location.floor_no}` : null, location.room_no ? `ห้อง ${location.room_no}` : null]
                        .filter(Boolean)
                        .join(" · ") || "ไม่ระบุตำแหน่ง"}
                    </p>
                  </div>
                  {location.is_active ? (
                    <ActionButton
                      action={deleteCampusLocation}
                      payload={{ id: location.id }}
                      variant="ghost"
                      confirmTitle="ปิดใช้งานสถานที่นี้?"
                    >
                      ปิดใช้งาน
                    </ActionButton>
                  ) : null}
                </div>
                <LocationEditForm location={location} />
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>เพิ่มสถานที่</CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={saveCampusLocation} submitLabel="เพิ่มสถานที่" resetOnSuccess className="space-y-3">
                <Field label="ชื่อสถานที่" htmlFor="new-loc-name" required>
                  <Input id="new-loc-name" name="name" required />
                </Field>
                <Field label="ประเภท" htmlFor="new-loc-type">
                  <Select id="new-loc-type" name="location_type" defaultValue="room">
                    {TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="สถานที่แม่" htmlFor="new-loc-parent">
                  <Select id="new-loc-parent" name="parent_id" defaultValue="">
                    <option value="">ไม่ระบุ</option>
                    {parents.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="อาคาร" htmlFor="new-loc-building">
                    <Input id="new-loc-building" name="building_no" type="number" min={0} />
                  </Field>
                  <Field label="ชั้น" htmlFor="new-loc-floor">
                    <Input id="new-loc-floor" name="floor_no" type="number" min={0} />
                  </Field>
                  <Field label="ห้อง" htmlFor="new-loc-room">
                    <Input id="new-loc-room" name="room_no" type="number" min={0} />
                  </Field>
                </div>
                <Field label="รายละเอียด" htmlFor="new-loc-desc">
                  <Textarea id="new-loc-desc" name="description" rows={2} />
                </Field>
                <label className="flex items-center gap-2 text-xs font-medium text-ink">
                  <input type="checkbox" name="is_active" defaultChecked className="size-4 accent-[#111111]" /> เปิดใช้งาน
                </label>
              </ActionForm>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="size-4" /> ระบบจองสถานที่
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={saveFacilityBookingSettings} submitLabel="บันทึกการตั้งค่า" className="space-y-3">
                <label className="flex items-center gap-2 text-xs font-medium text-ink">
                  <input type="checkbox" name="enabled" defaultChecked={booking.enabled} className="size-4 accent-[#111111]" /> เปิดใช้งาน
                </label>
                <Field label="ลิงก์ระบบจอง" htmlFor="booking-url">
                  <Input id="booking-url" name="url" type="url" defaultValue={booking.url} placeholder="https://" />
                </Field>
                <Field label="คำอธิบาย" htmlFor="booking-description">
                  <Textarea id="booking-description" name="description" rows={3} defaultValue={booking.description} />
                </Field>
              </ActionForm>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function LocationEditForm({ location }: { location: CampusLocation }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-xs font-semibold text-ink">แก้ไข</summary>
      <div className="mt-2">
        <ActionForm action={saveCampusLocation} submitLabel="บันทึก" className="grid gap-2 sm:grid-cols-2">
          <input type="hidden" name="id" value={location.id} />
          <Field label="ชื่อ" htmlFor={`loc-name-${location.id}`} required>
            <Input id={`loc-name-${location.id}`} name="name" defaultValue={location.name} required />
          </Field>
          <Field label="ประเภท" htmlFor={`loc-type-${location.id}`}>
            <Select id={`loc-type-${location.id}`} name="location_type" defaultValue={location.location_type}>
              {TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="อาคาร (เลข)" htmlFor={`loc-building-${location.id}`}>
            <Input id={`loc-building-${location.id}`} name="building_no" type="number" min={0} defaultValue={location.building_no ?? ""} />
          </Field>
          <Field label="ชั้น" htmlFor={`loc-floor-${location.id}`}>
            <Input id={`loc-floor-${location.id}`} name="floor_no" type="number" min={0} defaultValue={location.floor_no ?? ""} />
          </Field>
          <Field label="ห้อง" htmlFor={`loc-room-${location.id}`}>
            <Input id={`loc-room-${location.id}`} name="room_no" type="number" min={0} defaultValue={location.room_no ?? ""} />
          </Field>
          <label className="mt-5 flex items-center gap-2 text-xs font-medium text-ink">
            <input type="checkbox" name="is_active" defaultChecked={location.is_active} className="size-4 accent-[#111111]" />
            เปิดใช้งาน
          </label>
          <Field label="รายละเอียด" htmlFor={`loc-desc-${location.id}`} className="sm:col-span-2">
            <Textarea id={`loc-desc-${location.id}`} name="description" rows={2} defaultValue={location.description ?? ""} />
          </Field>
        </ActionForm>
      </div>
    </details>
  );
}