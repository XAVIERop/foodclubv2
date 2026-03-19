import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const WHATSAPP_APP_SECRET = process.env.WHATSAPP_APP_SECRET;

type SessionStep = "CAFE_SELECT" | "CART_EDIT" | "ADDRESS_CAPTURE" | "CONFIRM_ORDER";

type CartItem = {
  menu_item_id: string;
  name: string;
  unit_price: number;
  quantity: number;
};

type BotSession = {
  phone: string;
  current_step: SessionStep;
  selected_cafe_id: string | null;
  cart_json: CartItem[];
  customer_name: string | null;
  delivery_address: string | null;
  last_active_at: string;
};

const SESSION_TIMEOUT_MS = 20 * 60 * 1000;

const systemErrorText =
  "FoodClub bot is temporarily unavailable. Please try again in a minute.";

const helpText =
  "Commands:\n" +
  "- menu\n" +
  "- add <item_no> x<qty>\n" +
  "- remove <item_no>\n" +
  "- cart\n" +
  "- clear\n" +
  "- confirm\n" +
  "- cancel";

function createServiceClient() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Missing Supabase server env variables");
  }

  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function normalizePhone(raw: string) {
  const onlyDigits = raw.replace(/\D/g, "");
  if (onlyDigits.length === 10) return `91${onlyDigits}`;
  return onlyDigits;
}

function formatINR(amount: number) {
  return `Rs ${Math.round(amount)}`;
}

function safeJson(value: unknown) {
  try {
    return JSON.stringify(value);
  } catch {
    return "{}";
  }
}

function parseAddCommand(text: string) {
  const match = text.trim().match(/^add\s+(\d+)(?:\s*x?\s*(\d+))?$/i);
  if (!match) return null;
  return {
    index: Number(match[1]),
    qty: Number(match[2] || "1"),
  };
}

function parseRemoveCommand(text: string) {
  const match = text.trim().match(/^remove\s+(\d+)$/i);
  if (!match) return null;
  return {
    index: Number(match[1]),
  };
}

function buildCartText(cart: CartItem[], deliveryCharge: number) {
  if (!cart.length) return "Your cart is empty.";

  const lines: string[] = ["Your cart:"];
  let subtotal = 0;

  cart.forEach((item, idx) => {
    const lineTotal = item.unit_price * item.quantity;
    subtotal += lineTotal;
    lines.push(`${idx + 1}) ${item.name} x${item.quantity} = ${formatINR(lineTotal)}`);
  });

  lines.push(`Subtotal: ${formatINR(subtotal)}`);
  if (deliveryCharge > 0) {
    lines.push(`Delivery: ${formatINR(deliveryCharge)}`);
  }
  lines.push(`Total: ${formatINR(subtotal + deliveryCharge)}`);
  return lines.join("\n");
}

async function logMessage(
  supabase: any,
  phone: string,
  direction: "inbound" | "outbound",
  messageText: string,
  payloadJson?: unknown,
  waMessageId?: string,
) {
  await supabase.from("whatsapp_messages").insert({
    phone,
    direction,
    message_text: messageText,
    payload_json: payloadJson ?? null,
    wa_message_id: waMessageId ?? null,
  });
}

async function getSession(supabase: any, phone: string): Promise<BotSession | null> {
  const { data } = await supabase
    .from("whatsapp_sessions")
    .select("*")
    .eq("phone", phone)
    .maybeSingle();

  if (!data) return null;
  return data as BotSession;
}

