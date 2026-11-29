import { createClient } from "@/lib/supabase/server";
import type { MarketplaceListing } from "@/types";

export async function listMarketplaceListings(options: { q?: string; category?: string } = {}) {
  const supabase = await createClient();
  let query = supabase
    .from("marketplace_listings")
    .select(
      `*, seller:profiles!marketplace_listings_seller_id_fkey (id, full_name, avatar_url)`,
    )
    .order("created_at", { ascending: false })
    .limit(120);
  if (options.category) query = query.eq("category", options.category);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  let rows = (data ?? []) as unknown as MarketplaceListing[];
  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((listing) =>
      `${listing.title} ${listing.description} ${listing.category}`.toLowerCase().includes(search),
    );
  }
  return rows;
}