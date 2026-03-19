# 🔗 Quick Fix: Link Existing Rider Auth Accounts

## ✅ **Good News!**

Auth accounts **already exist** for both riders:
- ✅ `rider1@mujfoodclub.in` (UID: `5b51b773-15d1-4420-b4c7-ca48f592324d`)
- ✅ `rider2@mujfoodclub.in` (UID: `7257cff9-5d8d-4d2c-ac5a-fe7cc611bd54`)

## ⚠️ **The Problem**

The riders in the database still have `.com` emails, so they're not linked.

## ✅ **The Solution**

Run this SQL script to fix everything:

```sql
-- Run: scripts/link_existing_rider_auth_accounts.sql
```

This will:
1. ✅ Update rider emails from `.com` to `.in`
2. ✅ Link the existing auth accounts using the UIDs
3. ✅ Verify everything is linked correctly

---

## 🚀 **Quick Steps**

1. **Open Supabase SQL Editor**
2. **Run the script:**
   ```sql
   -- Copy and paste from: scripts/link_existing_rider_auth_accounts.sql
   ```
3. **Verify:**
   ```sql
   -- Run: scripts/check_rider_credentials.sql
   ```
   Should show ✅ for both riders!

---

## 🔑 **Login Credentials** (After Linking)

Once linked, riders can log in with:

**Rider 1:**
- Email: `rider1@mujfoodclub.in`
- Password: (whatever was set when creating the auth account)
- Portal: `/rider-portal`

**Rider 2:**
- Email: `rider2@mujfoodclub.in`
- Password: (whatever was set when creating the auth account)
- Portal: `/rider-portal`

---

**That's it!** Just run the script and you're done! ✅


