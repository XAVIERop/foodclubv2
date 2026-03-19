# Chatkara New PrintNode Account Setup

## ✅ Changes Completed

### 1. Code Updates (Done)
- Updated all hardcoded Chatkara printer IDs from `74698272` → `75071830`
- Files updated:
  - `src/services/unifiedPrintService.ts` (KOT and Receipt fallback)
  - `src/services/cafeSpecificPrintService.ts` (Direct PrintNode)
  - `src/hooks/usePrintNode.tsx` (KOT and Receipt printing)
- **Formatting remains unchanged** - only printer ID and API key changed

### 2. New PrintNode Account Details
- **Email**: `chatkara.foodclub@gmail.com`
- **API Key**: `[ROTATED_SECRET_FROM_VAULT]`
- **Printer ID**: `75071830` (POS-80-Series)
- **Printer Name**: POS-80-Series – 75071830

---

## 📋 Steps to Complete Setup

### Step 1: Update Database (SQL Script)
**File**: `scripts/update_chatkara_new_printnode_account_final.sql`

1. Open Supabase Dashboard → SQL Editor
2. Copy and paste the entire SQL script
3. Click "Run"
4. Verify output shows:
   - Printer ID updated to `75071830`
   - Config is active and default

### Step 2: Update Vercel Environment Variable
1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Find `VITE_CHATKARA_PRINTNODE_API_KEY`
3. Update it with your rotated Chatkara key from secure secret storage
4. Make sure it's set for:
   - ✅ Production
   - ✅ Preview
   - ✅ Development
5. Click "Save"

### Step 3: Redeploy Vercel
After updating the environment variable:
1. Go to "Deployments" tab
2. Click "Redeploy" on the latest deployment
   - OR push a new commit to trigger auto-deploy

---

## ✅ What's Changed

### Code Changes (Already Deployed)
- ✅ KOT printing fallback: Uses new printer ID `75071830`
- ✅ Receipt printing fallback: Uses new printer ID `75071830`
- ✅ Direct PrintNode service: Uses new printer ID `75071830`
- ✅ PrintNode hook: Uses new printer ID `75071830`

### Database Changes (You Need to Run)
- ⏳ Update `cafe_printer_configs` table with printer ID `75071830`
- ⏳ Set as active and default config

### Environment Variable (You Need to Update)
- ⏳ Update `VITE_CHATKARA_PRINTNODE_API_KEY` in Vercel

---

## 🧪 Testing After Setup

1. **Test KOT Printing**:
   - Place a test order in Chatkara
   - Verify KOT prints to printer ID `75071830`

2. **Test Receipt Printing**:
   - Complete a test order in Chatkara
   - Verify receipt prints to printer ID `75071830`

3. **Verify PrintNode Account**:
   - Check PrintNode dashboard for `chatkara.foodclub@gmail.com`
   - Verify printer `75071830` is online and shows print jobs

---

## 📝 Important Notes

- ✅ **No formatting changes** - KOT and Receipt formats remain exactly the same
- ✅ **Only credentials changed** - New API key and printer ID
- ✅ **Fallback still works** - If database config not found, code will use hardcoded `75071830`
- ✅ **Database update recommended** - For consistency and to avoid relying on fallbacks

---

## 🔍 Verification Queries

After running the SQL script, verify with:

```sql
-- Check Chatkara printer config
SELECT 
  c.name as cafe_name,
  cpc.printer_name,
  cpc.printnode_printer_id,
  cpc.is_active,
  cpc.is_default
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.name ILIKE '%chatkara%'
  AND cpc.is_active = true
  AND cpc.is_default = true;
```

Should return:
- Printer ID: `75071830`
- Printer Name: `POS-80-Series – 75071830`
- Is Active: `true`
- Is Default: `true`





