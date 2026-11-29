import type { Metadata } from "next";
import { Suspense } from "react";
import { PackageSearch } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { ActionForm } from "@/components/campus/action-form";
import { LostFoundCard } from "@/components/campus/lost-found-card";
import { requireUser } from "@/lib/auth";
import { listLostFoundPosts } from "@/lib/queries/lost-found";
import { listCampusLocations } from "@/lib/queries/campus";
import { createLostFoundPost } from "@/lib/actions/lost-found";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "ของหาย/ของที่พบ" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

export default function LostFoundPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LostFoundView searchParams={searchParams} />
    </Suspense>
  );
}

async function LostFoundView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const [posts, locations] = await Promise.all([
    listLostFoundPosts(user, { kind: first(params.kind), status: first(params.status), q: first(params.q) }),
    listCampusLocations(),
  ]);
  const canReview = hasPermission(user, "lost_found.review") || hasPermission(user, "lost_found.manage");

  return (
    <div className="space-y-6">
      <PageHeader
        title="ของหาย / ของที่พบ"
        eyebrow="Lost & found"
        description="ประกาศของหายและของที่พบในโรงเรียน พร้อมขั้นตอนยืนยันตัวตนก่อนคืนสิ่งของ"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <FilterSelect
                  param="kind"
                  label="ทุกประเภท"
                  options={[
                    { value: "lost", label: "ของหาย" },
                    { value: "found", label: "ของที่พบ" },
                  ]}
                />
                <FilterSelect
                  param="status"
                  label="ทุกสถานะ"
                  options={[
                    { value: "open", label: "เปิดอยู่" },
                    { value: "found", label: "พบแล้ว" },
                    { value: "claim_pending", label: "รอตรวจสอบ" },
                    { value: "verified", label: "ยืนยันแล้ว" },
                    { value: "returned", label: "คืนแล้ว" },
                    { value: "expired", label: "หมดอายุ" },
                    { value: "rejected", label: "ปฏิเสธ" },
                  ]}
                />
              </div>
              <SearchInput placeholder="ค้นหาชื่อสิ่งของ สี หรือสถานที่…" className="sm:ml-auto sm:max-w-xs" />
            </CardHeader>
            <CardContent className="space-y-4">
              {posts.length === 0 ? (
                <EmptyState
                  icon={<PackageSearch className="size-5" />}
                  title="ยังไม่มีประกาศ"
                  description="เมื่อมีคนแจ้งของหายหรือของที่พบ ประกาศจะแสดงที่นี่"
                />
              ) : (
                posts.map((post) => <LostFoundCard key={post.id} post={post} user={user} canReview={canReview} />)
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>แจ้งของหาย / ของที่พบ</CardTitle>
          </CardHeader>
          <CardContent>
            <ActionForm action={createLostFoundPost} submitLabel="เผยแพร่ประกาศ" resetOnSuccess className="space-y-4">
              <Field label="ประเภท" htmlFor="kind" required>
                <Select id="kind" name="kind" defaultValue="lost" required>
                  <option value="lost">ของหาย</option>
                  <option value="found">ของที่พบ</option>
                </Select>
              </Field>
              <Field label="ชื่อสิ่งของ" htmlFor="item_name" required>
                <Input id="item_name" name="item_name" maxLength={160} placeholder="เช่น กระเป๋าน้ำเงิน" required />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="หมวดหมู่" htmlFor="category">
                  <Input id="category" name="category" maxLength={60} placeholder="เช่น กระเป๋า" />
                </Field>
                <Field label="สี" htmlFor="color">
                  <Input id="color" name="color" maxLength={40} placeholder="เช่น น้ำเงิน" />
                </Field>
              </div>
              <Field label="สถานที่" htmlFor="location_id">
                <Select id="location_id" name="location_id" defaultValue="">
                  <option value="">ไม่ระบุ</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="วันที่พบ/หาย" htmlFor="occurred_at">
                <Input id="occurred_at" name="occurred_at" type="datetime-local" />
              </Field>
              <Field label="รายละเอียด" htmlFor="description">
                <Textarea id="description" name="description" rows={3} maxLength={2000} placeholder="จุดสังเกตเพิ่มเติม" />
              </Field>
              <Field label="รูปภาพ (ไม่บังคับ)" htmlFor="image">
                <Input id="image" name="image" type="file" accept="image/*" />
              </Field>
            </ActionForm>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}