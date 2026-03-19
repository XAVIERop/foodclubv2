import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

const cafeSelect =
  "id, name, type, description, location, phone, hours, image_url, rating, total_reviews, is_active, created_at, updated_at, average_rating, total_ratings, cuisine_categories, accepting_orders, accept_delivery_orders, accept_table_orders, priority, slug, location_scope, loyalty_points_enabled, menu_card_url";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: "Server misconfigured: missing Supabase env variables" });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  try {
    let cafesData: any[] = [];

    const rpcResult = await supabase.rpc("get_cafes_ordered");
    if (!rpcResult.error && Array.isArray(rpcResult.data)) {
      cafesData = rpcResult.data;
    }

    const hasScopeData = cafesData.some(
      (cafe) => cafe?.location_scope === "ghs" || cafe?.location_scope === "off_campus"
    );

    if (cafesData.length === 0 || !hasScopeData) {
      const directResult = await supabase
        .from("cafes")
        .select(cafeSelect)
        .eq("is_active", true)
        .order("priority", { ascending: true, nullsFirst: false })
        .order("average_rating", { ascending: false, nullsFirst: false })
        .order("name", { ascending: true });

      if (directResult.error) {
        return res.status(502).json({ error: "Failed to fetch cafes from data source" });
      }

      cafesData = directResult.data || [];
    }

    res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
    return res.status(200).json({ cafes: cafesData, source: "api-proxy" });
  } catch (error) {
    return res.status(500).json({
      error: "Unexpected cafes API error",
      details: error instanceof Error ? error.message : "unknown",
    });
  }
}
