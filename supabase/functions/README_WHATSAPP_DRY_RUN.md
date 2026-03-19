# WhatsApp Dry Run Mode

Build and test the full CRM + WhatsApp stack **without a live WhatsApp number**.

## Enable Dry Run

Set this secret in Supabase Dashboard → Project Settings → Edge Functions → Secrets:

```
WHATSAPP_DRY_RUN=true
```

When enabled:
- **loyalty-whatsapp-send** – Logs instead of sending
- **whatsapp-automation-runner** – Logs instead of sending (order updates, receipts, win-back)
- **whatsapp-bot-webhook** – Logs instead of sending replies
- **send-whatsapp** (Aisensy) – Returns success without calling Aisensy
- **whatsapp-outbox-processor** – Logs instead of sending queued messages

## When You Get a New Number

1. Add the number in WhatsApp Manager and complete registration
2. Update `WHATSAPP_PHONE_NUMBER_ID` in Supabase secrets
3. Set `WHATSAPP_DRY_RUN=false` (or remove it)
4. Redeploy edge functions

No code changes needed.

## CRM & Outbox

- **crm_customers** – View: unified customer per cafe (orders + loyalty), with segment (VIP, Regular, New, At Risk)
- **whatsapp_outbox** – Table: queue for pending messages. Process via `whatsapp-outbox-processor` (manual or cron)

## Process Outbox (Cron)

Call the processor periodically:

```bash
curl -X POST "https://<project>.supabase.co/functions/v1/whatsapp-outbox-processor" \
  -H "Authorization: Bearer <anon_key>"
```

Or use Supabase pg_cron / external cron (e.g. every 5 min).
