import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const WHATSAPP_VERIFY_TOKEN = Deno.env.get("WHATSAPP_VERIFY_TOKEN") || "";
const WHATSAPP_ACCESS_TOKEN = Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "";
const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";
const WHATSAPP_APP_SECRET = Deno.env.get("WHATSAPP_APP_SECRET") || "";
const WHATSAPP_DRY_RUN = Deno.env.get("WHATSAPP_DRY_RUN") === "true";
const PUBLIC_APP_URL = Deno.env.get("PUBLIC_APP_URL") || "https://mujfoodclub.in";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") || "";

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-hub-signature-256"
};

function normalizePhone(raw: string | null | undefined) {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function parseTrackCommand(text: string) {
  const match = text.trim().match(/^track\s+([a-z0-9-]+)$/i);
  return match ? match[1].toUpperCase() : null;
}

function parsePayCommand(text: string) {
  const match = text.trim().match(/^pay\s+([a-z0-9-]+)$/i);
  return match ? match[1].toUpperCase() : null;
}

function parseReservationCommand(text: string) {
  const match = text.trim().match(/^reserve\s+table\s+([a-z0-9]+)\s+(.+)$/i);
  if (!match) return null;
  return { tableNo: match[1].toUpperCase(), time: match[2].trim().slice(0, 60) };
}

function parseRating(text: string) {
  const match = text.trim().match(/^rate\s+([1-5])(?:\s+(.+))?$/i);
  if (!match) return null;
  return { score: Number(match[1]), note: (match[2] || "").trim().slice(0, 220) };
}

function parseOrderCommand(text: string) {
  const match = text.trim().match(/^order\s+(.+)$/i);
  return match ? match[1].slice(0, 500) : null;
}

async function sendTextMessage(toPhone: string, body: string) {
  if (WHATSAPP_DRY_RUN) {
    console.log("[DRY RUN] Would send WhatsApp to", toPhone.slice(-4), ":", body.slice(0, 80) + "...");
    return "dry-run-" + Date.now();
  }
  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    throw new Error("Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID");
  }

  const res = await fetch(`https://graph.facebook.com/v19.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: toPhone,
      type: "text",
      text: { body: body.slice(0, 4096) }
    })
  });

  const responseText = await res.text();
  if (!res.ok) {
    throw new Error(`WhatsApp send failed (${res.status}): ${responseText}`);
  }

  try {
    const parsed = JSON.parse(responseText);
    return String(parsed?.messages?.[0]?.id || "");
  } catch {
    return "";
  }
}

async function getMediaUrl(mediaId: string): Promise<string> {
  const res = await fetch(`https://graph.facebook.com/v19.0/${mediaId}`, {
    headers: { Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}` }
  });
  if (!res.ok) throw new Error("Failed to fetch media metadata from Meta");
  const data = await res.json();
  return data.url;
}

async function downloadMedia(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}` }
  });
  if (!res.ok) throw new Error("Failed to download media bytes from Meta");
  return await res.arrayBuffer();
}

