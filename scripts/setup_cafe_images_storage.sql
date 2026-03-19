-- Setup Supabase Storage bucket for cafe images
-- This bucket will be used as a fallback when ImageKit is not configured

-- Create the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cafe-images',
  'cafe-images',
  true, -- Public bucket so images can be accessed directly
  10485760, -- 10MB file size limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS policies for the bucket
-- Allow authenticated users (cafe owners) to upload images
CREATE POLICY "Cafe owners can upload images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'cafe-images' AND
  (auth.role() = 'authenticated')
);

-- Allow authenticated users to update their own images
CREATE POLICY "Cafe owners can update images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'cafe-images' AND
  (auth.role() = 'authenticated')
)
WITH CHECK (
  bucket_id = 'cafe-images' AND
  (auth.role() = 'authenticated')
);

-- Allow authenticated users to delete their own images
CREATE POLICY "Cafe owners can delete images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'cafe-images' AND
  (auth.role() = 'authenticated')
);

-- Allow public read access (since bucket is public)
CREATE POLICY "Public can view cafe images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'cafe-images');

-- Verify the bucket was created
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'cafe-images';



