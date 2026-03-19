# 🔐 How to Access Admin Panel

## 📍 **Available Admin Panels**

There are **two types** of admin panels in the system:

1. **Super Admin Dashboard** - Role-based access (`/super-admin`)
2. **Admin Dashboard** - Password-based access (`/admin`)

---

## 🎯 **1. Super Admin Dashboard**

### **URL:**
```
http://localhost:8080/super-admin
```
(Or your production URL + `/super-admin`)

### **Access Requirements:**
- ✅ Must be logged in
- ✅ Your profile must have `user_type = 'super_admin'` in the database

### **How to Access:**

#### **Step 1: Check Your Profile**
```sql
-- Run in Supabase SQL Editor
SELECT 
  id,
  email,
  full_name,
  user_type,
  cafe_id
FROM public.profiles
WHERE email = 'your-email@muj.manipal.edu';
```

#### **Step 2: Update Your Profile (if needed)**
If your `user_type` is not `'super_admin'`, update it:
```sql
-- Run in Supabase SQL Editor
UPDATE public.profiles
SET user_type = 'super_admin'
WHERE email = 'your-email@muj.manipal.edu';
```

#### **Step 3: Login and Access**
1. **Login** to the app with your email
2. **Navigate** to `/super-admin`
3. You should see the Super Admin Dashboard

### **Features:**
- Overview (stats, analytics)
- Cafes management (create, edit, delete)
- Menu Items management
- Subscriptions management
- Users management
- Audit Log
- Events management
- Settings

---

## 🔑 **2. Admin Dashboard (Password-Protected)**

### **URL:**
```
http://localhost:8080/admin
```
(Or your production URL + `/admin`)

### **Access Requirements:**
- ✅ Must be logged in (any user)
- ✅ Must know the admin password

### **How to Access:**

#### **Step 1: Set Admin Password (if not set)**
The password comes from environment variable:
```bash
VITE_ADMIN_ACCESS_PASSWORD=your-secure-password
```

**Check if it's set:**
- Look in `.env` file
- Or check your deployment environment variables

#### **Step 2: Access Dashboard**
1. **Navigate** to `/admin`
2. You'll see a **password login form**
3. **Enter the password** from `VITE_ADMIN_ACCESS_PASSWORD`
4. Click **"Access Dashboard"**

### **Features:**
- System metrics (connection pool, performance)
- Order statistics
- User statistics
- Database health monitoring
- System health status

---

## 📋 **3. Other Admin Routes**

### **Event Registrations Dashboard**
**URL:** `/admin/event-registrations`

**Access Requirements:**
- ✅ Must be logged in
- ✅ `user_type = 'super_admin'` OR `user_type = 'admin'`

### **Admin Referrals**
**URL:** `/admin/referrals`

**Access Requirements:**
- ✅ Must be logged in
- ✅ Password-based (uses AdminAccessControl)

---

## 🔍 **Check Your Access Level**

### **Check Your User Type:**
```sql
-- Run in Supabase SQL Editor
SELECT 
  p.email,
  p.full_name,
  p.user_type,
  p.cafe_id,
  c.name as cafe_name
FROM public.profiles p
LEFT JOIN public.cafes c ON c.id = p.cafe_id
WHERE p.email = 'your-email@muj.manipal.edu';
```

### **Possible User Types:**
- `'super_admin'` - Full system access
- `'admin'` - Admin access (for some features)
- `'cafe_owner'` - Cafe owner access
- `'cafe_staff'` - Cafe staff access
- `'student'` - Regular student access

---

## 🚀 **Quick Access Guide**

### **For Super Admin:**
1. ✅ Make sure your profile has `user_type = 'super_admin'`
2. ✅ Login to the app
3. ✅ Go to `/super-admin`
4. ✅ Done!

### **For Admin Dashboard:**
1. ✅ Set `VITE_ADMIN_ACCESS_PASSWORD` in `.env`
2. ✅ Login to the app (any user)
3. ✅ Go to `/admin`
4. ✅ Enter the password
5. ✅ Done!

---

## 🛠️ **Setting Up Super Admin (First Time)**

If you need to create a super admin account:

### **Option 1: Update Existing Profile**
```sql
-- Run in Supabase SQL Editor
UPDATE public.profiles
SET user_type = 'super_admin'
WHERE email = 'your-email@muj.manipal.edu';
```

