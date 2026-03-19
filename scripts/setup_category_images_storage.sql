-- Script to create Supabase Storage bucket for category images
-- Run this in Supabase SQL Editor

-- Create storage bucket for category images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('cuisine-categories', 'cuisine-categories', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for public read access
CREATE POLICY "Public can view category images"
ON storage.objects FOR SELECT
USING (bucket_id = 'cuisine-categories');

-- Allow authenticated users to upload/update (for admin)
CREATE POLICY "Authenticated users can upload category images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update category images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete category images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);










-- Run this in Supabase SQL Editor

-- Create storage bucket for category images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('cuisine-categories', 'cuisine-categories', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for public read access
CREATE POLICY "Public can view category images"
ON storage.objects FOR SELECT
USING (bucket_id = 'cuisine-categories');

-- Allow authenticated users to upload/update (for admin)
CREATE POLICY "Authenticated users can upload category images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update category images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete category images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);









-- Run this in Supabase SQL Editor

-- Create storage bucket for category images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('cuisine-categories', 'cuisine-categories', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for public read access
CREATE POLICY "Public can view category images"
ON storage.objects FOR SELECT
USING (bucket_id = 'cuisine-categories');

-- Allow authenticated users to upload/update (for admin)
CREATE POLICY "Authenticated users can upload category images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update category images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete category images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);










-- Run this in Supabase SQL Editor

-- Create storage bucket for category images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('cuisine-categories', 'cuisine-categories', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for public read access
CREATE POLICY "Public can view category images"
ON storage.objects FOR SELECT
USING (bucket_id = 'cuisine-categories');

-- Allow authenticated users to upload/update (for admin)
CREATE POLICY "Authenticated users can upload category images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update category images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete category images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);









-- Run this in Supabase SQL Editor

-- Create storage bucket for category images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('cuisine-categories', 'cuisine-categories', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for public read access
CREATE POLICY "Public can view category images"
ON storage.objects FOR SELECT
USING (bucket_id = 'cuisine-categories');

-- Allow authenticated users to upload/update (for admin)
CREATE POLICY "Authenticated users can upload category images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update category images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete category images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);










-- Run this in Supabase SQL Editor

-- Create storage bucket for category images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('cuisine-categories', 'cuisine-categories', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for public read access
CREATE POLICY "Public can view category images"
ON storage.objects FOR SELECT
USING (bucket_id = 'cuisine-categories');

-- Allow authenticated users to upload/update (for admin)
CREATE POLICY "Authenticated users can upload category images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update category images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete category images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'cuisine-categories' 
  AND auth.role() = 'authenticated'
);

















