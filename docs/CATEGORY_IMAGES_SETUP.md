# Category Images Setup Guide

This guide explains how to migrate category images from local files to Supabase Storage.

## Step 1: Run Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Run the migration file: `supabase/migrations/20250128000001_create_cuisine_categories.sql`
   - This creates the `cuisine_categories` table
   - Inserts initial category records (with empty image_urls for now)

## Step 2: Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Run the SQL script: `scripts/setup_category_images_storage.sql`
   - This creates the `cuisine-categories` bucket
   - Sets up public read access policies

**OR** manually:
1. Click **New bucket**
2. Name: `cuisine-categories`
3. Make it **Public**
4. Click **Create bucket**

## Step 3: Upload Images to Supabase Storage

### Option A: Using Supabase Dashboard (Easiest)

1. Go to **Storage** → **cuisine-categories** bucket
2. Click **Upload file**
3. Upload each SVG file with these exact names:
   - `pizza.svg`
   - `NorthIndian.svg`
   - `chinese.svg`
   - `deserts.svg`
   - `chaap.svg`
   - `multicuisine.svg`
   - `waffles.svg`
   - `coffee.svg` (for Beverages)
   - `QuickBites.svg` (for Fast Food)

### Option B: Using Supabase CLI

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Upload files
supabase storage upload cuisine-categories pizza.svg pizza.svg
supabase storage upload cuisine-categories NorthIndian.svg NorthIndian.svg
# ... repeat for each file
```

## Step 4: Get Public URLs and Update Database

After uploading, you need to get the public URLs and update the database.

### Get Public URLs

The public URL format is:
```
https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/[filename]
```

For example:
```
https://abcdefghijklmnop.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg
```

### Update Database with URLs

Run this SQL in Supabase SQL Editor (replace with your actual URLs):

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';
```

## Step 5: Delete Local Files (Optional)

Once everything is working, you can delete the local SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## Step 6: Verify

1. Restart your dev server: `npm run dev`
2. Check the homepage - category images should load from Supabase Storage
3. Check browser console for any errors

## Troubleshooting

### Images not loading?
- Check that the bucket is **public**
- Verify the URLs in the database match the actual file names
- Check browser console for 404 errors

### Want to add/update categories?
- Add new rows to `cuisine_categories` table
- Upload images to the storage bucket
- Update the `image_url` column

### Need to change an image?
- Upload new image to storage (same filename or new)
- Update the `image_url` in the database
- Clear browser cache if needed











This guide explains how to migrate category images from local files to Supabase Storage.

## Step 1: Run Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Run the migration file: `supabase/migrations/20250128000001_create_cuisine_categories.sql`
   - This creates the `cuisine_categories` table
   - Inserts initial category records (with empty image_urls for now)

## Step 2: Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Run the SQL script: `scripts/setup_category_images_storage.sql`
   - This creates the `cuisine-categories` bucket
   - Sets up public read access policies

**OR** manually:
1. Click **New bucket**
2. Name: `cuisine-categories`
3. Make it **Public**
4. Click **Create bucket**

## Step 3: Upload Images to Supabase Storage

### Option A: Using Supabase Dashboard (Easiest)

1. Go to **Storage** → **cuisine-categories** bucket
2. Click **Upload file**
3. Upload each SVG file with these exact names:
   - `pizza.svg`
   - `NorthIndian.svg`
   - `chinese.svg`
   - `deserts.svg`
   - `chaap.svg`
   - `multicuisine.svg`
   - `waffles.svg`
   - `coffee.svg` (for Beverages)
   - `QuickBites.svg` (for Fast Food)

### Option B: Using Supabase CLI

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Upload files
supabase storage upload cuisine-categories pizza.svg pizza.svg
supabase storage upload cuisine-categories NorthIndian.svg NorthIndian.svg
# ... repeat for each file
```

## Step 4: Get Public URLs and Update Database

After uploading, you need to get the public URLs and update the database.

### Get Public URLs

The public URL format is:
```
https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/[filename]
```

For example:
```
https://abcdefghijklmnop.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg
```

### Update Database with URLs

Run this SQL in Supabase SQL Editor (replace with your actual URLs):

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';
```

## Step 5: Delete Local Files (Optional)

Once everything is working, you can delete the local SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## Step 6: Verify

1. Restart your dev server: `npm run dev`
2. Check the homepage - category images should load from Supabase Storage
3. Check browser console for any errors

## Troubleshooting

### Images not loading?
- Check that the bucket is **public**
- Verify the URLs in the database match the actual file names
- Check browser console for 404 errors

### Want to add/update categories?
- Add new rows to `cuisine_categories` table
- Upload images to the storage bucket
- Update the `image_url` column

### Need to change an image?
- Upload new image to storage (same filename or new)
- Update the `image_url` in the database
- Clear browser cache if needed