### **Option 2: Create New Super Admin**
1. **Create user account** (via signup or Supabase Auth)
2. **Create profile** (if not auto-created)
3. **Update user_type:**
```sql
UPDATE public.profiles
SET user_type = 'super_admin'
WHERE email = 'new-admin@muj.manipal.edu';
```

---

## 🔐 **Setting Up Admin Password**

### **For Local Development:**
1. Create/update `.env` file in project root:
```bash
VITE_ADMIN_ACCESS_PASSWORD=your-secure-password-here
```

2. Restart dev server:
```bash
npm run dev
```

### **For Production:**
1. Add environment variable in your hosting platform:
   - **Vercel**: Settings → Environment Variables
   - **Netlify**: Site Settings → Environment Variables
   - **Other**: Check your platform's docs

2. Set:
   - **Key:** `VITE_ADMIN_ACCESS_PASSWORD`
   - **Value:** Your secure password

3. Redeploy the application

---

## ⚠️ **Troubleshooting**

### **Issue: "Access Denied" on Super Admin**
**Solution:**
1. Check your profile user_type:
```sql
SELECT user_type FROM public.profiles WHERE email = 'your-email@muj.manipal.edu';
```
2. If not `'super_admin'`, update it (see above)
3. Refresh the page

### **Issue: Admin Dashboard Password Not Working**
**Solution:**
1. Check if `VITE_ADMIN_ACCESS_PASSWORD` is set:
   - Check `.env` file (local)
   - Check environment variables (production)
2. Make sure password matches exactly
3. Clear browser cache/localStorage
4. Try again

### **Issue: Can't See Admin Routes**
**Solution:**
1. Make sure you're logged in
2. Check the URL is correct (`/admin` or `/super-admin`)
3. Check browser console for errors
4. Try incognito/private window

### **Issue: Profile Not Found**
**Solution:**
1. Make sure you've completed signup
2. Check if profile exists:
```sql
SELECT * FROM public.profiles WHERE email = 'your-email@muj.manipal.edu';
```
3. If missing, create profile:
```sql
INSERT INTO public.profiles (id, email, full_name, user_type)
VALUES (
  'your-user-id-from-auth',
  'your-email@muj.manipal.edu',
  'Your Name',
  'super_admin'
);
```

---

## 📊 **Admin Panel Comparison**

| Feature | Super Admin | Admin Dashboard |
|---------|------------|-----------------|
| **Access Method** | Role-based (user_type) | Password-based |
| **URL** | `/super-admin` | `/admin` |
| **Login Required** | ✅ Yes | ✅ Yes |
| **Cafe Management** | ✅ Yes | ❌ No |
| **User Management** | ✅ Yes | ❌ No |
| **System Metrics** | ❌ No | ✅ Yes |
| **Order Stats** | ✅ Yes | ✅ Yes |
| **Database Health** | ❌ No | ✅ Yes |
| **Audit Log** | ✅ Yes | ❌ No |

---

## 🎯 **Recommended Setup**

### **For Development:**
1. Set yourself as super admin:
```sql
UPDATE public.profiles
SET user_type = 'super_admin'
WHERE email = 'your-dev-email@muj.manipal.edu';
```

2. Set admin password in `.env`:
```bash
VITE_ADMIN_ACCESS_PASSWORD=dev-password-123
```

### **For Production:**
1. Set super admin accounts (limited users)
2. Use strong password for admin dashboard
3. Store password securely (env variables)
4. Don't commit password to git

---

## ✅ **Quick Checklist**

- [ ] Profile has `user_type = 'super_admin'` (for Super Admin)
- [ ] `VITE_ADMIN_ACCESS_PASSWORD` is set (for Admin Dashboard)
- [ ] User is logged in
- [ ] Correct URL (`/super-admin` or `/admin`)
- [ ] No browser cache issues

---

## 🔗 **Related Files**

- `src/pages/SuperAdminDashboard.tsx` - Super Admin Dashboard
- `src/pages/AdminDashboard.tsx` - Admin Dashboard
- `src/components/AdminAccessControl.tsx` - Password protection
- `src/App.tsx` - Routes configuration

---

**Need help?** Check the troubleshooting section or verify your setup using the SQL queries above!


