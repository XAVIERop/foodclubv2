-- SIMPLE VERSION: Create GHS Student Account
-- Email: nitisha.23fe10cds00213@muj.manipal.edu
-- Phone: 9818868175
-- 
-- PREREQUISITE: User must already exist in auth.users
-- To create auth user: Go to Supabase Dashboard > Authentication > Users > Add User
--   - Email: nitisha.23fe10cds00213@muj.manipal.edu
--   - Password: (set a temporary password)
--   - Auto Confirm: Yes

-- First, ensure loyalty_tier enum exists (if it doesn't, create it)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'loyalty_tier') THEN
    CREATE TYPE loyalty_tier AS ENUM ('foodie', 'gourmet', 'connoisseur');
  END IF;
END $$;

-- Create the profile
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  phone,
  block,
  residency_scope,
  user_type,
  qr_code,
  loyalty_points,
  loyalty_tier,
  total_orders,
  total_spent,
  student_id,
  created_at,
  updated_at
)
SELECT 
  au.id,
  'nitisha.23fe10cds00213@muj.manipal.edu',
  'Nitisha',
  '9818868175',
  'B1'::block_type, -- Change block if needed (B1, B2, B3, etc.)
  'ghs'::residency_scope,
  'student',
  'FC' || substr(md5(random()::text), 1, 8) || '_' || substr(au.id::text, 1, 8),
  0,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_type WHERE typname = 'loyalty_tier') 
    THEN 'foodie'::loyalty_tier
    ELSE 'foodie'::TEXT
  END,
  0,
  0.00,
  '23fe10cds00213',
  NOW(),
  NOW()
FROM auth.users au
WHERE au.email = 'nitisha.23fe10cds00213@muj.manipal.edu'
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  phone = EXCLUDED.phone,
  block = EXCLUDED.block,
  residency_scope = EXCLUDED.residency_scope,
  user_type = EXCLUDED.user_type,
  student_id = EXCLUDED.student_id,
  updated_at = NOW();

-- Verify
SELECT 
  id,
  email,
  full_name,
  phone,
  block,
  residency_scope,
  user_type,
  student_id,
  qr_code
FROM public.profiles
WHERE email = 'nitisha.23fe10cds00213@muj.manipal.edu';

