// Process pending whatsapp_outbox rows. Respects WHATSAPP_DRY_RUN.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const WHATSAPP_ACCESS_TOKEN = Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "";
const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";
const WHATSAPP_DRY_RUN = Deno.env.get("WHATSAPP_DRY_RUN") === "true";

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

async function sendTextMessage(toPhone: string, body: string): Promise<{ ok: boolean; error?: string }> {
  if (WHATSAPP_DRY_RUN) {
    console.log("[DRY RUN] Would send to", toPhone.slice(-4), ":", body.slice(0, 80) + "...");
    return { ok: true };
  }
  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    return { ok: false, error: "WhatsApp not configured" };
  }
  const res = await fetch(`https://graph.facebook.com/v19.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: toPhone.replace(/^\+/, "").replace(/\D/g, ""),
      type: "text",
      text: { body: body.slice(0, 4096) },
    }),
  });
  const text = await res.text();
  if (!res.ok) return { ok: false, error: text };
  return { ok: true };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  const sb = createClient(
    Deno.env.get("SUPABASE_URL") || "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
  );

  try {
    const { data: pending } = await sb
      .from("whatsapp_outbox")
      .select("id, cafe_id, phone, event_type, message_body, template_name, payload_json, attempts, max_attempts")
      .eq("status", "pending")
      .lte("scheduled_for", new Date().toISOString())
      .order("scheduled_for", { ascending: true })
      .limit(20);

    if (!pending || pending.length === 0) {
      return new Response(
        JSON.stringify({ success: true, processed: 0, dryRun: WHATSAPP_DRY_RUN }),
        { headers: CORS_HEADERS }
      );
    }

    let processed = 0;
    for (const row of pending) {
      const body = row.message_body || `Message from your cafe (${row.event_type})`;
      const phone = normalizePhone(row.phone);
      if (phone.length < 10) {
        await sb.from("whatsapp_outbox").update({ status: "skipped", last_error: "Invalid phone" }).eq("id", row.id);
        continue;
      }

      const { data: pref } = await sb.from("whatsapp_bot_preferences").select("opted_out").eq("phone", phone).maybeSingle();
      if (pref?.opted_out) {
        await sb.from("whatsapp_outbox").update({ status: "skipped", last_error: "opted_out" }).eq("id", row.id);
        continue;
      }

      const result = await sendTextMessage(phone, body);
      const newAttempts = (row.attempts || 0) + 1;

      if (result.ok) {
        await sb.from("whatsapp_outbox").update({
          status: "sent",
          attempts: newAttempts,
          sent_at: new Date().toISOString(),
          last_error: null,
        }).eq("id", row.id);
        processed++;
      } else {
        const isLastAttempt = newAttempts >= (row.max_attempts || 3);
        await sb.from("whatsapp_outbox").update({
          status: isLastAttempt ? "failed" : "pending",
          attempts: newAttempts,
          last_error: result.error?.slice(0, 500) || "Send failed",
          scheduled_for: isLastAttempt ? undefined : new Date(Date.now() + 60 * 1000).toISOString(),
        }).eq("id", row.id);
      }

      if (!WHATSAPP_DRY_RUN) await new Promise((r) => setTimeout(r, 500));
    }

    return new Response(
      JSON.stringify({ success: true, processed, total: pending.length, dryRun: WHATSAPP_DRY_RUN }),
      { headers: CORS_HEADERS }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Processor failed",
      }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
});
