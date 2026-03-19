# Architecture: Foodclub vs Plattr POS

Two independent products in one monorepo. Both use **different Supabase projects**.

---

## 1. Project Overview

| | **Foodclub** | **Plattr POS** |
|---|---|---|
| **Product** | MUJ campus food ordering | POS SaaS + plattros.in landing |
| **Supabase** | `kblazvxfducwviyyiwde` | `yamjjiwifuiuhxzlnqzx` |
| **Vercel** | mujfoodclub | plattros |
| **Domain** | mujfoodclub.in | plattros.in, pos.mujfoodclub.in |
| **Root in repo** | `/` (root) | `apps/bhursas-pos/` |

---

## 2. Supabase Projects

### Foodclub Supabase (`kblazvxfducwviyyiwde`)

- **Used by:** Root app, Foodclub scripts, Razorpay, riders
- **Linked via:** `supabase link --project-ref kblazvxfducwviyyiwde` (when working on Foodclub)
- **Dashboard:** https://supabase.com/dashboard/project/kblazvxfducwviyyiwde

### Plattr Supabase (`yamjjiwifuiuhxzlnqzx`)

- **Used by:** apps/bhursas-pos, Plattr scripts
- **Current repo link:** `supabase/config.toml` → `project_id = "yamjjiwifuiuhxzlnqzx"`
- **Dashboard:** https://supabase.com/dashboard/project/yamjjiwifuiuhxzlnqzx

---

## 3. Code Ownership

### Foodclub (root app)

| Path | Purpose |
|------|---------|
| `index.html` | Entry HTML |
| `src/` | App code (ordering, POS dashboard, admin, rider portal) |
| `package.json` | Dependencies (Capacitor, Radix, Razorpay, etc.) |
| `vite.config.ts` | Build config |
| `public/` | Assets |
| `vercel.json` | Deploy config (with `ignoreCommand` for plattros) |
| `android/`, `ios/` | Capacitor native |
| `server/` | API routes (if any) |

### Plattr POS (`apps/bhursas-pos/`)

| Path | Purpose |
|------|---------|
| `index.html` | Entry HTML |
| `src/` | POS app, landing, check-in, reviews |
| `package.json` | Dependencies |
| `vite.config.ts` | Build config, `@pos-core` alias |
| `public/` | Assets |
| `vercel.json` | Deploy config |
| `scripts/deploy-plattr-functions.sh` | Deploy edge functions |

### Shared package

| Path | Owner | Purpose |
|------|-------|---------|
| `packages/pos-core/` | **Plattr only** | Billing, KOT, status, ticket logic |

---

## 4. Supabase Edge Functions

**Current state:** All functions live in `supabase/functions/`. Repo `config.toml` points to Plattr. Foodclub functions are deployed with `--project-ref kblazvxfducwviyyiwde` when needed.

### Plattr functions → `yamjjiwifuiuhxzlnqzx`

| Function | Purpose |
|----------|---------|
| `pos-offline-sync` | Offline order sync |
| `pos-login-bootstrap` | Login bootstrap |
| `printnode-secure` | Receipt printing |
| `update-order-status-secure` | Order status updates |
| `mark-order-payment-received` | Payment received |
| `loyalty-whatsapp-send` | Loyalty campaigns |
| `whatsapp-automation-runner` | Order updates, receipts |
| `ai-upsell-suggest` | AI upsell |

### Foodclub functions → `kblazvxfducwviyyiwde`

| Function | Purpose |
|----------|---------|
| `razorpay-*` | Razorpay payments |
| `phonepe-*` | PhonePe payments |
| `send-whatsapp` | WhatsApp |
| `whatsapp-bot-webhook` | WhatsApp bot |
| `whatsapp-outbox-processor` | Outbox processing |
| `send-scheduled-notifications` | Scheduled notifications |
| `send-broadcast-notification` | Broadcast |
| `send-push-notification` | Push |
| `auto-reopen-cafes` | Cafe automation |
| `provision-platform-tenant` | Tenant provisioning |

---

## 5. Migrations

`supabase/migrations/` currently targets **Plattr** (via `config.toml`).

