import type { Metadata } from "next";
import { Suspense } from "react";
import { HeartHandshake } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { ActionForm } from "@/components/campus/action-form";
import { VolunteerCard } from "@/components/campus/volunteer-card";
import { requireUser } from "@/lib/auth";
import { getMyVolunteerRegistrationIds, listVolunteerEvents } from "@/lib/queries/volunteer";
import { listCampusLocations } from "@/lib/queries/campus";
import { saveVolunteerEvent } from "@/lib/actions/volunteer";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "กิจกรรมอาสา" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

export default function VolunteerPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VolunteerView searchParams={searchParams} />
    </Suspense>
  );
}

async function VolunteerView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const canManage = hasPermission(user, "volunteer_events.manage") || user.role === "teacher";
  const [events, locations, registrations] = await Promise.all([
    listVolunteerEvents({ status: first(params.status), q: first(params.q) }),
    canManage ? listCampusLocations() : Promise.resolve([]),
    user.role === "student" ? getMyVolunteerRegistrationIds(user.id) : Promise.resolve(new Map<string, string>()),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="กิจกรรมอาสา"
        eyebrow="Volunteer"
        description="ค้นหากิจกรรมจิตอาสาในโรงเรียนและกิจกรรมภายนอกที่เปิดรับสมัคร"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
              <FilterSelect
                param="status"
                label="ทุกสถานะ"
                options={[
                  { value: "draft", label: "ฉบับร่าง" },
                  { value: "published", label: "เปิดรับสมัคร" },
                  { value: "closed", label: "ปิดรับสมัคร" },
                  { value: "cancelled", label: "ยกเลิก" },
                ]}
              />
              <SearchInput placeholder="ค้นหากิจกรรมหรือสถานที่…" className="sm:ml-auto sm:max-w-xs" />
            </CardHeader>
            <CardContent className="space-y-4">
              {events.length === 0 ? (
                <EmptyState
                  icon={<HeartHandshake className="size-5" />}
                  title="ยังไม่มีกิจกรรมอาสา"
                  description="เมื่อมีกิจกรรมใหม่ กิจกรรมจะแสดงที่นี่"
                />
              ) : (
                events.map((event) => (
                  <VolunteerCard
                    key={event.id}
                    event={event}
                    myStatus={registrations.get(event.id)}
                    canRegister={user.role === "student"}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {canManage ? (
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>สร้างกิจกรรมอาสา</CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={saveVolunteerEvent} submitLabel="บันทึกกิจกรรม" resetOnSuccess className="space-y-4">
                <Field label="ชื่อกิจกรรม" htmlFor="event-title" required>
                  <Input id="event-title" name="title" maxLength={180} required />
                </Field>
                <Field label="รายละเอียด" htmlFor="event-description" required>
                  <Textarea id="event-description" name="description" rows={3} maxLength={4000} required />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="ประเภท" htmlFor="event-type">
                    <Select id="event-type" name="event_type" defaultValue="internal">
                      <option value="internal">ในโรงเรียน</option>
                      <option value="external">ภายนอก</option>
                    </Select>
                  </Field>
                  <Field label="สถานะ" htmlFor="event-status">
                    <Select id="event-status" name="status" defaultValue="draft">
                      <option value="draft">ฉบับร่าง</option>
                      <option value="published">เผยแพร่</option>
                      <option value="closed">ปิดรับ</option>
                    </Select>
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="เริ่ม" htmlFor="event-starts">
                    <Input id="event-starts" name="starts_at" type="datetime-local" />
                  </Field>
                  <Field label="สิ้นสุด" htmlFor="event-ends">
                    <Input id="event-ends" name="ends_at" type="datetime-local" />
                  </Field>
                </div>
                <Field label="สถานที่" htmlFor="event-location">
                  <Select id="event-location" name="location_id" defaultValue="">
                    <option value="">ไม่ระบุ</option>
                    {locations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="สถานที่ (ข้อความ)" htmlFor="event-location-text">
                  <Input id="event-location-text" name="location_text" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="รับสมัคร (คน)" htmlFor="event-capacity">
                    <Input id="event-capacity" name="capacity" type="number" min={1} />
                  </Field>
                  <Field label="ผู้จัด" htmlFor="event-organizer">
                    <Input id="event-organizer" name="organizer" />
                  </Field>
                </div>
                <Field label="ลิงก์ต้นทาง (ภายนอก)" htmlFor="event-source">
                  <Input id="event-source" name="source_url" type="url" placeholder="https://" />
                </Field>
                <Field label="รูปหน้าปก" htmlFor="event-cover">
                  <Input id="event-cover" name="image" type="file" accept="image/*" />
                </Field>
              </ActionForm>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}