This guide explains how to migrate category images from local files to Supabase Storage.

## Step 1: Run Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Run the migration file: `supabase/migrations/20250128000001_create_cuisine_categories.sql`
   - This creates the `cuisine_categories` table
   - Inserts initial category records (with empty image_urls for now)

## Step 2: Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Run the SQL script: `scripts/setup_category_images_storage.sql`
   - This creates the `cuisine-categories` bucket
   - Sets up public read access policies

**OR** manually:
1. Click **New bucket**
2. Name: `cuisine-categories`
3. Make it **Public**
4. Click **Create bucket**

## Step 3: Upload Images to Supabase Storage

### Option A: Using Supabase Dashboard (Easiest)

1. Go to **Storage** → **cuisine-categories** bucket
2. Click **Upload file**
3. Upload each SVG file with these exact names:
   - `pizza.svg`
   - `NorthIndian.svg`
   - `chinese.svg`
   - `deserts.svg`
   - `chaap.svg`
   - `multicuisine.svg`
   - `waffles.svg`
   - `coffee.svg` (for Beverages)
   - `QuickBites.svg` (for Fast Food)

### Option B: Using Supabase CLI

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Upload files
supabase storage upload cuisine-categories pizza.svg pizza.svg
supabase storage upload cuisine-categories NorthIndian.svg NorthIndian.svg
# ... repeat for each file
```

## Step 4: Get Public URLs and Update Database

After uploading, you need to get the public URLs and update the database.

### Get Public URLs

The public URL format is:
```
https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/[filename]
```

For example:
```
https://abcdefghijklmnop.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg
```

### Update Database with URLs

Run this SQL in Supabase SQL Editor (replace with your actual URLs):

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';
```

## Step 5: Delete Local Files (Optional)

Once everything is working, you can delete the local SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## Step 6: Verify

1. Restart your dev server: `npm run dev`
2. Check the homepage - category images should load from Supabase Storage
3. Check browser console for any errors

## Troubleshooting

### Images not loading?
- Check that the bucket is **public**
- Verify the URLs in the database match the actual file names
- Check browser console for 404 errors

### Want to add/update categories?
- Add new rows to `cuisine_categories` table
- Upload images to the storage bucket
- Update the `image_url` column

### Need to change an image?
- Upload new image to storage (same filename or new)
- Update the `image_url` in the database
- Clear browser cache if needed











This guide explains how to migrate category images from local files to Supabase Storage.

## Step 1: Run Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Run the migration file: `supabase/migrations/20250128000001_create_cuisine_categories.sql`
   - This creates the `cuisine_categories` table
   - Inserts initial category records (with empty image_urls for now)

## Step 2: Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Run the SQL script: `scripts/setup_category_images_storage.sql`
   - This creates the `cuisine-categories` bucket
   - Sets up public read access policies

**OR** manually:
1. Click **New bucket**
2. Name: `cuisine-categories`
3. Make it **Public**
4. Click **Create bucket**

## Step 3: Upload Images to Supabase Storage

### Option A: Using Supabase Dashboard (Easiest)

1. Go to **Storage** → **cuisine-categories** bucket
2. Click **Upload file**
3. Upload each SVG file with these exact names:
   - `pizza.svg`
   - `NorthIndian.svg`
   - `chinese.svg`
   - `deserts.svg`
   - `chaap.svg`
   - `multicuisine.svg`
   - `waffles.svg`
   - `coffee.svg` (for Beverages)
   - `QuickBites.svg` (for Fast Food)

### Option B: Using Supabase CLI

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Upload files
supabase storage upload cuisine-categories pizza.svg pizza.svg
supabase storage upload cuisine-categories NorthIndian.svg NorthIndian.svg
# ... repeat for each file
```

## Step 4: Get Public URLs and Update Database

After uploading, you need to get the public URLs and update the database.

### Get Public URLs

The public URL format is:
```
https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/[filename]
```

For example:
```
https://abcdefghijklmnop.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg
```

### Update Database with URLs

Run this SQL in Supabase SQL Editor (replace with your actual URLs):

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';
```

## Step 5: Delete Local Files (Optional)

Once everything is working, you can delete the local SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## Step 6: Verify

1. Restart your dev server: `npm run dev`
2. Check the homepage - category images should load from Supabase Storage
3. Check browser console for any errors

## Troubleshooting

### Images not loading?
- Check that the bucket is **public**
- Verify the URLs in the database match the actual file names
- Check browser console for 404 errors

### Want to add/update categories?
- Add new rows to `cuisine_categories` table
- Upload images to the storage bucket
- Update the `image_url` column

### Need to change an image?
- Upload new image to storage (same filename or new)
- Update the `image_url` in the database
- Clear browser cache if needed










