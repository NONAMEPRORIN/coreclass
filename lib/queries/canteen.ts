import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import type { CanteenMenuItem, CanteenOrder, CanteenPickupSlot, CanteenShop } from "@/types";

export type CanteenShopWithMenu = CanteenShop & {
  menu_items: CanteenMenuItem[];
  pickup_slots: CanteenPickupSlot[];
};

export async function listCanteenCatalog() {
  const supabase = await createClient();
  const today = todayIso();
  const [{ data: shopRows, error }, { data: menuRows }, { data: slotRows }] = await Promise.all([
    supabase
      .from("canteen_shops")
      .select("*, location:campus_locations (id, name)")
      .in("status", ["active", "suspended", "closed"])
      .order("shop_no"),
    supabase
      .from("canteen_menu_items")
      .select("*")
      .eq("is_available", true)
      .order("category")
      .order("name"),
    supabase
      .from("canteen_pickup_slots")
      .select("*")
      .gte("slot_date", today)
      .eq("is_active", true)
      .order("slot_date")
      .order("start_time")
      .limit(120),
  ]);
  if (error) throw new Error(error.message);

  const menus = (menuRows ?? []) as CanteenMenuItem[];
  const slots = (slotRows ?? []) as CanteenPickupSlot[];
  return ((shopRows ?? []) as unknown as CanteenShop[]).map<CanteenShopWithMenu>((shop) => ({
    ...shop,
    menu_items: menus.filter((item) => item.shop_id === shop.id),
    pickup_slots: slots.filter((slot) => slot.shop_id === shop.id),
  }));
}

export function todayIso() {
  const now = new Date();
  const bangkok = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 10);
}

export async function listMyCanteenOrders(studentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("canteen_orders")
    .select(
      `*, shop:canteen_shops (id, name, shop_no), slot:canteen_pickup_slots (*),
       items:canteen_order_items (id, order_id, menu_item_id, name_snapshot, unit_price, quantity, line_total)`,
    )
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CanteenOrder[];
}

export async function getMyCanteenOrder(orderId: string, studentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("canteen_orders")
    .select(
      `*, shop:canteen_shops (id, name, shop_no, contact_phone), slot:canteen_pickup_slots (*),
       items:canteen_order_items (id, order_id, menu_item_id, name_snapshot, unit_price, quantity, line_total)`,
    )
    .eq("id", orderId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data ?? null) as unknown as CanteenOrder | null;
}

export async function listShopOrders(shopId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("canteen_orders")
    .select(
      `*, student:profiles!canteen_orders_student_id_fkey (id, full_name, avatar_url),
       slot:canteen_pickup_slots (*),
       items:canteen_order_items (id, order_id, menu_item_id, name_snapshot, unit_price, quantity, line_total)`,
    )
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CanteenOrder[];
}

export async function getManagedCanteenData() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  const [{ data: shopRows, error }, { data: menuRows }, { data: slotRows }] = await Promise.all([
    supabase.from("canteen_shops").select("*, location:campus_locations (id, name)").order("shop_no"),
    supabase.from("canteen_menu_items").select("*").order("name"),
    supabase.from("canteen_pickup_slots").select("*").gte("slot_date", todayIso()).order("slot_date").order("start_time"),
  ]);
  if (error) throw new Error(error.message);

  let visibleShops = (shopRows ?? []) as unknown as CanteenShop[];
  if (user?.role === "canteen_vendor") {
    const { data: memberships } = await supabase
      .from("canteen_shop_members")
      .select("shop_id")
      .eq("profile_id", user.id);
    const allowed = new Set((memberships ?? []).map((row) => row.shop_id as string));
    visibleShops = visibleShops.filter((shop) => allowed.has(shop.id));
  }

  const menus = (menuRows ?? []) as CanteenMenuItem[];
  const slots = (slotRows ?? []) as CanteenPickupSlot[];
  const shops = visibleShops.map((shop) => ({
    ...shop,
    menu_items: menus.filter((item) => item.shop_id === shop.id),
    pickup_slots: slots.filter((slot) => slot.shop_id === shop.id),
  }));
  return shops;
}

export async function listCanteenVendorProfiles() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "canteen_vendor")
    .eq("status", "active")
    .order("full_name");
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; full_name: string; email: string }[];
}