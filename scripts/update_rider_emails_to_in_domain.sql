-- =====================================================
-- UPDATE EXISTING RIDER EMAILS TO .in DOMAIN
-- =====================================================
-- Updates any existing riders from .com to .in domain
-- =====================================================

-- Update Rider 1
UPDATE public.delivery_riders
SET email = 'rider1@mujfoodclub.in'
WHERE email = 'rider1@mujfoodclub.com';

-- Update Rider 2
UPDATE public.delivery_riders
SET email = 'rider2@mujfoodclub.in'
WHERE email = 'rider2@mujfoodclub.com';

-- Verify updates
SELECT 
  'Updated Riders' as info,
  id,
  full_name,
  email,
  phone,
  status,
  is_active
FROM public.delivery_riders
WHERE email LIKE '%@mujfoodclub.in'
ORDER BY created_at DESC;

-- Check if any .com emails still exist
SELECT 
  '⚠️ Riders Still Using .com' as warning,
  id,
  full_name,
  email
FROM public.delivery_riders
WHERE email LIKE '%@mujfoodclub.com';


