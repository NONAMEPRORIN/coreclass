import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ClipboardList, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/action-button";
import { requireUser } from "@/lib/auth";
import { listMyCanteenOrders } from "@/lib/queries/canteen";
import { cancelMyCanteenOrder } from "@/lib/actions/canteen";
import { formatDateTime } from "@/lib/utils";
import { formatTHB } from "@/lib/treasury-ui";
import type { CanteenOrderStatus } from "@/types";

export const metadata: Metadata = { title: "คำสั่งซื้อโรงอาหาร" };

const STATUS_LABEL: Record<CanteenOrderStatus, string> = {
  pending: "รอร้านตอบรับ",
  accepted: "ร้านรับออเดอร์",
  preparing: "กำลังเตรียม",
  ready: "พร้อมรับ",
  completed: "รับแล้ว",
  cancelled: "ยกเลิก",
  rejected: "ถูกปฏิเสธ",
};

const STATUS_TONE: Record<CanteenOrderStatus, BadgeTone> = {
  pending: "warning",
  accepted: "info",
  preparing: "brand",
  ready: "success",
  completed: "neutral",
  cancelled: "danger",
  rejected: "danger",
};

export default function CanteenOrdersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrdersView />
    </Suspense>
  );
}

async function OrdersView() {
  const user = await requireUser();
  const orders = user.role === "student" ? await listMyCanteenOrders(user.id) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="คำสั่งซื้อของฉัน"
        eyebrow="My canteen orders"
        description="ติดตามสถานะคำสั่งซื้อและรอบรับอาหาร"
        breadcrumbs={[{ label: "โรงอาหาร", href: "/canteen" }, { label: "คำสั่งซื้อ" }]}
        actions={
          <ButtonLink href="/canteen" variant="secondary">
            <ClipboardList className="size-4" /> กลับไปสั่งอาหาร
          </ButtonLink>
        }
      />

      {orders.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ReceiptText className="size-5" />}
            title="ยังไม่มีคำสั่งซื้อ"
            description="เลือกเมนูจากร้านในโรงอาหารเพื่อสร้างคำสั่งซื้อแรก"
            action={
              <ButtonLink href="/canteen" variant="primary">
                ไปที่โรงอาหาร
              </ButtonLink>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-muted">{order.order_no}</p>
                    <h2 className="text-[15px] font-bold text-ink">
                      <Link href={`/canteen/orders/${order.id}`} className="underline-offset-4 hover:underline">
                        {order.shop?.name ?? "ร้านค้า"}
                      </Link>
                    </h2>
                    <p className="text-xs text-muted">
                      สร้างเมื่อ {formatDateTime(order.created_at)}
                      {order.slot ? ` · รับ ${order.slot.start_time.slice(0, 5)}–${order.slot.end_time.slice(0, 5)}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge tone={STATUS_TONE[order.status]}>{STATUS_LABEL[order.status]}</Badge>
                    <p className="text-sm font-bold text-ink">{formatTHB(order.total_amount)} บาท</p>
                  </div>
                </div>

                <ul className="divide-y divide-line rounded border border-line">
                  {(order.items ?? []).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                      <span className="text-ink">
                        {item.name_snapshot} × {item.quantity}
                      </span>
                      <span className="font-semibold text-ink">{formatTHB(item.line_total)} บาท</span>
                    </li>
                  ))}
                </ul>

                {order.note ? <p className="text-xs text-muted">หมายเหตุ: {order.note}</p> : null}

                <div className="flex flex-wrap items-center gap-2">
                  {order.status === "pending" ? (
                    <ActionButton
                      action={cancelMyCanteenOrder}
                      payload={{ order_id: order.id }}
                      variant="danger"
                      confirmTitle="ยกเลิกคำสั่งซื้อ?"
                      confirmDescription="เมื่อยกเลิกแล้วจะไม่สามารถกู้คืนได้"
                      successMessage="ยกเลิกคำสั่งซื้อแล้ว"
                    >
                      ยกเลิกคำสั่งซื้อ
                    </ActionButton>
                  ) : null}
                  <Link href="/canteen" className="text-xs font-semibold text-ink underline underline-offset-4">
                    สั่งเพิ่ม
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}