import { createClient } from "@/lib/supabase/server";
import type { CampusLocation } from "@/types";

export async function listCampusLocations(options: { includeInactive?: boolean } = {}) {
  const supabase = await createClient();
  let query = supabase.from("campus_locations").select("*").order("name");
  if (!options.includeInactive) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as CampusLocation[];
}

export async function getAppSettings(keys: string[]) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_settings").select("key, value").in("key", keys);
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((row) => [row.key as string, row.value as string | null]));
}

export async function getFacilityBookingSettings() {
  const settings = await getAppSettings([
    "facility_booking_enabled",
    "facility_booking_url",
    "facility_booking_description",
  ]);
  return {
    enabled: settings.facility_booking_enabled === "true",
    url: settings.facility_booking_url ?? "",
    description: settings.facility_booking_description ?? "",
  };
}