async function parseWithAI(prompt: string, mediaBuffer?: ArrayBuffer): Promise<string> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) throw new Error("GEMINI_API_KEY not configured in Supabase secrets");
  
  const parts: any[] = [{ text: prompt }];
  if (mediaBuffer) {
    const base64 = btoa(String.fromCharCode(...new Uint8Array(mediaBuffer)));
    parts.unshift({ inline_data: { mime_type: "audio/ogg", data: base64 } });
  }

  // Use gemini-flash-latest which was verified to work with this key
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`;
  
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }]
    })
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error(`Gemini AI Error (${res.status}):`, errorText);
    throw new Error(`Gemini AI failed with status ${res.status}`);
  }
  
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return text;
}

async function getCafeMenuContext(sb: any, cafeId: string | null): Promise<string> {
  let targetCafeId = cafeId;
  if (!targetCafeId) {
    const { data } = await sb.from("cafes").select("id").eq("is_active", true).limit(1).maybeSingle();
    targetCafeId = data?.id || null;
  }
  if (!targetCafeId) return "No menu context available.";
  
  const { data } = await sb.from("menu_items").select("name, price").eq("cafe_id", targetCafeId).eq("is_available", true).limit(30);
  return (data || []).map((m: any) => `${m.name} (Rs ${m.price})`).join(", ");
}

function extractJSON(text: string) {
  try {
    // If it's already clean JSON
    return JSON.parse(text);
  } catch {
    // Try to find JSON block in markdown
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function verifyMetaSignature(rawBody: string, signatureHeader: string | null): Promise<boolean> {
  if (!WHATSAPP_APP_SECRET) return true;
  if (!signatureHeader) return false;
  if (!signatureHeader.startsWith("sha256=")) return false;
  const incomingHex = signatureHeader.slice(7);
  const key = new TextEncoder().encode(WHATSAPP_APP_SECRET);
  const data = new TextEncoder().encode(rawBody);
  const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, data);
  const bytes = new Uint8Array(signature);
  const expectedHex = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  return expectedHex === incomingHex;
}

async function processInboundMessage(sb: ReturnType<typeof createClient>, fromPhone: string, text: string, waMessageId?: string) {
  const normalizedPhone = normalizePhone(fromPhone);
  if (!normalizedPhone || !text.trim()) return;

  if (waMessageId) {
    const { data: existing } = await sb
      .from("whatsapp_messages")
      .select("id")
      .eq("wa_message_id", waMessageId)
      .eq("direction", "inbound")
      .maybeSingle();
    if (existing) return;
  }

  await sb.from("whatsapp_messages").insert({
    phone: normalizedPhone,
    direction: "inbound",
    message_text: text.slice(0, 2000),
    wa_message_id: waMessageId || null,
    payload_json: { source: "meta_webhook" }
  });

  let lower = text.trim().toLowerCase();
  
  const structuredAI = extractJSON(text);
  if (structuredAI) {
    if (structuredAI.intent === "text" && structuredAI.text) {
      text = structuredAI.text;
      lower = text.toLowerCase();
    }
  }

  const { data: pref } = await sb
    .from("whatsapp_bot_preferences")
    .select("phone, opted_out")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  const optedOut = !!pref?.opted_out;
  if (lower === "stop") {
    await sb.from("whatsapp_bot_preferences").upsert({
      phone: normalizedPhone,
      opted_out: true,
      updated_at: new Date().toISOString()
    });
    const outboundId = await sendTextMessage(normalizedPhone, "You are unsubscribed from WhatsApp updates. Reply START to re-enable.");
    await sb.from("whatsapp_messages").insert({
      phone: normalizedPhone,
      direction: "outbound",
      message_text: "You are unsubscribed from WhatsApp updates. Reply START to re-enable.",
      wa_message_id: outboundId || null,
      payload_json: { intent: "optout" }
    });
    return;
  }

  if (lower === "start") {
    await sb.from("whatsapp_bot_preferences").upsert({
      phone: normalizedPhone,
      opted_out: false,
      updated_at: new Date().toISOString()
    });
  } else if (optedOut) {
    return;
  }

  const trackOrderNo = parseTrackCommand(text);
  const payOrderNo = parsePayCommand(text);
  const reserveRequest = parseReservationCommand(text);
  const rating = parseRating(text);
  let orderRequest = structuredAI?.intent === "order" ? text : parseOrderCommand(text);

  const { data: session } = await sb.from("whatsapp_sessions").select("selected_cafe_id, current_step").eq("phone", normalizedPhone).maybeSingle();
  let cafeId = session?.selected_cafe_id || null;

  if (!cafeId) {
    // For standalone projects like Bhursas, the first active cafe is the only one.
    const { data: defaultCafe } = await sb.from("cafes").select("id").eq("is_active", true).order("created_at", { ascending: true }).limit(1).maybeSingle();
    cafeId = defaultCafe?.id || null;
  }

  // Fetch Cafe Settings for Math & Logic
  const { data: cafeSettings } = await sb.from("cafes").select("*").eq("id", cafeId).single();
  
  // BRANDING: Use Cafe Name if available, otherwise fallback to project-neutral name
  const cafeName = cafeSettings?.name || Deno.env.get("BRAND_NAME") || "Assistant";

  // Try to match profile by phone
  const { data: profile } = await sb.from("profiles").select("id, full_name").eq("phone", normalizedPhone).maybeSingle();
  const userId = profile?.id || null;
  const customerName = profile?.full_name || "WhatsApp Guest";

  // If text starts with '{' it might be already parsed AI JSON from audio
  // Otherwise, if it's a typed ORDER command, we should AI parse it now
  if (orderRequest && !orderRequest.trim().startsWith("{")) {
    try {
      const menuContext = await getCafeMenuContext(sb, cafeId);
      const aiPrompt = `The user wants to order: "${orderRequest}". 
      Match items against this menu: ${menuContext}.
      Return ONLY a JSON object: { "intent": "order", "items": [{ "name": string, "quantity": number, "price": number }] }.`;
      orderRequest = await parseWithAI(aiPrompt);
    } catch (e) {
      console.error("AI Text Parsing failed", e);
      // Fallback to raw text order logic (handled below as structuredItems.length === 0)
    }
  }

  let reply = "";
  let intent = "help";

  if (trackOrderNo) {
    intent = "track";
    const { data: order } = await sb
      .from("orders")
      .select("id, order_number, status, payment_status, total_amount, created_at")
      .eq("order_number", trackOrderNo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!order) {
      reply = `I could not find order ${trackOrderNo}. Reply HELP for supported commands.`;
    } else {
      reply = `Order ${order.order_number}\nStatus: ${String(order.status).replaceAll("_", " ")}\nPayment: ${order.payment_status || "pending"}\nTotal: Rs ${Math.round(Number(order.total_amount || 0))}`;
    }
  } else if (payOrderNo) {
    intent = "payment_recovery";
    const { data: order } = await sb
      .from("orders")
      .select("id, order_number, payment_status, delivery_notes")
      .eq("order_number", payOrderNo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!order) {
      reply = `I could not find order ${payOrderNo}.`;
    } else if (order.payment_status === "paid") {
      reply = `Order ${order.order_number} is already paid.`;
    } else {
      const noteText = String(order.delivery_notes || "");
      const matchedUrl = noteText.match(/https?:\/\/\S+/i)?.[0] || `${PUBLIC_APP_URL}/checkout`;
      reply = `Complete payment for ${order.order_number}: ${matchedUrl}`;
    }
  } else if (lower === "reorder") {
    intent = "reorder";
    const { data: recentOrder } = await sb
      .from("orders")
      .select("id, order_number, total_amount")
      .eq("phone_number", normalizedPhone)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!recentOrder) {
      reply = "No previous order found for this number yet.";
    } else {
      reply = `Reorder your last ticket ${recentOrder.order_number} (Rs ${Math.round(Number(recentOrder.total_amount || 0))}) here: ${PUBLIC_APP_URL}/checkout?reorder=${recentOrder.id}`;
    }
  } else if (reserveRequest) {
    intent = "reserve";
    await sb.from("whatsapp_bot_events").insert({
      event_type: "reservation_request",
      phone: normalizedPhone,
      payload_json: reserveRequest,
      status: "queued"
    });
    reply = `Reservation request received for table ${reserveRequest.tableNo} at ${reserveRequest.time}. Team will confirm shortly.`;
  } else if (rating) {
    intent = "csat";
    await sb.from("whatsapp_bot_events").insert({
      event_type: "csat_response",
      phone: normalizedPhone,
      payload_json: rating,
      status: "processed",
      processed_at: new Date().toISOString()
    });
    reply = rating.score <= 3
      ? "Thanks for your feedback. We are sorry we missed expectations. Team will reach out to resolve this."
      : "Thank you for the rating. We appreciate your support.";
  } else if (orderRequest) {
    intent = "order";
    const orderNo = `WA-${Math.floor(Math.random() * 100000)}`;
    
    // Check if orderRequest is structured JSON from AI
    let structuredItems: any[] = [];
    let deliveryNotes = `Bot Order: ${orderRequest}`;
    let totalAmount = 0;

    const aiResponse = extractJSON(orderRequest);
    let orderType: "delivery" | "dine_in" | "takeaway" = "delivery";

    if (aiResponse?.intent === "order" && Array.isArray(aiResponse.items)) {
      deliveryNotes = structuredAI?.intent === "order" ? "AI Processed WhatsApp Voice Order" : "AI Processed WhatsApp Text Order";
      if (aiResponse.order_type === "dine_in") orderType = "dine_in";
      if (aiResponse.order_type === "takeaway") orderType = "takeaway";

      // Match items against DB to get real prices and avoid Rs 0 issues
      for (const item of aiResponse.items) {
        const { data: menuItem } = await sb.from("menu_items")
          .select("id, name, price")
          .eq("cafe_id", cafeId)
          .ilike("name", `%${item.name || ""}%`)
          .limit(1).maybeSingle();
        
        const realPrice = menuItem?.price || Number(item.price) || 0;
        structuredItems.push({
          ...item,
          name: menuItem?.name || item.name,
          price: realPrice,
          menu_item_id: menuItem?.id || null
        });
        totalAmount += (realPrice * (Number(item.quantity) || 1));
      }
    }

    // Simplified math for DB insert (only total_amount exists)
    const deliveryCharge = orderType === "delivery" ? Number(cafeSettings?.delivery_charge || 10) : 0;
    const gstRate = Number(cafeSettings?.gst_rate || 5);
    const enableGst = !!cafeSettings?.enable_gst;
    
    // Simple GST: inclusive for matching POS behavior usually, but let's do exclusive for clear receipt if enabled
    const gstAmount = enableGst ? Math.round(totalAmount * (gstRate / 100)) : 0;
    const finalTotal = totalAmount + gstAmount + deliveryCharge;

    const { data: newOrder, error: orderError } = await sb.from("orders").insert({
      order_number: orderNo,
      order_type: "whatsapp_bot",
      user_id: userId,
      phone_number: normalizedPhone,
      customer_name: customerName,
      cafe_id: cafeId,
      delivery_notes: [
        deliveryNotes,
        gstAmount > 0 ? `GST (${gstRate}%): Rs ${gstAmount}` : null,
        deliveryCharge > 0 ? `Delivery: Rs ${deliveryCharge}` : null
      ].filter(Boolean).join(" | "),
      total_amount: finalTotal,
      payment_method: "upi",
      payment_status: "pending",
      status: "received"
    }).select().single();

    if (orderError) {
      console.error("Failed to insert WhatsApp order", orderError);
      reply = "Sorry, I couldn't process your order right now. Please try again later.";
    } else {
      // If structured items exist, insert them
      if (structuredItems.length > 0 && newOrder) {
        for (const item of structuredItems) {
          await sb.from("order_items").insert({
            order_id: newOrder.id,
            menu_item_id: item.menu_item_id,
            item_name: item.name,
            quantity: item.quantity,
            price: item.price,
            total_price: item.price * (Number(item.quantity) || 1)
          });
        }
      }
      
      const checkoutUrl = `${PUBLIC_APP_URL}/checkout?orderId=${newOrder.id}`;
      reply = [
        `*Order Received!* 🚀 Ticket: *${orderNo}*`,
        ``,
        structuredItems.map(i => `• ${i.name} x${i.quantity} (Rs ${i.price * i.quantity})`).join("\n"),
        ``,
        `Items Total: Rs ${totalAmount}`,
        gstAmount > 0 ? `GST (${gstRate}%): Rs ${gstAmount}` : "",
        deliveryCharge > 0 ? `Delivery: Rs ${deliveryCharge}` : "",
        `*Grand Total: Rs ${Math.round(finalTotal)}*`,
        ``,
        `🔗 *Pay here to confirm order:*`,
        checkoutUrl,
        ``,
        `Our team will start preparing once payment is confirmed!`
      ].filter(Boolean).join("\n");
    }
  } else {
    intent = "help";
    try {
      const menuContext = await getCafeMenuContext(sb, cafeId);
      const aiPrompt = `The user said: "${text}". 
      This is a WhatsApp food ordering bot for ${cafeName}.
      Here is our current menu: ${menuContext}.
      Provide a friendly, and helpful response in a professional assistant persona. 
      If they ask for the menu, list the items in a CLEAR BULLETED LIST format using *bold* for item names. 
      Example:
      *Item Name* - Rs Price
      
      Mention they can order by typing "ORDER <items>" or sending a voice note.`;
      reply = await parseWithAI(aiPrompt);
    } catch (e) {
      console.error("AI Help generation failed", e);
      reply = [
        `${cafeName} Assistant commands:`,
        "- ORDER <what you want to eat>",
        "- TRACK <order_no>",
        "- PAY <order_no>",
        "- REORDER",
        "- RESERVE TABLE <table_no> <time>",
        "- RATE <1-5> <optional feedback>",
        "- STOP / START"
      ].join("\n");
    }
  }

  await sb.from("whatsapp_sessions").upsert({
    phone: normalizedPhone,
    current_step: session?.current_step || "CAFE_SELECT",
    selected_cafe_id: cafeId,
    cart_json: [],
    last_intent: intent,
    context_json: { lastMessageAt: new Date().toISOString() },
    last_active_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }, { onConflict: "phone" });

  const outboundId = await sendTextMessage(normalizedPhone, reply);
  await sb.from("whatsapp_messages").insert({
    phone: normalizedPhone,
    direction: "outbound",
    message_text: reply.slice(0, 2000),
    wa_message_id: outboundId || null,
    payload_json: { intent, source: "whatsapp-bot-webhook" }
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  if (req.method === "GET") {
    const mode = new URL(req.url).searchParams.get("hub.mode");
    const token = new URL(req.url).searchParams.get("hub.verify_token");
    const challenge = new URL(req.url).searchParams.get("hub.challenge");
    if (mode === "subscribe" && token && token === WHATSAPP_VERIFY_TOKEN) {
      return new Response(challenge || "", { status: 200, headers: CORS_HEADERS });
    }
    return new Response("Forbidden", { status: 403, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ success: false, error: "Method not allowed" }), { status: 405, headers: CORS_HEADERS });
  }

  const rawBody = await req.text();
  const signatureHeader = req.headers.get("x-hub-signature-256");
  const isValidSig = await verifyMetaSignature(rawBody, signatureHeader);

  if (!isValidSig) {
    return new Response(JSON.stringify({ success: false, error: "Invalid signature" }), { status: 401, headers: CORS_HEADERS });
  }

  const sb = createClient(
    Deno.env.get("SUPABASE_URL") || "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
  );

  try {
    const data = JSON.parse(rawBody);
    const entries = data.entry || [];
    for (const entry of entries) {
      const changes = entry?.changes || [];
      for (const change of changes) {
        const messages = change?.value?.messages || [];
          for (const msg of messages) {
            const from = String(msg?.from || "");
            const waMessageId = msg?.id ? String(msg.id) : undefined;
            if (!from) continue;

            const { data: session } = await sb.from("whatsapp_sessions").select("selected_cafe_id").eq("phone", normalizePhone(from)).maybeSingle();
            const cafeId = session?.selected_cafe_id || null;

            let body = "";
            if (msg?.type === "text") {
              body = String(msg?.text?.body || "").trim();
            } else if (msg?.type === "audio") {
              const audioId = msg?.audio?.id;
              if (audioId) {
                try {
                  const mediaUrl = await getMediaUrl(audioId);
                  const buffer = await downloadMedia(mediaUrl);
                  const menuContext = await getCafeMenuContext(sb, cafeId);
                  const prompt = `Transcribe this WhatsApp voice message. 
                  If it's an order, match items against this menu: ${menuContext}.
                  Return ONLY a JSON object: { "intent": "order", "items": [{ "name": string, "quantity": number, "price": number }] }. 
                  If not an order, return { "intent": "text", "text": "transcription" }.`;
                  body = await parseWithAI(prompt, buffer);
                } catch (e) {
                  console.error("Audio processing failed", e);
                  await sendTextMessage(from, "Sorry, I had trouble listening to that audio order. Could you try typing it?");
                  continue;
                }
              }
            } else {
              continue;
            }

            if (!body) continue;
            await processInboundMessage(sb, from, body, waMessageId);
          }
      }
    }
    return new Response(JSON.stringify({ success: true }), { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    console.error("Webhook processing error:", err);
    return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500, headers: CORS_HEADERS });
  }
});
