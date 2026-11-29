import type { Metadata } from "next";
import { Suspense } from "react";
import { Store } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { ActionForm } from "@/components/campus/action-form";
import { MarketplaceCard } from "@/components/campus/marketplace-card";
import { requireUser } from "@/lib/auth";
import { listMarketplaceListings } from "@/lib/queries/marketplace";
import { saveMarketplaceListing } from "@/lib/actions/marketplace";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "ตลาดนักเรียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

export default function MarketplacePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MarketplaceView searchParams={searchParams} />
    </Suspense>
  );
}

async function MarketplaceView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const listings = await listMarketplaceListings({ q: first(params.q), category: first(params.category) });
  const canModerate = hasPermission(user, "marketplace.moderate");
  const canSell = user.role === "student" && Boolean(user.studentId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตลาดนักเรียน"
        eyebrow="Student marketplace"
        description="ซื้อ ขาย แลกเปลี่ยนสิ่งของมือสองภายในโรงเรียน โดยทุกประกาศต้องผ่านการตรวจสอบ"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
              <FilterSelect
                param="category"
                label="ทุกหมวด"
                options={[
                  { value: "หนังสือ", label: "หนังสือ" },
                  { value: "อุปกรณ์การเรียน", label: "อุปกรณ์การเรียน" },
                  { value: "เสื้อผ้า", label: "เสื้อผ้า" },
                  { value: "อิเล็กทรอนิกส์", label: "อิเล็กทรอนิกส์" },
                  { value: "อื่น ๆ", label: "อื่น ๆ" },
                ]}
              />
              <SearchInput placeholder="ค้นหาสิ่งของ…" className="sm:ml-auto sm:max-w-xs" />
            </CardHeader>
            <CardContent>
              {listings.length === 0 ? (
                <EmptyState
                  icon={<Store className="size-5" />}
                  title="ยังไม่มีประกาศ"
                  description="เมื่อมีนักเรียนลงขายสิ่งของ ประกาศที่อนุมัติแล้วจะแสดงที่นี่"
                />
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {listings.map((listing) => (
                    <MarketplaceCard key={listing.id} listing={listing} viewerId={user.id} canModerate={canModerate} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>{canSell ? "ลงประกาศขาย" : "การลงประกาศ"}</CardTitle>
          </CardHeader>
          {canSell ? (
            <CardContent>
              <ActionForm action={saveMarketplaceListing} submitLabel="ส่งประกาศตรวจสอบ" resetOnSuccess className="space-y-4">
                <Field label="ชื่อสิ่งของ" htmlFor="listing-title" required>
                  <Input id="listing-title" name="title" maxLength={160} required />
                </Field>
                <Field label="รายละเอียด" htmlFor="listing-description" required>
                  <Textarea id="listing-description" name="description" rows={4} maxLength={3000} required />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="หมวด" htmlFor="listing-category">
                    <Select id="listing-category" name="category" defaultValue="อื่น ๆ">
                      <option value="หนังสือ">หนังสือ</option>
                      <option value="อุปกรณ์การเรียน">อุปกรณ์การเรียน</option>
                      <option value="เสื้อผ้า">เสื้อผ้า</option>
                      <option value="อิเล็กทรอนิกส์">อิเล็กทรอนิกส์</option>
                      <option value="อื่น ๆ">อื่น ๆ</option>
                    </Select>
                  </Field>
                  <Field label="ราคา (บาท)" htmlFor="listing-price" required>
                    <Input id="listing-price" name="price" type="number" min={0} step="0.01" required />
                  </Field>
                </div>
                <Field label="สภาพ" htmlFor="listing-condition">
                  <Select id="listing-condition" name="condition" defaultValue="used">
                    <option value="new">ใหม่</option>
                    <option value="like_new">เหมือนใหม่</option>
                    <option value="used">ใช้แล้ว</option>
                    <option value="fair">พอใช้</option>
                  </Select>
                </Field>
                <Field label="ช่องทางติดต่อ" htmlFor="listing-contact">
                  <Input id="listing-contact" name="contact_note" maxLength={200} placeholder="เช่น ทักในแชทโรงเรียน" />
                </Field>
                <Field label="รูปสินค้า" htmlFor="listing-image">
                  <Input id="listing-image" name="image" type="file" accept="image/*" />
                </Field>
              </ActionForm>
            </CardContent>
          ) : (
            <CardContent className="text-sm leading-6 text-muted">
              การลงประกาศเปิดให้เฉพาะนักเรียนที่ยืนยันตัวตนแล้ว หากต้องการลงขาย กรุณาติดต่อฝ่ายทะเบียนเพื่อผูกบัตรนักเรียน
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}