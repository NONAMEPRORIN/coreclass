import { createClient } from "@/lib/supabase/server";
import type { LostFoundPost } from "@/types";
import type { SessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

const POST_SELECT = `id, reporter_id, kind, item_name, category, color, description, location_id, occurred_at,
  image_path, status, review_note, reviewed_by, reviewed_at, created_at, updated_at,
  reporter:profiles!lost_found_posts_reporter_id_fkey (id, full_name, avatar_url),
  location:campus_locations (id, name),
  claims:lost_found_claims (id, post_id, claimant_id, message, proof, status, reviewed_by, review_note, reviewed_at, returned_at, created_at, updated_at,
    claimant:profiles!lost_found_claims_claimant_id_fkey (id, full_name, avatar_url))`;

export async function listLostFoundPosts(
  user: SessionUser,
  options: { kind?: string; status?: string; q?: string } = {},
) {
  const supabase = await createClient();
  let query = supabase.from("lost_found_posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(200);
  if (options.kind === "lost" || options.kind === "found") query = query.eq("kind", options.kind);
  if (options.status) query = query.eq("status", options.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let rows = (data ?? []) as unknown as LostFoundPost[];
  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((post) =>
      `${post.item_name} ${post.description ?? ""} ${post.category} ${post.color ?? ""} ${post.location?.name ?? ""}`
        .toLowerCase()
        .includes(search),
    );
  }
  if (!hasPermission(user, "lost_found.review") && !hasPermission(user, "lost_found.manage")) {
    rows = rows.map((post) => ({
      ...post,
      claims: (post.claims ?? []).filter(
        (claim) => claim.claimant_id === user.id || post.reporter_id === user.id,
      ),
    }));
  }
  return rows;
}