This guide explains how to migrate category images from local files to Supabase Storage.

## Step 1: Run Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Run the migration file: `supabase/migrations/20250128000001_create_cuisine_categories.sql`
   - This creates the `cuisine_categories` table
   - Inserts initial category records (with empty image_urls for now)

## Step 2: Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Run the SQL script: `scripts/setup_category_images_storage.sql`
   - This creates the `cuisine-categories` bucket
   - Sets up public read access policies

**OR** manually:
1. Click **New bucket**
2. Name: `cuisine-categories`
3. Make it **Public**
4. Click **Create bucket**

## Step 3: Upload Images to Supabase Storage

### Option A: Using Supabase Dashboard (Easiest)

1. Go to **Storage** → **cuisine-categories** bucket
2. Click **Upload file**
3. Upload each SVG file with these exact names:
   - `pizza.svg`
   - `NorthIndian.svg`
   - `chinese.svg`
   - `deserts.svg`
   - `chaap.svg`
   - `multicuisine.svg`
   - `waffles.svg`
   - `coffee.svg` (for Beverages)
   - `QuickBites.svg` (for Fast Food)

### Option B: Using Supabase CLI

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Upload files
supabase storage upload cuisine-categories pizza.svg pizza.svg
supabase storage upload cuisine-categories NorthIndian.svg NorthIndian.svg
# ... repeat for each file
```

## Step 4: Get Public URLs and Update Database

After uploading, you need to get the public URLs and update the database.

### Get Public URLs

The public URL format is:
```
https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/[filename]
```

For example:
```
https://abcdefghijklmnop.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg
```

### Update Database with URLs

Run this SQL in Supabase SQL Editor (replace with your actual URLs):

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';
```

## Step 5: Delete Local Files (Optional)

Once everything is working, you can delete the local SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## Step 6: Verify

1. Restart your dev server: `npm run dev`
2. Check the homepage - category images should load from Supabase Storage
3. Check browser console for any errors

## Troubleshooting

### Images not loading?
- Check that the bucket is **public**
- Verify the URLs in the database match the actual file names
- Check browser console for 404 errors

### Want to add/update categories?
- Add new rows to `cuisine_categories` table
- Upload images to the storage bucket
- Update the `image_url` column

### Need to change an image?
- Upload new image to storage (same filename or new)
- Update the `image_url` in the database
- Clear browser cache if needed











This guide explains how to migrate category images from local files to Supabase Storage.

## Step 1: Run Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Run the migration file: `supabase/migrations/20250128000001_create_cuisine_categories.sql`
   - This creates the `cuisine_categories` table
   - Inserts initial category records (with empty image_urls for now)

## Step 2: Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Run the SQL script: `scripts/setup_category_images_storage.sql`
   - This creates the `cuisine-categories` bucket
   - Sets up public read access policies

**OR** manually:
1. Click **New bucket**
2. Name: `cuisine-categories`
3. Make it **Public**
4. Click **Create bucket**

## Step 3: Upload Images to Supabase Storage

### Option A: Using Supabase Dashboard (Easiest)

1. Go to **Storage** → **cuisine-categories** bucket
2. Click **Upload file**
3. Upload each SVG file with these exact names:
   - `pizza.svg`
   - `NorthIndian.svg`
   - `chinese.svg`
   - `deserts.svg`
   - `chaap.svg`
   - `multicuisine.svg`
   - `waffles.svg`
   - `coffee.svg` (for Beverages)
   - `QuickBites.svg` (for Fast Food)

### Option B: Using Supabase CLI

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Upload files
supabase storage upload cuisine-categories pizza.svg pizza.svg
supabase storage upload cuisine-categories NorthIndian.svg NorthIndian.svg
# ... repeat for each file
```

## Step 4: Get Public URLs and Update Database

After uploading, you need to get the public URLs and update the database.

### Get Public URLs

The public URL format is:
```
https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/[filename]
```

For example:
```
https://abcdefghijklmnop.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg
```

### Update Database with URLs

Run this SQL in Supabase SQL Editor (replace with your actual URLs):

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://[YOUR_PROJECT_REF].supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';
```

## Step 5: Delete Local Files (Optional)

Once everything is working, you can delete the local SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## Step 6: Verify

1. Restart your dev server: `npm run dev`
2. Check the homepage - category images should load from Supabase Storage
3. Check browser console for any errors

## Troubleshooting

### Images not loading?
- Check that the bucket is **public**
- Verify the URLs in the database match the actual file names
- Check browser console for 404 errors

### Want to add/update categories?
- Add new rows to `cuisine_categories` table
- Upload images to the storage bucket
- Update the `image_url` column

### Need to change an image?
- Upload new image to storage (same filename or new)
- Update the `image_url` in the database
- Clear browser cache if needed

















