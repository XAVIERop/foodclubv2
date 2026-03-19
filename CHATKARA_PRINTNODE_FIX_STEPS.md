# Chatkara PrintNode Setup - Step by Step Fix

## 🔴 Current Issue
- PrintNode credentials show correctly in UI (✅ Connected)
- But KOT/Receipt printing fails with error: "No printer configuration found for this cafe"
- Console shows: 400 Bad Request from PrintNode API

## ✅ Root Cause
The `VITE_CHATKARA_PRINTNODE_API_KEY` environment variable is **NOT set in Vercel**, so the code can't initialize PrintNode service.

---

## 📋 Step-by-Step Fix

### Step 1: Update Database (Run SQL Script)
**File**: `scripts/check_and_fix_chatkara_printer_complete.sql`

1. Open Supabase Dashboard → SQL Editor
2. Copy entire SQL script from `scripts/check_and_fix_chatkara_printer_complete.sql`
3. Click "Run"
4. Verify output shows:
   - Printer ID: `75071830`
   - Is Active: `true`
   - Is Default: `true`

### Step 2: Update Vercel Environment Variable (CRITICAL)
1. Go to **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**
2. Find or create: `VITE_CHATKARA_PRINTNODE_API_KEY`
3. Set the value to your rotated Chatkara key from secure secret storage
4. **IMPORTANT**: Make sure it's set for:
   - ✅ **Production**
   - ✅ **Preview**
   - ✅ **Development**
5. Click **"Save"**

### Step 3: Redeploy Vercel
After saving the environment variable:
1. Go to **"Deployments"** tab
2. Click **"Redeploy"** on the latest deployment
   - OR push a new commit to trigger auto-deploy

### Step 4: Verify
After redeployment:
1. Go to Chatkara POS Dashboard
2. Click "Refresh" button (top right)
3. Try printing KOT - should work ✅
4. Try printing Receipt - should work ✅

---

## 🎯 What Each Step Does

### Database Config (Step 1)
- Creates printer config in `cafe_printer_configs` table
- Sets printer ID: `75071830`
- Makes it active and default for Chatkara
- Allows code to find config via database query

### Environment Variable (Step 2)
- Provides API key for PrintNode authentication
- Without this, `initializePrintNode` fails and `printNodeService` is null
- Even if database config exists, code can't authenticate to PrintNode

### Redeploy (Step 3)
- Applies the new environment variable to the deployed app
- Environment variables only take effect after redeployment

---

## 🔍 Verification Checklist

After completing all steps:

- [ ] Database query returns config with printer ID `75071830`
- [ ] Vercel environment variable `VITE_CHATKARA_PRINTNODE_API_KEY` is set
- [ ] Vercel deployment is redeployed
- [ ] KOT printing works
- [ ] Receipt printing works
- [ ] PrintNode dashboard shows print jobs for printer `75071830`

---

## 📝 New PrintNode Account Details

- **Email**: `chatkara.foodclub@gmail.com`
- **API Key**: `[ROTATED_SECRET_FROM_VAULT]`
- **Printer ID**: `75071830` (POS-80-Series)
- **Printer Name**: POS-80-Series – 75071830

---

## ⚠️ Important Notes

- **Formatting unchanged** - KOT and Receipt formats remain exactly the same
- **Only credentials changed** - New API key and printer ID
- **Database config is required** - Even though fallback exists, database config is preferred
- **Vercel env variable is critical** - Without it, PrintNode service won't initialize





