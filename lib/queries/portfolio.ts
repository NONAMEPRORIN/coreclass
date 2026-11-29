import { createClient } from "@/lib/supabase/server";
import type { PortfolioItem, StudentPortfolio } from "@/types";

export async function getMyPortfolio(profileId: string) {
  const supabase = await createClient();
  const [{ data: portfolio, error }, { data: items }] = await Promise.all([
    supabase.from("student_portfolios").select("*").eq("profile_id", profileId).maybeSingle(),
    supabase.from("portfolio_items").select("*").eq("profile_id", profileId).order("position").order("created_at"),
  ]);
  if (error) throw new Error(error.message);
  return {
    portfolio: portfolio as StudentPortfolio | null,
    items: (items ?? []) as PortfolioItem[],
  };
}

export async function listPublicPortfolios() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_portfolios")
    .select(
      `*, profile:profiles!student_portfolios_profile_id_fkey (id, full_name, avatar_url, class_id)`,
    )
    .in("visibility", ["school", "public"])
    .order("updated_at", { ascending: false })
    .limit(60);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as StudentPortfolio[];
  if (!rows.length) return rows;

  const { data: items } = await supabase
    .from("portfolio_items")
    .select("*")
    .in("profile_id", rows.map((row) => row.profile_id))
    .order("position")
    .order("created_at");

  const grouped = new Map<string, PortfolioItem[]>();
  for (const item of (items ?? []) as PortfolioItem[]) {
    grouped.set(item.profile_id, [...(grouped.get(item.profile_id) ?? []), item]);
  }
  return rows.map((row) => ({ ...row, items: grouped.get(row.profile_id) ?? [] }));
}

export type SharedPortfolio = {
  profile: { full_name: string; avatar_url: string | null; class_name: string | null };
  portfolio: { headline: string | null; bio: string | null; interests: string[]; skills: string[] };
  items: PortfolioItem[];
};

export async function getSharedPortfolio(slug: string): Promise<SharedPortfolio | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_shared_portfolio", { p_slug: slug });
  if (error) throw new Error(error.message);
  const payload = (Array.isArray(data) ? data[0] : data) as
    | {
        full_name?: string | null;
        avatar_url?: string | null;
        class_name?: string | null;
        headline?: string | null;
        bio?: string | null;
        interests?: string[] | null;
        skills?: string[] | null;
        items?: PortfolioItem[] | null;
      }
    | null
    | undefined;
  if (!payload) return null;
  return {
    profile: {
      full_name: payload.full_name ?? "นักเรียน",
      avatar_url: payload.avatar_url ?? null,
      class_name: payload.class_name ?? null,
    },
    portfolio: {
      headline: payload.headline ?? null,
      bio: payload.bio ?? null,
      interests: payload.interests ?? [],
      skills: payload.skills ?? [],
    },
    items: payload.items ?? [],
  };
}