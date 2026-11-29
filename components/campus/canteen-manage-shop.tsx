import { Clock3, Pencil, ReceiptText, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/campus/action-form";
import { ActionButton } from "@/components/ui/action-button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { saveCanteenShop, saveMenuItem, savePickupSlot, transitionCanteenOrder } from "@/lib/actions/canteen";
import { formatTHB } from "@/lib/treasury-ui";
import { formatDateTime } from "@/lib/utils";
import type { CanteenOrder, CampusLocation } from "@/types";
import type { CanteenShopWithMenu } from "@/lib/queries/canteen";

export function CanteenManageShop({
  shop,
  orders,
  locations,
}: {
  shop: CanteenShopWithMenu;
  orders: CanteenOrder[];
  locations: CampusLocation[];
}) {
  const activeOrders = orders.filter((order) => !["completed", "cancelled", "rejected"].includes(order.status));

  return (
    <section className="space-y-4 rounded-lg border-[3px] border-ink bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={shop.status === "active" ? "success" : "neutral"}>{shop.status}</Badge>
            <Badge tone="neutral">ร้าน {shop.shop_no}</Badge>
            {!shop.accepting_orders ? <Badge tone="danger">ปิดรับออเดอร์</Badge> : null}
          </div>
          <h2 className="mt-1.5 text-lg font-bold text-ink">{shop.name}</h2>
          <p className="text-xs text-muted">
            {shop.location?.name ?? "ไม่ระบุสถานที่"} · เมนู {shop.menu_items.length} · รอบรับ {shop.pickup_slots.length}
          </p>
        </div>
        <details className="w-full sm:w-auto">
          <summary className="inline-flex cursor-pointer items-center gap-1 rounded-md border-2 border-ink bg-white px-3 py-2 text-xs font-semibold">
            <Pencil className="size-3.5" /> แก้ไขร้าน
          </summary>
          <div className="mt-3 rounded border border-line bg-white p-3 sm:w-[360px]">
            <ActionForm action={saveCanteenShop} submitLabel="บันทึกร้าน" className="space-y-3">
              <input type="hidden" name="id" value={shop.id} />
              <Field label="ชื่อร้าน" htmlFor={`shop-name-${shop.id}`} required>
                <Input id={`shop-name-${shop.id}`} name="name" defaultValue={shop.name} required />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="เลขร้าน" htmlFor={`shop-no-${shop.id}`} required>
                  <Input id={`shop-no-${shop.id}`} name="shop_no" defaultValue={shop.shop_no} required />
                </Field>
                <Field label="สถานะ" htmlFor={`shop-status-${shop.id}`}>
                  <Select id={`shop-status-${shop.id}`} name="status" defaultValue={shop.status}>
                    <option value="pending">รออนุมัติ</option>
                    <option value="active">เปิดขาย</option>
                    <option value="suspended">ระงับ</option>
                    <option value="closed">ปิด</option>
                  </Select>
                </Field>
              </div>
              <Field label="สถานที่" htmlFor={`shop-location-${shop.id}`}>
                <Select id={`shop-location-${shop.id}`} name="location_id" defaultValue={shop.location_id ?? ""}>
                  <option value="">ไม่ระบุ</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="ประเภทอาหาร" htmlFor={`shop-food-${shop.id}`}>
                <Input id={`shop-food-${shop.id}`} name="food_type" defaultValue={shop.food_type ?? ""} />
              </Field>
              <Field label="รายละเอียด" htmlFor={`shop-desc-${shop.id}`}>
                <Textarea id={`shop-desc-${shop.id}`} name="description" rows={2} defaultValue={shop.description ?? ""} />
              </Field>
              <Field label="เบอร์ติดต่อ" htmlFor={`shop-phone-${shop.id}`}>
                <Input id={`shop-phone-${shop.id}`} name="contact_phone" defaultValue={shop.contact_phone ?? ""} />
              </Field>
              <Field label="ตัดรอบล่วงหน้า (นาที)" htmlFor={`shop-cutoff-${shop.id}`}>
                <Input id={`shop-cutoff-${shop.id}`} name="order_cutoff_minutes" type="number" min={0} max={240} defaultValue={shop.order_cutoff_minutes} />
              </Field>
              <label className="flex items-center gap-2 text-xs font-medium text-ink">
                <input type="checkbox" name="accepting_orders" defaultChecked={shop.accepting_orders} className="size-4 accent-[#111111]" />
                เปิดรับออเดอร์
              </label>
              <Field label="รูปหน้าร้าน" htmlFor={`shop-image-${shop.id}`}>
                <Input id={`shop-image-${shop.id}`} name="image" type="file" accept="image/*" />
              </Field>
            </ActionForm>
          </div>
        </details>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded border border-line bg-white p-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Utensils className="size-4" /> เมนู ({shop.menu_items.length})
          </h3>
          <ul className="mt-2 space-y-2">
            {shop.menu_items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 rounded border border-line/70 px-2 py-1.5 text-xs">
                <span>
                  <span className="font-semibold text-ink">{item.name}</span>
                  <span className="ml-2 text-muted">{formatTHB(item.price)} บาท</span>
                  {item.is_sold_out ? <Badge tone="danger" className="ml-2">หมด</Badge> : null}
                </span>
                <span className="text-[10px] text-muted">{item.category ?? "-"}</span>
              </li>
            ))}
          </ul>
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-bold text-ink">+ เพิ่มเมนู</summary>
            <ActionForm action={saveMenuItem} submitLabel="เพิ่มเมนู" className="mt-2 space-y-2">
              <input type="hidden" name="shop_id" value={shop.id} />
              <Input name="name" placeholder="ชื่อเมนู" required />
              <div className="grid grid-cols-2 gap-2">
                <Input name="price" type="number" min={0} step="0.01" placeholder="ราคา" required />
                <Input name="category" placeholder="หมวด" />
              </div>
              <Textarea name="description" rows={1} placeholder="รายละเอียด" />
              <Input name="image" type="file" accept="image/*" />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" name="is_available" defaultChecked className="size-4 accent-[#111111]" /> พร้อมขาย
              </label>
            </ActionForm>
          </details>
        </div>

        <div className="rounded border border-line bg-white p-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Clock3 className="size-4" /> รอบรับอาหาร ({shop.pickup_slots.length})
          </h3>
          <ul className="mt-2 space-y-2">
            {shop.pickup_slots.map((slot) => (
              <li key={slot.id} className="rounded border border-line/70 px-2 py-1.5 text-xs text-ink">
                {slot.slot_date} · {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)} · สูงสุด {slot.max_orders}
              </li>
            ))}
          </ul>
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-bold text-ink">+ เพิ่มรอบรับ</summary>
            <ActionForm action={savePickupSlot} submitLabel="เพิ่มรอบ" className="mt-2 space-y-2">
              <input type="hidden" name="shop_id" value={shop.id} />
              <Input name="slot_date" type="date" required />
              <div className="grid grid-cols-2 gap-2">
                <Input name="start_time" type="time" required />
                <Input name="end_time" type="time" required />
              </div>
              <Input name="max_orders" type="number" min={1} max={500} defaultValue={20} />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" name="is_active" defaultChecked className="size-4 accent-[#111111]" /> เปิดใช้งาน
              </label>
            </ActionForm>
          </details>
        </div>
      </div>

      <div className="rounded border border-line bg-white p-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
          <ReceiptText className="size-4" /> ออเดอร์ที่ต้องดูแล ({activeOrders.length})
        </h3>
        {activeOrders.length === 0 ? (
          <p className="mt-2 text-xs text-muted">ไม่มีออเดอร์ค้าง</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {activeOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                <div>
                  <p className="font-semibold text-ink">
                    {order.order_no} · {order.student?.full_name ?? "นักเรียน"}
                  </p>
                  <p className="text-muted">
                    {formatTHB(order.total_amount)} บาท · {formatDateTime(order.created_at)} · {order.status}
                  </p>
                </div>
                <TransitionButtons order={order} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function TransitionButtons({ order }: { order: CanteenOrder }) {
  const next: { status: string; label: string; variant: "primary" | "secondary" | "danger" | "ghost" }[] =
    order.status === "pending"
      ? [
          { status: "accepted", label: "รับออเดอร์", variant: "primary" },
          { status: "rejected", label: "ปฏิเสธ", variant: "danger" },
        ]
      : order.status === "accepted"
        ? [{ status: "preparing", label: "เริ่มเตรียม", variant: "primary" }]
        : order.status === "preparing"
          ? [{ status: "ready", label: "พร้อมรับ", variant: "primary" }]
          : order.status === "ready"
            ? [{ status: "completed", label: "ลูกค้ารับแล้ว", variant: "secondary" }]
            : [];

  return (
    <div className="flex flex-wrap gap-2">
      {next.map((item) => (
        <ActionButton
          key={item.status}
          action={transitionCanteenOrder}
          payload={{ order_id: order.id, status: item.status }}
          variant={item.variant}
          confirmTitle={`เปลี่ยนสถานะเป็น ${item.label}?`}
        >
          {item.label}
        </ActionButton>
      ))}
    </div>
  );
}