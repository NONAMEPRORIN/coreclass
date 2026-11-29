import { createClient } from "@/lib/supabase/server";
import type { CampusMomentAlbum } from "@/types";

export async function listMomentAlbums(options: { q?: string } = {}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("campus_moment_albums")
    .select(
      `*, creator:profiles!campus_moment_albums_created_by_fkey (id, full_name, avatar_url),
       photos:campus_moment_photos (id, album_id, storage_path, caption, position, created_by, created_at)`,
    )
    .order("event_date", { ascending: false })
    .limit(60);
  if (error) throw new Error(error.message);
  let rows = (data ?? []) as unknown as CampusMomentAlbum[];
  const search = options.q?.trim().toLowerCase();
  if (search) rows = rows.filter((album) => `${album.title} ${album.description ?? ""}`.toLowerCase().includes(search));
  return rows.map((album) => ({
    ...album,
    photos: [...(album.photos ?? [])].sort((a, b) => a.position - b.position),
  }));
}