async function saveSession(supabase: any, session: Partial<BotSession> & { phone: string }) {
  const payload = {
    phone: session.phone,
    current_step: session.current_step ?? "CAFE_SELECT",
    selected_cafe_id: session.selected_cafe_id ?? null,
    cart_json: session.cart_json ?? [],
    customer_name: session.customer_name ?? null,
    delivery_address: session.delivery_address ?? null,
    last_active_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await supabase.from("whatsapp_sessions").upsert(payload, { onConflict: "phone" });
}

async function fetchCafes(supabase: any) {
  const { data } = await supabase
    .from("cafes")
    .select("id, name, slug, location_scope, delivery_charge")
    .eq("is_active", true)
    .eq("accepting_orders", true)
    .eq("location_scope", "off_campus")
    .order("name", { ascending: true })
    .limit(25);
  return data || [];
}

async function fetchCafeById(supabase: any, cafeId: string) {
  const { data } = await supabase
    .from("cafes")
    .select("id, name, slug, delivery_charge")
    .eq("id", cafeId)
    .maybeSingle();
  return data;
}

async function fetchMenuForCafe(supabase: any, cafeId: string) {
  const { data } = await supabase
    .from("menu_items")
    .select("id, name, price, category")
    .eq("cafe_id", cafeId)
    .eq("is_available", true)
    .order("category", { ascending: true })
    .order("name", { ascending: true })
    .limit(40);
  return data || [];
}

async function sendWhatsAppText(toPhone: string, text: string) {
  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    throw new Error("Missing WhatsApp API env variables");
  }

  const response = await fetch(
    `https://graph.facebook.com/v17.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: toPhone,
        type: "text",
        text: { body: text.slice(0, 4096) },
      }),
    },
  );

  const bodyText = await response.text();
  if (!response.ok) {
    throw new Error(`WhatsApp send failed (${response.status}): ${bodyText}`);
  }
}

function shouldResetSession(session: BotSession | null) {
  if (!session) return true;
  const age = Date.now() - new Date(session.last_active_at).getTime();
  return age > SESSION_TIMEOUT_MS;
}

async function placeWhatsAppOrder(
  supabase: any,
  session: BotSession,
  phone: string,
) {
  if (!session.selected_cafe_id || !session.cart_json.length || !session.delivery_address) {
    throw new Error("Missing order details");
  }

  const cafe = await fetchCafeById(supabase, session.selected_cafe_id);
  if (!cafe) {
    throw new Error("Selected cafe is unavailable");
  }

  const deliveryCharge = Number(cafe.delivery_charge || 0);
  const subtotal = session.cart_json.reduce(
    (acc, item) => acc + Number(item.unit_price || 0) * Number(item.quantity || 0),
    0,
  );
  const total = subtotal + deliveryCharge;

  const orderItems = session.cart_json.map((item) => ({
    menu_item_id: item.menu_item_id,
    quantity: item.quantity,
    unit_price: item.unit_price,
    total_price: item.unit_price * item.quantity,
    special_instructions: null,
  }));

  const { data, error } = await supabase.rpc("create_order_with_items", {
    p_user_id: null,
    p_cafe_id: session.selected_cafe_id,
    p_total_amount: total,
    p_delivery_block: "OFF_CAMPUS",
    p_order_items: orderItems,
    p_order_type: "delivery",
    p_delivery_address: session.delivery_address,
    p_delivery_notes: "Placed via WhatsApp bot",
    p_customer_name: session.customer_name || "WhatsApp Customer",
    p_phone_number: phone,
    p_payment_method: "cod",
    p_points_earned: 0,
    p_points_redeemed: 0,
    p_original_total_amount: total,
    p_discount_amount: 0,
    p_team_member_credit: 0,
    p_estimated_delivery: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    p_delivery_charge: deliveryCharge,
  });

  if (error) {
    throw new Error(error.message || "Failed to place order");
  }

  const orderResult = Array.isArray(data) ? data[0] : data;
  if (!orderResult?.id) {
    throw new Error("Order was created but no order id returned");
  }

  await supabase
    .from("orders")
    .update({ order_source: "whatsapp_bot" })
    .eq("id", orderResult.id);

  return {
    id: orderResult.id as string,
    orderNumber: (orderResult.order_number as string) || "Pending",
    cafeName: (cafe.name as string) || "Cafe",
    deliveryCharge,
    total,
  };
}

async function processUserMessage(
  supabase: any,
  phone: string,
  text: string,
  profileName?: string,
) {
  const incoming = text.trim();
  let session = await getSession(supabase, phone);

  if (shouldResetSession(session)) {
    session = {
      phone,
      current_step: "CAFE_SELECT",
      selected_cafe_id: null,
      cart_json: [],
      customer_name: profileName || null,
      delivery_address: null,
      last_active_at: new Date().toISOString(),
    };
    await saveSession(supabase, session);
  }

  const lower = incoming.toLowerCase();
  if (["hi", "hello", "start", "menu", "restart", "reset"].includes(lower)) {
    session.current_step = "CAFE_SELECT";
    session.selected_cafe_id = null;
    session.cart_json = [];
    session.delivery_address = null;
    if (profileName && !session.customer_name) {
      session.customer_name = profileName;
    }
    await saveSession(supabase, session);
  }

  if (lower === "help") {
    return `FoodClub WhatsApp Ordering\n\n${helpText}`;
  }

  if (lower === "cancel") {
    session.current_step = "CAFE_SELECT";
    session.selected_cafe_id = null;
    session.cart_json = [];
    session.delivery_address = null;
    await saveSession(supabase, session);
    return "Order flow cancelled.\n\nSend 'menu' to start again.";
  }

  const cafes = await fetchCafes(supabase);
  if (!cafes.length) {
    return "No off-campus cafes are accepting delivery orders right now.";
  }

  if (session.current_step === "CAFE_SELECT") {
    const selectedIndex = Number(incoming);
    if (!Number.isInteger(selectedIndex) || selectedIndex < 1 || selectedIndex > cafes.length) {
      const lines = ["Choose a cafe by number:"];
      cafes.forEach((cafe: any, idx: number) => {
        lines.push(`${idx + 1}) ${cafe.name}`);
      });
      lines.push("\nReply with a number (e.g. 2).");
      return lines.join("\n");
    }

    const cafe = cafes[selectedIndex - 1];
    const menu = await fetchMenuForCafe(supabase, cafe.id);
    if (!menu.length) {
      return `${cafe.name} is currently unavailable. Choose another cafe number.`;
    }

    session.selected_cafe_id = cafe.id;
    session.current_step = "CART_EDIT";
    session.cart_json = [];
    await saveSession(supabase, session);

    const lines = [`${cafe.name} menu:`];
    menu.slice(0, 20).forEach((item: any, idx: number) => {
      lines.push(`${idx + 1}) ${item.name} - ${formatINR(Number(item.price || 0))}`);
    });
    lines.push("\nAdd item: add <item_no> x<qty>  (example: add 3 x2)");
    lines.push("Use 'cart' to view cart, 'confirm' to proceed.");
    return lines.join("\n");
  }

  if (!session.selected_cafe_id) {
    session.current_step = "CAFE_SELECT";
    await saveSession(supabase, session);
    return "Please choose a cafe first. Send 'menu' to start.";
  }

  const selectedCafe = cafes.find((c: any) => c.id === session.selected_cafe_id) || null;
  const deliveryCharge = Number(selectedCafe?.delivery_charge || 0);
  const menu = await fetchMenuForCafe(supabase, session.selected_cafe_id);

  if (lower === "menu") {
    const lines = [`${selectedCafe?.name || "Cafe"} menu:`];
    menu.slice(0, 20).forEach((item: any, idx: number) => {
      lines.push(`${idx + 1}) ${item.name} - ${formatINR(Number(item.price || 0))}`);
    });
    lines.push("\nUse: add <item_no> x<qty>");
    return lines.join("\n");
  }

  if (lower === "cart") {
    return buildCartText(session.cart_json, deliveryCharge);
  }

  if (lower === "clear") {
    session.cart_json = [];
    session.current_step = "CART_EDIT";
    await saveSession(supabase, session);
    return "Cart cleared. Add items using: add <item_no> x<qty>";
  }

  if (session.current_step === "CART_EDIT") {
    const add = parseAddCommand(incoming);
    if (add) {
      if (!Number.isInteger(add.index) || add.index < 1 || add.index > menu.length) {
        return `Invalid item number. Choose between 1 and ${menu.length}.`;
      }
      if (!Number.isInteger(add.qty) || add.qty < 1 || add.qty > 20) {
        return "Quantity must be between 1 and 20.";
      }

      const menuItem = menu[add.index - 1];
      const existing = session.cart_json.find((item) => item.menu_item_id === menuItem.id);
      if (existing) {
        existing.quantity += add.qty;
      } else {
        session.cart_json.push({
          menu_item_id: menuItem.id,
          name: menuItem.name,
          unit_price: Number(menuItem.price || 0),
          quantity: add.qty,
        });
      }

      await saveSession(supabase, session);
      return `${menuItem.name} added.\n\n${buildCartText(session.cart_json, deliveryCharge)}\n\nSend 'confirm' when ready.`;
    }

    const remove = parseRemoveCommand(incoming);
    if (remove) {
      const idx = remove.index - 1;
      if (idx < 0 || idx >= session.cart_json.length) {
        return `Invalid cart item number. Choose between 1 and ${session.cart_json.length}.`;
      }
      const removed = session.cart_json[idx];
      session.cart_json.splice(idx, 1);
      await saveSession(supabase, session);
      return `${removed.name} removed.\n\n${buildCartText(session.cart_json, deliveryCharge)}`;
    }

    if (lower === "confirm") {
      if (!session.cart_json.length) {
        return "Your cart is empty. Add items first.";
      }
      session.current_step = "ADDRESS_CAPTURE";
      await saveSession(supabase, session);
      return `${buildCartText(session.cart_json, deliveryCharge)}\n\nPlease share delivery address in one message.`;
    }
  }

  if (session.current_step === "ADDRESS_CAPTURE") {
    if (incoming.length < 8) {
      return "Please enter a full delivery address.";
    }

    session.delivery_address = incoming.slice(0, 500);
    session.current_step = "CONFIRM_ORDER";
    await saveSession(supabase, session);

    return (
      `${buildCartText(session.cart_json, deliveryCharge)}\n` +
      `Address: ${session.delivery_address}\n\n` +
      "Reply YES to place COD order, or NO to go back."
    );
  }

  if (session.current_step === "CONFIRM_ORDER") {
    if (lower === "no") {
      session.current_step = "CART_EDIT";
      await saveSession(supabase, session);
      return "Okay, back to cart editing.\nUse 'menu', 'add', 'remove', or 'confirm'.";
    }

    if (lower === "yes") {
      const order = await placeWhatsAppOrder(supabase, session, phone);
      session.current_step = "CAFE_SELECT";
      session.selected_cafe_id = null;
      session.cart_json = [];
      session.delivery_address = null;
      await saveSession(supabase, session);

      return (
        `Order placed successfully!\n` +
        `Order: #${order.orderNumber}\n` +
        `Cafe: ${order.cafeName}\n` +
        `Total: ${formatINR(order.total)}\n\n` +
        "Payment: Cash on Delivery\n" +
        "Send 'menu' to place another order."
      );
    }

    return "Reply YES to place order, or NO to modify cart.";
  }

  return `I did not understand that.\n\n${helpText}`;
}

