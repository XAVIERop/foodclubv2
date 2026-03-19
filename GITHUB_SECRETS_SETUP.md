# 🔐 GitHub Secrets Setup Guide

**How to configure secrets for CI/CD pipeline**

---

## 📍 **Where to Add Secrets**

1. Go to your GitHub repository
2. Click **Settings** (top right)
3. Click **Secrets and variables** → **Actions**
4. Click **New repository secret**

---

## 🔑 **Required Secrets**

### **1. Supabase Secrets (Required for CI)**

**Name:** `VITE_SUPABASE_URL`  
**Value:** Your Supabase project URL  
**Example:** `https://xxxxx.supabase.co`

**Name:** `VITE_SUPABASE_ANON_KEY`  
**Value:** Your Supabase anon/public key  
**Example:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

**Where to find:**
- Go to Supabase Dashboard
- Project Settings → API
- Copy "Project URL" and "anon public" key

---

### **2. Vercel Secrets (Only if using manual deployment)**

**Note:** If Vercel is connected to GitHub automatically, you may not need these.

**Name:** `VERCEL_TOKEN`  
**Value:** Vercel API token  
**How to get:**
1. Go to Vercel Dashboard
2. Settings → Tokens
3. Create new token
4. Copy token

**Name:** `VERCEL_ORG_ID`  
**Value:** Vercel organization ID  
**How to get:**
1. Go to Vercel Dashboard
2. Settings → General
3. Copy "Organization ID"

**Name:** `VERCEL_PROJECT_ID`  
**Value:** Vercel project ID  
**How to get:**
1. Go to Vercel project
2. Settings → General
3. Copy "Project ID"

---

### **3. Optional Secrets**

**Name:** `CODECOV_TOKEN`  
**Value:** Codecov token (for coverage reporting)  
**Note:** Optional - only if you want coverage reporting

---

## ✅ **Quick Setup Checklist**

- [ ] Add `VITE_SUPABASE_URL`
- [ ] Add `VITE_SUPABASE_ANON_KEY`
- [ ] (Optional) Add Vercel secrets if needed
- [ ] Test workflow by pushing a commit

---

## 🧪 **Testing Secrets**

After adding secrets:

1. Make a small change
2. Commit and push:
   ```bash
   git add .
   git commit -m "test: CI pipeline"
   git push
   ```
3. Go to Actions tab
4. Check if workflow runs successfully

---

## 🔒 **Security Notes**

- ✅ Secrets are encrypted
- ✅ Only visible in workflow logs (masked)
- ✅ Never commit secrets to code
- ✅ Rotate secrets regularly

---

**Status:** Ready to configure secrets









