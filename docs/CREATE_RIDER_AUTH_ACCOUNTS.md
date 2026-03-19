# 🔐 Create Delivery Rider Auth Accounts

## ⚠️ **Current Status**

Both riders exist in the database but **don't have auth accounts** yet.

---

## ✅ **Option 1: Automated Script** (Recommended)

### **Step 1: Get Service Role Key**

1. Go to **Supabase Dashboard** → **Settings** → **API**
2. Copy the **"service_role"** key (NOT the anon key)
3. **⚠️ Keep this secret!** Never commit it to git.

### **Step 2: Set Environment Variable**

```bash
export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key-here"
export VITE_SUPABASE_URL="https://your-project.supabase.co"
```

Or create a `.env` file:
```bash
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
VITE_SUPABASE_URL=https://your-project.supabase.co
```

### **Step 3: Run the Script**

```bash
cd /Users/pv/MUJFOODCLUB
node scripts/create_rider_auth_accounts.js
```

### **Step 4: Verify**

The script will:
- ✅ Create auth accounts for both riders
- ✅ Link `user_id` to `delivery_riders` table
- ✅ Show login credentials

---

## ✅ **Option 2: Manual via Supabase Dashboard**

### **Step 1: Create Auth User for Rider 1**

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. Click **"Add User"** → **"Create New User"**
3. Enter:
   - **Email**: `rider1@mujfoodclub.in`
   - **Password**: `Rider1@2024` (or your secure password)
   - **Auto Confirm**: ✅ (check this)
4. Click **"Create User"**
5. **Copy the User ID** (UUID) - you'll need it in Step 3

### **Step 2: Create Auth User for Rider 2**

Repeat Step 1 for:
- **Email**: `rider2@mujfoodclub.in`
- **Password**: `Rider2@2024` (or your secure password)

### **Step 3: Link to Rider Records**

Run this SQL in Supabase SQL Editor:

```sql
-- Link Rider 1 (replace USER_ID_1 with UUID from Step 1)
UPDATE public.delivery_riders
SET user_id = 'USER_ID_1_HERE'
WHERE email = 'rider1@mujfoodclub.in';

-- Link Rider 2 (replace USER_ID_2 with UUID from Step 2)
UPDATE public.delivery_riders
SET user_id = 'USER_ID_2_HERE'
WHERE email = 'rider2@mujfoodclub.in';
```

### **Step 4: Verify**

Run `scripts/check_rider_credentials.sql` - should show ✅ for both riders.

---

## ✅ **Option 3: Link Existing Auth Accounts**

If auth accounts already exist, just link them:

1. **Check existing auth users:**
   ```sql
   SELECT email, id FROM auth.users 
   WHERE email IN ('rider1@mujfoodclub.in', 'rider2@mujfoodclub.in');
   ```

2. **Link them:**
   ```sql
   UPDATE public.delivery_riders
   SET user_id = (SELECT id FROM auth.users WHERE email = 'rider1@mujfoodclub.in')
   WHERE email = 'rider1@mujfoodclub.in';
   
   UPDATE public.delivery_riders
   SET user_id = (SELECT id FROM auth.users WHERE email = 'rider2@mujfoodclub.in')
   WHERE email = 'rider2@mujfoodclub.in';
   ```

3. **Or use the script:**
   ```sql
   -- Run scripts/link_rider_auth_accounts.sql
   ```

---

## 🔑 **Login Credentials** (After Setup)

Once auth accounts are created:

### **Rider 1:**
- **Email**: `rider1@mujfoodclub.in`
- **Password**: `Rider1@2024` (or what you set)
- **Portal**: `/rider-portal`

### **Rider 2:**
- **Email**: `rider2@mujfoodclub.in`
- **Password**: `Rider2@2024` (or what you set)
- **Portal**: `/rider-portal`

---

## ✅ **Verify Setup**

Run this to check if everything is linked:

```sql
SELECT 
  dr.full_name,
  dr.email,
  dr.user_id,
  CASE 
    WHEN dr.user_id IS NOT NULL THEN '✅ Ready'
    ELSE '❌ Needs auth account'
  END as status
FROM public.delivery_riders dr
WHERE dr.is_active = true;
```

Should show ✅ for both riders.

---

## 🚀 **Quick Start**

**Fastest way:**
1. Get service role key from Supabase Dashboard
2. Set environment variable
3. Run: `node scripts/create_rider_auth_accounts.js`
4. Done! ✅

---

**Need help?** Check `scripts/check_rider_credentials.sql` to see current status!

