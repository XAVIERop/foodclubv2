-- Set a user as super_admin
-- Replace 'your-email@example.com' with your actual email address

-- Example: Set user as super_admin by email
UPDATE public.profiles 
SET user_type = 'super_admin'
WHERE email = 'your-email@example.com';

-- Verify the update
SELECT 
  id,
  email,
  full_name,
  user_type,
  created_at
FROM public.profiles
WHERE user_type = 'super_admin';

-- If you want to set by user ID instead:
-- UPDATE public.profiles 
-- SET user_type = 'super_admin'
-- WHERE id = 'your-user-id-here';