- **Plattr-specific:** `landing_newsletter`, `customer_notes`, `pos_terminal_id`, `pos_shift_session`, `pos_audit_log`, `modifier_groups`, `loyalty_*`, etc.
- **Foodclub-specific:** Most base schema (cafes, riders, Razorpay, etc.) lives in Foodclub’s Supabase and is managed separately.

**Note:** Foodclub’s schema was likely set up outside this repo or via manual migrations. The repo’s `supabase/` is wired to Plattr.

---

## 6. Scripts

### Plattr scripts

- `apps/bhursas-pos/scripts/deploy-plattr-functions.sh`
- `scripts/test-whatsapp-automation.js` (uses Plattr env)

### Foodclub scripts

- Most files in `scripts/` (cafe setup, riders, auth, Razorpay, etc.)
- Use `VITE_SUPABASE_URL` or default to `kblazvxfducwviyyiwde`

---

## 7. Recommended Repo Split

### Option A: Two separate repos (recommended)

#### Foodclub repo (`mujfoodclub` or `foodclub`)

```
foodclub/
├── index.html
├── package.json
├── vite.config.ts
├── vercel.json
├── public/
├── src/
├── android/
├── ios/
├── server/
├── scripts/          # Foodclub scripts only
├── docs/             # Foodclub docs
└── supabase/
    ├── config.toml   # project_id = "kblazvxfducwviyyiwde"
    ├── migrations/   # Foodclub migrations
    └── functions/    # Foodclub functions only
```

#### Plattr repo (`plattr-pos` or `plattros`)

```
plattr-pos/
├── index.html
├── package.json
├── vite.config.ts
├── vercel.json
├── public/
├── src/
├── packages/
│   └── pos-core/     # Inlined or as local package
├── scripts/
├── docs/
└── supabase/
    ├── config.toml   # project_id = "yamjjiwifuiuhxzlnqzx"
    ├── migrations/   # Plattr migrations
    └── functions/    # Plattr functions only
```

### Option B: Keep monorepo

- Keep current layout
- Use Vercel Root Directory + `ignoreCommand` (already in place)
- Split `supabase/` into `supabase-foodclub/` and `supabase-plattr/`, or use `supabase link` per project when working

---

## 8. Migration Checklist

### Before split

- [x] Backup created (`backup/full-backup-20260319`)
- [ ] Decide: Option A (two repos) or Option B (monorepo)

### If splitting (Option A)

**Foodclub repo**

1. Copy root app files (index.html, src/, public/, package.json, vite.config.ts, etc.)
2. Copy Foodclub scripts from `scripts/`
3. Create `supabase/` with Foodclub config and functions only
4. Remove `ignoreCommand` from `vercel.json` (no longer needed)
5. Remove `apps/`, `packages/pos-core`

**Plattr repo**

1. Move `apps/bhursas-pos/*` to repo root
2. Move `packages/pos-core/` into Plattr repo
3. Update `@pos-core` path in vite.config.ts
4. Copy Plattr scripts
5. Keep `supabase/` as-is (already Plattr)
6. Remove Foodclub functions from `supabase/functions/`

### Shared migrations

- Base schema (cafes, orders, menu_items, etc.) may exist in both projects
- Options: duplicate migrations, or maintain a shared migrations repo and apply to both Supabase projects

---

## 9. Env vars per project

### Foodclub

```
VITE_SUPABASE_URL=https://kblazvxfducwviyyiwde.supabase.co
VITE_SUPABASE_ANON_KEY=<foodclub-anon-key>
```

### Plattr

```
VITE_SUPABASE_URL=https://yamjjiwifuiuhxzlnqzx.supabase.co
VITE_SUPABASE_ANON_KEY=<plattr-anon-key>
```

---

## 10. Quick reference

| Question | Answer |
|----------|--------|
| Which Supabase for Foodclub? | `kblazvxfducwviyyiwde` |
| Which Supabase for Plattr? | `yamjjiwifuiuhxzlnqzx` |
| Where is pos-core? | Plattr only (`packages/pos-core`) |
| Does root app use pos-core? | No (one parity test only) |
| Current supabase/config.toml? | Plattr (`yamjjiwifuiuhxzlnqzx`) |
