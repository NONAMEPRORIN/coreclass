import { Clock3, MapPin, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MediaImage } from "@/components/campus/media-image";
import { ActionForm } from "@/components/campus/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { createCanteenOrder } from "@/lib/actions/canteen";
import { formatTHB } from "@/lib/treasury-ui";
import type { CanteenShopWithMenu } from "@/lib/queries/canteen";

export function CanteenShopCard({ shop, canOrder = true }: { shop: CanteenShopWithMenu; canOrder?: boolean }) {
  const open = canOrder && shop.status === "active" && shop.accepting_orders && shop.menu_items.length > 0 && shop.pickup_slots.length > 0;

  return (
    <article className="overflow-hidden rounded-md border-2 border-ink/20 bg-white">
      <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
        <div className="flex h-32 items-center justify-center overflow-hidden bg-surface-muted">
          <MediaImage path={shop.image_path} alt={shop.name} fallback={<Utensils className="size-8 text-muted" />} />
        </div>
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={shop.status === "active" ? "success" : "neutral"}>
              {shop.status === "active" ? "เปิดขาย" : shop.status === "suspended" ? "ระงับ" : "ปิด"}
            </Badge>
            <Badge tone="neutral">ร้าน {shop.shop_no}</Badge>
            {shop.food_type ? <Badge tone="brand">{shop.food_type}</Badge> : null}
          </div>
          <h3 className="mt-1.5 text-[16px] font-bold text-ink">{shop.name}</h3>
          {shop.description ? <p className="mt-1 text-[13px] leading-5 text-muted">{shop.description}</p> : null}
          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {shop.location?.name ?? "โรงอาหาร"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3.5" /> สั่งล่วงหน้าอย่างน้อย {shop.order_cutoff_minutes} นาที
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-line p-4">
        {open ? (
          <details>
            <summary className="cursor-pointer text-sm font-bold text-ink">เปิดเมนูและสั่งอาหาร</summary>
            <ActionForm action={createCanteenOrder} submitLabel="ยืนยันสั่งอาหาร" className="mt-3 space-y-3">
              <input type="hidden" name="shop_id" value={shop.id} />
              <div className="grid gap-2 sm:grid-cols-2">
                {shop.menu_items.map((item) => (
                  <label key={item.id} className="flex items-center justify-between gap-3 rounded border border-line bg-surface-muted/40 px-3 py-2">
                    <span>
                      <span className="block text-xs font-bold text-ink">{item.name}</span>
                      <span className="text-[11px] text-muted">{formatTHB(item.price)} บาท</span>
                      {item.is_sold_out ? <Badge tone="danger" className="ml-2">หมด</Badge> : null}
                    </span>
                    <Input
                      name={`qty_${item.id}`}
                      type="number"
                      min={0}
                      max={20}
                      defaultValue={0}
                      disabled={item.is_sold_out}
                      className="h-9 w-16 text-center"
                      aria-label={`จำนวน ${item.name}`}
                    />
                  </label>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="รอบรับอาหาร" htmlFor={`slot-${shop.id}`} required>
                  <Select id={`slot-${shop.id}`} name="slot_id" required defaultValue={shop.pickup_slots[0]?.id ?? ""}>
                    {shop.pickup_slots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.slot_date} · {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="หมายเหตุ" htmlFor={`note-${shop.id}`}>
                  <Textarea id={`note-${shop.id}`} name="note" rows={1} maxLength={500} placeholder="เช่น ไม่ใส่ผัก" />
                </Field>
              </div>
            </ActionForm>
          </details>
        ) : (
          <p className="text-xs font-medium text-muted">
            {!canOrder
              ? "การสั่งอาหารล่วงหน้าเปิดให้เฉพาะบัญชีนักเรียน"
              : shop.status !== "active"
                ? "ร้านนี้ยังไม่เปิดให้สั่งอาหาร"
                : !shop.accepting_orders
                  ? "ร้านปิดรับออเดอร์ชั่วคราว"
                  : "ยังไม่มีเมนูหรือรอบรับอาหาร"}
          </p>
        )}
      </div>
    </article>
  );
}