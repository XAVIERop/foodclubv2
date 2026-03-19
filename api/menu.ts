import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

const isUUID = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: "Server misconfigured: missing Supabase env variables" });
  }

  const rawIdentifier = req.query?.identifier;
  const identifier = Array.isArray(rawIdentifier) ? rawIdentifier[0] : rawIdentifier;
  if (!identifier || typeof identifier !== "string") {
    return res.status(400).json({ error: "Missing menu identifier" });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  try {
    let cafeQuery = supabase.from("cafes").select("*, tuesday_nonveg_disabled").limit(1);

    if (identifier === "bannaschowki") {
      cafeQuery = cafeQuery.or("slug.eq.bannaschowki,name.ilike.%banna%chowki%");
    } else if (isUUID(identifier)) {
      cafeQuery = cafeQuery.eq("id", identifier);
    } else {
      cafeQuery = cafeQuery.eq("slug", identifier);
    }

    const cafeResult = await cafeQuery.single();
    if (cafeResult.error || !cafeResult.data) {
      return res.status(404).json({ error: "Cafe not found" });
    }

    const cafe = cafeResult.data;
    const now = new Date().toISOString();
    const today = now.split("T")[0];

    const [offersResult, categoryOrdersResult, menuResult] = await Promise.all([
      supabase
        .from("cafe_offers")
        .select("*")
        .eq("cafe_id", cafe.id)
        .eq("is_active", true)
        .or(`end_date.is.null,end_date.gte.${today}`)
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or("menu_type.eq.both,menu_type.eq.regular")
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("menu_categories")
        .select("category_name, display_order")
        .eq("cafe_id", cafe.id)
        .order("display_order", { ascending: true }),
      supabase
        .from("menu_items")
        .select("*")
        .eq("cafe_id", cafe.id)
        .eq("is_available", true)
        .eq("available_for_normal_order", true)
        .order("category", { ascending: true })
        .order("display_order", { ascending: true, nullsFirst: false })
        .order("name", { ascending: true }),
    ]);

    if (menuResult.error) {
      return res.status(502).json({ error: "Failed to fetch menu items from data source" });
    }

    const offers = offersResult.error ? [] : offersResult.data || [];
    const categoryOrders = categoryOrdersResult.error ? [] : categoryOrdersResult.data || [];
    const menuItems = menuResult.data || [];

    res.setHeader("Cache-Control", "public, s-maxage=20, stale-while-revalidate=90");
    return res.status(200).json({
      cafe,
      offers,
      categoryOrders,
      menuItems,
      source: "api-proxy",
    });
  } catch (error) {
    return res.status(500).json({
      error: "Unexpected menu API error",
      details: error instanceof Error ? error.message : "unknown",
    });
  }
}