function verifyMetaSignature(req: any) {
  if (!WHATSAPP_APP_SECRET) return true;

  const signature = req.headers?.["x-hub-signature-256"];
  if (!signature || typeof signature !== "string") return false;

  const payload =
    typeof req.body === "string" ? req.body : safeJson(req.body ?? {});
  const expected =
    "sha256=" +
    crypto
      .createHmac("sha256", WHATSAPP_APP_SECRET)
      .update(payload)
      .digest("hex");

  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (sigBuffer.length !== expectedBuffer.length) return false;

  return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
}

export default async function handler(req: any, res: any) {
  if (req.method === "GET") {
    const mode = req.query?.["hub.mode"];
    const token = req.query?.["hub.verify_token"];
    const challenge = req.query?.["hub.challenge"];

    if (mode === "subscribe" && token && token === WHATSAPP_VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!verifyMetaSignature(req)) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  let supabase: any;
  try {
    supabase = createServiceClient();
  } catch (error) {
    return res.status(500).json({
      error: "Server misconfigured",
      details: error instanceof Error ? error.message : "unknown",
    });
  }

  try {
    const entries = req.body?.entry || [];

    for (const entry of entries) {
      const changes = entry?.changes || [];
      for (const change of changes) {
        const value = change?.value;
        const messages = value?.messages || [];
        const contacts = value?.contacts || [];
        const profileName = contacts?.[0]?.profile?.name as string | undefined;

        for (const message of messages) {
          if (message?.type !== "text") continue;

          const from = normalizePhone(String(message.from || ""));
          const text = String(message?.text?.body || "").trim();
          const waMessageId = message?.id ? String(message.id) : undefined;
          if (!from || !text) continue;

          await logMessage(supabase, from, "inbound", text, message, waMessageId);

          let reply = "";
          try {
            reply = await processUserMessage(supabase, from, text, profileName);
          } catch (flowError) {
            console.error("WhatsApp bot flow error:", flowError);
            reply = systemErrorText;
          }

          try {
            await sendWhatsAppText(from, reply);
            await logMessage(supabase, from, "outbound", reply, { sent: true });
          } catch (sendError) {
            console.error("WhatsApp send error:", sendError);
            await logMessage(supabase, from, "outbound", reply, {
              sent: false,
              error: sendError instanceof Error ? sendError.message : "unknown",
            });
          }
        }
      }
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return res.status(500).json({
      error: "Webhook processing failed",
      details: error instanceof Error ? error.message : "unknown",
    });
  }
}
