const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: "Server misconfigured: missing Supabase env variables" });
  }

  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Missing email or password" });
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ email, password }),
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload?.access_token || !payload?.refresh_token) {
      return res.status(response.status || 401).json({
        error: payload?.error_description || payload?.msg || payload?.error || "Invalid login credentials",
      });
    }

    return res.status(200).json({
      access_token: payload.access_token,
      refresh_token: payload.refresh_token,
      user: payload.user || null,
      token_type: payload.token_type || "bearer",
      expires_in: payload.expires_in || null,
      source: "api-proxy",
    });
  } catch (error) {
    return res.status(500).json({
      error: "Auth proxy sign-in failed",
      details: error instanceof Error ? error.message : "unknown",
    });
  }
}
