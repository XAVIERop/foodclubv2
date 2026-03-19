# Black Pearl Cafe Setup Guide

This guide will help you add Black Pearl Cafe to the system with its complete menu and owner account.

## Step 1: Create the Cafe and Menu Items

Run the following script in Supabase SQL Editor:
```sql
-- File: scripts/add_black_pearl_cafe.sql
```

This script will:
- Create the Black Pearl Cafe entry in the `cafes` table
- Set it as an off-campus cafe (`location_scope = 'off_campus'`)
- Add all ~119 menu items organized by category
- Set priority to 20

**Note:** Before running, update these values in the script if needed:
- Phone number (currently: '0000000000')
- Hours (currently: '10:00 AM - 11:00 PM')
- Image URL (currently: NULL)

## Step 2: Create the Cafe Owner Auth Account

### Option A: Using Supabase Auth Dashboard (Recommended)

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. Click **"Add User"** or **"Create User"**
3. Fill in the details:
   - **Email:** `blackpearlcafe.owner@mujfoodclub.in`
   - **Password:** Set a secure password (e.g., `Blackpearlcafe@2024`)
   - **Auto Confirm:** ✅ Yes (check this box)
4. Click **"Create User"**

### Option B: Using Supabase Auth API (Alternative)

If you prefer to use the API, you can use the JavaScript script pattern from `scripts/create_cafe_auth_accounts.js`.

## Step 3: Create the Cafe Owner Profile and Link to Cafe

After creating the auth user, run this script in Supabase SQL Editor:
```sql
-- File: scripts/add_black_pearl_cafe_account.sql
```

This script will:
- Verify the auth user exists
- Create/update the profile in `profiles` table with `user_type = 'cafe_owner'`
- Link the profile to Black Pearl Cafe via `cafe_id`
- Create a `cafe_staff` entry with role `'owner'`
- Verify the complete setup

**Note:** Before running, update the phone number in the script if needed (currently: '0000000000').

## Step 4: Verify the Setup

After running both scripts, verify everything is set up correctly:

```sql
-- Check cafe exists
SELECT id, name, slug, location_scope, priority, accepting_orders, is_active
FROM public.cafes 
WHERE slug = 'blackpearlcafe';

-- Check menu items count
SELECT category, COUNT(*) as item_count
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'blackpearlcafe')
GROUP BY category
ORDER BY category;

-- Check owner account
SELECT 
    cs.role,
    cs.is_active,
    p.email,
    p.full_name,
    c.name as cafe_name
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE c.slug = 'blackpearlcafe';
```

## Login Information

Once setup is complete, the cafe owner can login to the POS Dashboard using:
- **Email:** `blackpearlcafe.owner@mujfoodclub.in`
- **Password:** (the password you set in Step 2)

## Menu Categories Added

The following categories have been added with menu items:
1. Hot Beverages (2 items)
2. Korean & Japanese (1 item)
3. Cold Beverages & Shakes (26 items - Medium/Large sizes)
4. Mocktails & Coolers (16 items)
5. Maggi (7 items)
6. Paratha (7 items)
7. Sandwich (6 items)
8. Potato & Sizzlers (6 items)
9. Rice (3 items)
10. Rolls (7 items)
11. Burgers (4 items)
12. Regional Specials (2 items)
13. Momos (9 items)
14. Chaat (4 items)
15. Pizzas (8 items)
16. Pasta (3 items)
17. Soup (2 items)
18. Waffles (4 items)
19. Belgian Chocolate (2 items)

**Total: ~119 menu items**

## Troubleshooting

### If cafe is not found:
- Make sure you ran `add_black_pearl_cafe.sql` first
- Check the cafe name in the database matches exactly

### If auth user not found:
- Make sure you created the auth user in Supabase Auth Dashboard first
- Verify the email is exactly: `blackpearlcafe.owner@mujfoodclub.in`

### If profile creation fails:
- Check that the auth user ID exists in `auth.users`
- Verify there are no conflicts with existing profiles

## Next Steps

After setup:
1. Test login to POS Dashboard
2. Verify menu items are visible
3. Test order placement
4. Update cafe image/banner if available
5. Configure any cafe-specific settings (delivery charges, etc.)

