const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

export default async function handler(req: any, res: any) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: "Server misconfigured: missing Supabase env variables" });
  }

  const rawPath = req.query?.path;
  const path = Array.isArray(rawPath) ? rawPath[0] : rawPath;
  if (!path || typeof path !== "string") {
    return res.status(400).json({ error: "Missing function path" });
  }

  const queryParams = new URLSearchParams();
  Object.entries(req.query || {}).forEach(([key, value]) => {
    if (key === "path" || typeof value === "undefined") return;
    if (Array.isArray(value)) {
      value.forEach((entry) => queryParams.append(key, String(entry)));
    } else {
      queryParams.append(key, String(value));
    }
  });

  const url = `${SUPABASE_URL}/functions/v1/${path}${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;

  try {
    const headers = new Headers();
    Object.entries(req.headers || {}).forEach(([key, value]) => {
      if (!value) return;
      const lower = key.toLowerCase();
      if (lower === "host" || lower === "content-length") return;
      headers.set(key, Array.isArray(value) ? value.join(",") : String(value));
    });
    if (!headers.has("apikey")) {
      headers.set("apikey", SUPABASE_ANON_KEY);
    }

    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : JSON.stringify(req.body),
    });

    const text = await upstream.text();
    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      res.setHeader("content-type", contentType);
    }
    return res.status(upstream.status).send(text);
  } catch (error) {
    return res.status(502).json({
      error: "Supabase functions proxy request failed",
      details: error instanceof Error ? error.message : "unknown",
    });
  }
}
