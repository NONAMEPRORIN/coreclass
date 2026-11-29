import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ActionForm } from "@/components/campus/action-form";
import { CanteenManageShop } from "@/components/campus/canteen-manage-shop";
import { requireUser } from "@/lib/auth";
import { getManagedCanteenData, listCanteenVendorProfiles, listShopOrders } from "@/lib/queries/canteen";
import { listCampusLocations } from "@/lib/queries/campus";
import { assignCanteenMember, saveCanteenShop } from "@/lib/actions/canteen";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "จัดการโรงอาหาร" };

export default function CanteenManagePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CanteenManageView />
    </Suspense>
  );
}

async function CanteenManageView() {
  const user = await requireUser();
  const canManage = hasPermission(user, "canteen.manage") || user.role === "canteen_vendor";
  if (!canManage) redirect("/canteen");

  const [shops, locations] = await Promise.all([getManagedCanteenData(), listCampusLocations()]);
  const orders = await Promise.all(shops.map((shop) => listShopOrders(shop.id)));
  const isAdmin = user.role === "admin";
  const vendorProfiles = isAdmin ? await listCanteenVendorProfiles() : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="จัดการโรงอาหาร"
        eyebrow="Canteen management"
        description="จัดการร้าน เมนู รอบรับอาหาร และสถานะคำสั่งซื้อ"
        breadcrumbs={[{ label: "โรงอาหาร", href: "/canteen" }, { label: "จัดการร้าน" }]}
        actions={
          <ButtonLink href="/canteen/orders" variant="secondary">
            คำสั่งซื้อของฉัน
          </ButtonLink>
        }
      />

      {isAdmin ? (
        <Card>
          <CardContent>
            <details>
              <summary className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-ink">
                <Plus className="size-4" /> เพิ่มร้านใหม่
              </summary>
              <ActionForm action={saveCanteenShop} submitLabel="สร้างร้าน" className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="ชื่อร้าน" htmlFor="new-name" required>
                  <Input id="new-name" name="name" required />
                </Field>
                <Field label="เลขร้าน" htmlFor="new-shop-no" required>
                  <Input id="new-shop-no" name="shop_no" required />
                </Field>
                <Field label="สถานที่" htmlFor="new-location">
                  <Select id="new-location" name="location_id" defaultValue="">
                    <option value="">ไม่ระบุ</option>
                    {locations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="สถานะ" htmlFor="new-status">
                  <Select id="new-status" name="status" defaultValue="active">
                    <option value="pending">รออนุมัติ</option>
                    <option value="active">เปิดขาย</option>
                  </Select>
                </Field>
                <Field label="ประเภทอาหาร" htmlFor="new-food-type">
                  <Input id="new-food-type" name="food_type" />
                </Field>
                <Field label="เบอร์ติดต่อ" htmlFor="new-phone">
                  <Input id="new-phone" name="contact_phone" />
                </Field>
                <Field label="รายละเอียด" htmlFor="new-description" className="sm:col-span-2">
                  <Textarea id="new-description" name="description" rows={2} />
                </Field>
                <Field label="รูปหน้าร้าน" htmlFor="new-image">
                  <Input id="new-image" name="image" type="file" accept="image/*" />
                </Field>
                <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-ink">
                  <input type="checkbox" name="accepting_orders" defaultChecked className="size-4 accent-[#111111]" />
                  เปิดรับออเดอร์ทันที
                </label>
              </ActionForm>
            </details>
          </CardContent>
        </Card>
      ) : null}

      {isAdmin && shops.length > 0 && vendorProfiles.length > 0 ? (
        <Card>
          <CardContent>
            <details>
              <summary className="cursor-pointer text-sm font-bold text-ink">มอบหมายผู้ค้าให้ร้าน</summary>
              <ActionForm action={assignCanteenMember} submitLabel="เพิ่มผู้ดูแลร้าน" className="mt-4 grid gap-3 sm:grid-cols-3">
                <Field label="ร้าน" htmlFor="assign-shop">
                  <Select id="assign-shop" name="shop_id" defaultValue={shops[0]?.id ?? ""}>
                    {shops.map((shop) => (
                      <option key={shop.id} value={shop.id}>
                        {shop.name} ({shop.shop_no})
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="ผู้ค้า" htmlFor="assign-profile">
                  <Select id="assign-profile" name="profile_id" defaultValue={vendorProfiles[0]?.id ?? ""}>
                    {vendorProfiles.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.full_name} · {profile.email}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="บทบาทในร้าน" htmlFor="assign-role">
                  <Select id="assign-role" name="member_role" defaultValue="owner">
                    <option value="owner">เจ้าของร้าน</option>
                    <option value="staff">ผู้ช่วย</option>
                  </Select>
                </Field>
              </ActionForm>
            </details>
          </CardContent>
        </Card>
      ) : null}

      {shops.length === 0 ? (
        <Card>
          <EmptyState title="ยังไม่มีร้านที่คุณดูแล" description="ผู้ดูแลระบบสามารถเพิ่มร้านและมอบหมายผู้ดูแลได้" />
        </Card>
      ) : (
        shops.map((shop, index) => (
          <CanteenManageShop key={shop.id} shop={shop} orders={orders[index] ?? []} locations={locations} />
        ))
      )}
    </div>
  );
}