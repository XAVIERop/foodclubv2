# 🔐 Delivery Rider Credentials Guide

## ⚠️ **Current Status**

The test riders were created in the `delivery_riders` table, but they **don't have auth accounts yet**.

To access the portal at `/rider-portal`, riders need:
1. ✅ Record in `delivery_riders` table
2. ❌ **Auth account** (in `auth.users`)
3. ❌ **Link** between them (`user_id` in `delivery_riders`)

---

## 🔍 **Check Current Riders**

Run this to see which riders exist:

```sql
SELECT 
  id,
  full_name,
  phone,
  email,
  user_id,  -- Should be NULL if no auth account
  status,
  is_active
FROM public.delivery_riders
WHERE is_active = true;
```

---

## ✅ **Option 1: Create Auth Accounts via Supabase Dashboard** (Recommended)

### **Step 1: Create Auth User**

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. Click **"Add User"** → **"Create New User"**
3. Enter:
   - **Email**: `rider1@mujfoodclub.in`
   - **Password**: (set a secure password)
   - **Auto Confirm**: ✅ (check this)
4. Click **"Create User"**
5. **Copy the User ID** (UUID)

### **Step 2: Link to Rider Record**

```sql
-- Replace USER_ID_HERE with the UUID from Step 1
UPDATE public.delivery_riders
SET user_id = 'USER_ID_HERE'
WHERE email = 'rider1@mujfoodclub.in';
```

### **Step 3: Repeat for Rider 2**

Same process for `rider2@mujfoodclub.in`

---

## ✅ **Option 2: Create Auth Accounts via SQL** (Advanced)

**⚠️ Warning**: This requires direct database access and is more complex.

You'll need to:
1. Create user in `auth.users` table
2. Create profile in `public.profiles` table
3. Link to `delivery_riders` table

**Better to use Option 1 (Dashboard) or Option 3 (API).**

---

## ✅ **Option 3: Create via Supabase Admin API** (Programmatic)

Use the Supabase Admin API to create users:

```javascript
// Example using Supabase Admin API
const { createUser } = require('@supabase/supabase-js');

const adminClient = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY  // Admin key
);

// Create auth user
const { data: user, error } = await adminClient.auth.admin.createUser({
  email: 'rider1@mujfoodclub.in',
  password: 'secure_password_here',
  email_confirm: true,
});

// Then link to rider
await supabase
  .from('delivery_riders')
  .update({ user_id: user.id })
  .eq('email', 'rider1@mujfoodclub.in');
```

---

## 📋 **Test Rider Info**

Based on the scripts, test riders are:

### **Rider 1**
- **Name**: Rider 1
- **Email**: `rider1@mujfoodclub.in`
- **Phone**: `+919876543210`
- **Vehicle**: Bike
- **Status**: Available

### **Rider 2**
- **Name**: Rider 2
- **Email**: `rider2@mujfoodclub.in`
- **Phone**: `+919876543211`
- **Vehicle**: Scooter
- **Status**: Available

---

## 🚀 **Quick Setup Steps**

1. **Create auth accounts** (Option 1 - Dashboard)
2. **Link user_id** to rider records (SQL update)
3. **Test login** with email/password
4. **Access portal** at `/rider-portal`

---

## ✅ **Verify Setup**

After creating auth accounts and linking:

```sql
-- Should show ✅ for all riders
SELECT 
  dr.full_name,
  dr.email,
  CASE 
    WHEN dr.user_id IS NOT NULL THEN '✅ Ready'
    ELSE '❌ Needs auth account'
  END as status
FROM public.delivery_riders dr
WHERE dr.is_active = true;
```

---

## 🔐 **Login Credentials** (After Setup)

Once auth accounts are created:

- **Email**: `rider1@mujfoodclub.in`
- **Password**: (whatever you set in Step 1)
- **URL**: `/rider-portal`

---

**Need help?** Run `scripts/check_rider_credentials.sql` to see current status!

