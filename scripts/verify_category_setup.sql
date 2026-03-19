-- Verification queries to check if setup was successful

-- 1. Check if cuisine_categories table exists and has data
SELECT 
  'Table Check' as check_type,
  COUNT(*) as count,
  'cuisine_categories table rows' as description
FROM public.cuisine_categories;

-- 2. View all categories with their current image URLs
SELECT 
  id,
  name,
  display_name,
  image_url,
  is_active,
  display_order,
  created_at
FROM public.cuisine_categories
ORDER BY display_order;

-- 3. Check if storage bucket exists
SELECT 
  'Bucket Check' as check_type,
  id as bucket_id,
  name as bucket_name,
  public as is_public,
  created_at
FROM storage.buckets
WHERE id = 'cuisine-categories';

-- 4. Check which categories still need image URLs
SELECT 
  'Missing URLs' as check_type,
  name,
  display_name,
  CASE 
    WHEN image_url IS NULL OR image_url = '' THEN '❌ Missing URL'
    ELSE '✅ Has URL'
  END as status
FROM public.cuisine_categories
ORDER BY display_order;


-- 1. Check if cuisine_categories table exists and has data
SELECT 
  'Table Check' as check_type,
  COUNT(*) as count,
  'cuisine_categories table rows' as description
FROM public.cuisine_categories;

-- 2. View all categories with their current image URLs
SELECT 
  id,
  name,
  display_name,
  image_url,
  is_active,
  display_order,
  created_at
FROM public.cuisine_categories
ORDER BY display_order;

-- 3. Check if storage bucket exists
SELECT 
  'Bucket Check' as check_type,
  id as bucket_id,
  name as bucket_name,
  public as is_public,
  created_at
FROM storage.buckets
WHERE id = 'cuisine-categories';

-- 4. Check which categories still need image URLs
SELECT 
  'Missing URLs' as check_type,
  name,
  display_name,
  CASE 
    WHEN image_url IS NULL OR image_url = '' THEN '❌ Missing URL'
    ELSE '✅ Has URL'
  END as status
FROM public.cuisine_categories
ORDER BY display_order;

-- 1. Check if cuisine_categories table exists and has data
SELECT 
  'Table Check' as check_type,
  COUNT(*) as count,
  'cuisine_categories table rows' as description
FROM public.cuisine_categories;

-- 2. View all categories with their current image URLs
SELECT 
  id,
  name,
  display_name,
  image_url,
  is_active,
  display_order,
  created_at
FROM public.cuisine_categories
ORDER BY display_order;

-- 3. Check if storage bucket exists
SELECT 
  'Bucket Check' as check_type,
  id as bucket_id,
  name as bucket_name,
  public as is_public,
  created_at
FROM storage.buckets
WHERE id = 'cuisine-categories';

-- 4. Check which categories still need image URLs
SELECT 
  'Missing URLs' as check_type,
  name,
  display_name,
  CASE 
    WHEN image_url IS NULL OR image_url = '' THEN '❌ Missing URL'
    ELSE '✅ Has URL'
  END as status
FROM public.cuisine_categories
ORDER BY display_order;


-- 1. Check if cuisine_categories table exists and has data
SELECT 
  'Table Check' as check_type,
  COUNT(*) as count,
  'cuisine_categories table rows' as description
FROM public.cuisine_categories;

-- 2. View all categories with their current image URLs
SELECT 
  id,
  name,
  display_name,
  image_url,
  is_active,
  display_order,
  created_at
FROM public.cuisine_categories
ORDER BY display_order;

-- 3. Check if storage bucket exists
SELECT 
  'Bucket Check' as check_type,
  id as bucket_id,
  name as bucket_name,
  public as is_public,
  created_at
FROM storage.buckets
WHERE id = 'cuisine-categories';

-- 4. Check which categories still need image URLs
SELECT 
  'Missing URLs' as check_type,
  name,
  display_name,
  CASE 
    WHEN image_url IS NULL OR image_url = '' THEN '❌ Missing URL'
    ELSE '✅ Has URL'
  END as status
FROM public.cuisine_categories
ORDER BY display_order;

-- 1. Check if cuisine_categories table exists and has data
SELECT 
  'Table Check' as check_type,
  COUNT(*) as count,
  'cuisine_categories table rows' as description
FROM public.cuisine_categories;

-- 2. View all categories with their current image URLs
SELECT 
  id,
  name,
  display_name,
  image_url,
  is_active,
  display_order,
  created_at
FROM public.cuisine_categories
ORDER BY display_order;

-- 3. Check if storage bucket exists
SELECT 
  'Bucket Check' as check_type,
  id as bucket_id,
  name as bucket_name,
  public as is_public,
  created_at
FROM storage.buckets
WHERE id = 'cuisine-categories';

-- 4. Check which categories still need image URLs
SELECT 
  'Missing URLs' as check_type,
  name,
  display_name,
  CASE 
    WHEN image_url IS NULL OR image_url = '' THEN '❌ Missing URL'
    ELSE '✅ Has URL'
  END as status
FROM public.cuisine_categories
ORDER BY display_order;


-- 1. Check if cuisine_categories table exists and has data
SELECT 
  'Table Check' as check_type,
  COUNT(*) as count,
  'cuisine_categories table rows' as description
FROM public.cuisine_categories;

-- 2. View all categories with their current image URLs
SELECT 
  id,
  name,
  display_name,
  image_url,
  is_active,
  display_order,
  created_at
FROM public.cuisine_categories
ORDER BY display_order;

-- 3. Check if storage bucket exists
SELECT 
  'Bucket Check' as check_type,
  id as bucket_id,
  name as bucket_name,
  public as is_public,
  created_at
FROM storage.buckets
WHERE id = 'cuisine-categories';

-- 4. Check which categories still need image URLs
SELECT 
  'Missing URLs' as check_type,
  name,
  display_name,
  CASE 
    WHEN image_url IS NULL OR image_url = '' THEN '❌ Missing URL'
    ELSE '✅ Has URL'
  END as status
FROM public.cuisine_categories
ORDER BY display_order;
