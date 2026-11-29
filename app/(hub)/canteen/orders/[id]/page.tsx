import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Clock3, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ActionButton } from "@/components/ui/action-button";
import { requireUser } from "@/lib/auth";
import { getMyCanteenOrder } from "@/lib/queries/canteen";
import { cancelMyCanteenOrder } from "@/lib/actions/canteen";
import { formatDateTime } from "@/lib/utils";
import { formatTHB } from "@/lib/treasury-ui";
import type { CanteenOrderStatus } from "@/types";

export const metadata: Metadata = { title: "รายละเอียดคำสั่งซื้อ" };

type Params = Promise<{ id: string }>;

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

export default async function CanteenOrderDetailPage({ params }: { params: Params }) {
  const user = await requireUser();
  if (user.role !== "student") redirect("/canteen");
  const { id } = await params;
  const order = await getMyCanteenOrder(id, user.id);
  if (!order) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`คำสั่งซื้อ ${order.order_no}`}
        eyebrow="Canteen order"
        description="รายละเอียดคำสั่งซื้อ สถานะล่าสุด และรอบรับอาหาร"
        breadcrumbs={[
          { label: "โรงอาหาร", href: "/canteen" },
          { label: "คำสั่งซื้อของฉัน", href: "/canteen/orders" },
          { label: order.order_no },
        ]}
        actions={
          <Link
            href="/canteen/orders"
            className="inline-flex h-10 items-center gap-2 rounded-md border-2 border-ink bg-white px-4 text-[13px] font-semibold text-ink"
          >
            <ArrowLeft className="size-4" /> กลับรายการ
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <CardHeader className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2">
              <ReceiptText className="size-4" /> {order.shop?.name ?? "ร้านค้า"}
            </CardTitle>
            <Badge tone={STATUS_TONE[order.status]}>{STATUS_LABEL[order.status]}</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="divide-y divide-line rounded border border-line">
              {(order.items ?? []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="text-ink">
                    {item.name_snapshot} × {item.quantity}
                  </span>
                  <span className="font-semibold text-ink">{formatTHB(item.line_total)} บาท</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t-2 border-ink/15 pt-3 text-sm">
              <span className="font-semibold text-ink">ยอดรวม</span>
              <span className="font-bold text-ink">{formatTHB(order.total_amount)} บาท</span>
            </div>
            {order.note ? <p className="text-xs text-muted">หมายเหตุ: {order.note}</p> : null}
            {order.cancellation_reason ? (
              <p className="text-xs text-rose-700">เหตุผลการยกเลิก: {order.cancellation_reason}</p>
            ) : null}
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
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock3 className="size-4" /> รอบรับอาหาร
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-ink-soft">
            {order.slot ? (
              <>
                <p>วันที่ {order.slot.slot_date}</p>
                <p>
                  เวลา {order.slot.start_time.slice(0, 5)}–{order.slot.end_time.slice(0, 5)}
                </p>
              </>
            ) : (
              <p className="text-muted">ไม่ระบุรอบรับ</p>
            )}
            <p className="text-xs text-muted">สร้างเมื่อ {formatDateTime(order.created_at)}</p>
            {order.shop?.contact_phone ? (
              <p className="text-xs text-muted">ติดต่อร้าน: {order.shop.contact_phone}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}