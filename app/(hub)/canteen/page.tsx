import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClipboardList, ShoppingBasket, Utensils } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { CanteenShopCard } from "@/components/campus/canteen-shop-card";
import { requireUser } from "@/lib/auth";
import { listCanteenCatalog } from "@/lib/queries/canteen";
import { hasPermission, isStudent } from "@/lib/permissions";

export const metadata: Metadata = { title: "โรงอาหาร" };

export default function CanteenPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CanteenView />
    </Suspense>
  );
}

async function CanteenView() {
  const user = await requireUser();
  const shops = await listCanteenCatalog();
  const canManage = hasPermission(user, "canteen.manage") || user.role === "canteen_vendor";

  return (
    <div className="space-y-6">
      <PageHeader
        title="โรงอาหาร"
        eyebrow="Canteen"
        description="เลือกเมนูล่วงหน้าและเลือกรอบรับอาหาร ลดการต่อคิวในโรงอาหาร"
        actions={
          <>
            <ButtonLink href="/canteen/orders" variant="secondary">
              <ClipboardList className="size-4" /> คำสั่งซื้อของฉัน
            </ButtonLink>
            {canManage ? (
              <ButtonLink href="/canteen/manage" variant="primary">
                <Utensils className="size-4" /> จัดการร้าน
              </ButtonLink>
            ) : null}
          </>
        }
      />

      {!isStudent(user) && !canManage ? (
        <Card>
          <CardContent className="text-sm text-muted">ระบบสั่งอาหารเปิดให้เฉพาะนักเรียนที่เข้าสู่ระบบ</CardContent>
        </Card>
      ) : null}

      {shops.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ShoppingBasket className="size-5" />}
            title="ยังไม่มีร้านค้าในโรงอาหาร"
            description="เมื่อผู้ดูแลระบบเพิ่มร้านและเมนู ร้านจะแสดงที่นี่"
          />
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {shops.map((shop) => (
            <CanteenShopCard key={shop.id} shop={shop} canOrder={isStudent(user)} />
          ))}
        </div>
      )}

      {canManage ? (
        <p className="text-xs text-muted">
          ต้องการจัดการเมนู รอบรับอาหาร และสถานะออเดอร์? ไปที่{" "}
          <Link href="/canteen/manage" className="font-semibold text-ink underline underline-offset-4">
            หน้าจัดการร้าน
          </Link>
        </p>
      ) : null}
    </div>
  );
}