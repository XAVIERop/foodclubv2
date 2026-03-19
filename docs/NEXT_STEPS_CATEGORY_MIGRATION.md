# Next Steps for Category Images Migration

## ✅ Completed Steps

1. ✅ Database table created (`cuisine_categories`)
2. ✅ Storage bucket created (`cuisine-categories`)
3. ✅ Component updated to fetch from database

## 🔍 Verify Setup

Run `scripts/verify_category_setup.sql` in Supabase SQL Editor to verify:
- Table was created with 10 categories
- Storage bucket exists
- Policies are set up correctly

## 📤 Next: Upload Images

### Step 1: Go to Supabase Storage

1. Open Supabase Dashboard
2. Go to **Storage** (left sidebar)
3. Click on **cuisine-categories** bucket

### Step 2: Upload SVG Files

Upload these files from your `public/` folder:
- `pizza.svg`
- `NorthIndian.svg`
- `chinese.svg`
- `deserts.svg`
- `chaap.svg`
- `multicuisine.svg`
- `waffles.svg`
- `coffee.svg`
- `QuickBites.svg`

**Important:** Upload them with the **exact same filenames** as shown above.

### Step 3: Get Your Project Reference

1. In Supabase Dashboard, go to **Settings** → **API**
2. Find your **Project URL**
3. Extract the project reference (the part before `.supabase.co`)
   - Example: If URL is `https://abcdefghijklmnop.supabase.co`
   - Then project ref is: `abcdefghijklmnop`

### Step 4: Update Image URLs in Database

1. Open `scripts/update_category_image_urls.sql`
2. Replace `[YOUR_PROJECT_REF]` with your actual project reference
3. Run the updated SQL in Supabase SQL Editor

**Or** manually update each URL:

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://YOUR_PROJECT_REF.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';
-- Repeat for each category
```

### Step 5: Verify URLs

Run this query to check all URLs are set:

```sql
SELECT name, image_url 
FROM public.cuisine_categories 
WHERE image_url = '' OR image_url IS NULL;
```

This should return 0 rows (all URLs should be filled).

### Step 6: Test in App

1. Restart your dev server: `npm run dev`
2. Go to homepage
3. Check category images load correctly
4. Check browser console for any errors

## 🗑️ Optional: Delete Local Files

Once everything works, you can delete the SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## 🆘 Troubleshooting

### Images not showing?
- Check browser console for 404 errors
- Verify bucket is **public** (Settings → Public bucket: ON)
- Verify URLs in database match exact file names in storage
- Check file names have correct capitalization

### Can't upload files?
- Make sure you're in the correct bucket: `cuisine-categories`
- Check you have proper permissions
- Try refreshing the Storage page

### URLs not working?
- Verify your project ref is correct
- Check the file exists in storage with exact same name
- Test the URL directly in browser











## ✅ Completed Steps

1. ✅ Database table created (`cuisine_categories`)
2. ✅ Storage bucket created (`cuisine-categories`)
3. ✅ Component updated to fetch from database

## 🔍 Verify Setup

Run `scripts/verify_category_setup.sql` in Supabase SQL Editor to verify:
- Table was created with 10 categories
- Storage bucket exists
- Policies are set up correctly

## 📤 Next: Upload Images

### Step 1: Go to Supabase Storage

1. Open Supabase Dashboard
2. Go to **Storage** (left sidebar)
3. Click on **cuisine-categories** bucket

### Step 2: Upload SVG Files

Upload these files from your `public/` folder:
- `pizza.svg`
- `NorthIndian.svg`
- `chinese.svg`
- `deserts.svg`
- `chaap.svg`
- `multicuisine.svg`
- `waffles.svg`
- `coffee.svg`
- `QuickBites.svg`

**Important:** Upload them with the **exact same filenames** as shown above.

### Step 3: Get Your Project Reference

1. In Supabase Dashboard, go to **Settings** → **API**
2. Find your **Project URL**
3. Extract the project reference (the part before `.supabase.co`)
   - Example: If URL is `https://abcdefghijklmnop.supabase.co`
   - Then project ref is: `abcdefghijklmnop`

### Step 4: Update Image URLs in Database

1. Open `scripts/update_category_image_urls.sql`
2. Replace `[YOUR_PROJECT_REF]` with your actual project reference
3. Run the updated SQL in Supabase SQL Editor

**Or** manually update each URL:

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://YOUR_PROJECT_REF.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';
-- Repeat for each category
```

### Step 5: Verify URLs

Run this query to check all URLs are set:

```sql
SELECT name, image_url 
FROM public.cuisine_categories 
WHERE image_url = '' OR image_url IS NULL;
```

This should return 0 rows (all URLs should be filled).

### Step 6: Test in App

1. Restart your dev server: `npm run dev`
2. Go to homepage
3. Check category images load correctly
4. Check browser console for any errors

## 🗑️ Optional: Delete Local Files

Once everything works, you can delete the SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## 🆘 Troubleshooting

### Images not showing?
- Check browser console for 404 errors
- Verify bucket is **public** (Settings → Public bucket: ON)
- Verify URLs in database match exact file names in storage
- Check file names have correct capitalization

### Can't upload files?
- Make sure you're in the correct bucket: `cuisine-categories`
- Check you have proper permissions
- Try refreshing the Storage page

### URLs not working?
- Verify your project ref is correct
- Check the file exists in storage with exact same name
- Test the URL directly in browser










## ✅ Completed Steps

1. ✅ Database table created (`cuisine_categories`)
2. ✅ Storage bucket created (`cuisine-categories`)
3. ✅ Component updated to fetch from database

## 🔍 Verify Setup

Run `scripts/verify_category_setup.sql` in Supabase SQL Editor to verify:
- Table was created with 10 categories
- Storage bucket exists
- Policies are set up correctly

## 📤 Next: Upload Images

### Step 1: Go to Supabase Storage

1. Open Supabase Dashboard
2. Go to **Storage** (left sidebar)
3. Click on **cuisine-categories** bucket

### Step 2: Upload SVG Files

Upload these files from your `public/` folder:
- `pizza.svg`
- `NorthIndian.svg`
- `chinese.svg`
- `deserts.svg`
- `chaap.svg`
- `multicuisine.svg`
- `waffles.svg`
- `coffee.svg`
- `QuickBites.svg`

**Important:** Upload them with the **exact same filenames** as shown above.

### Step 3: Get Your Project Reference

1. In Supabase Dashboard, go to **Settings** → **API**
2. Find your **Project URL**
3. Extract the project reference (the part before `.supabase.co`)
   - Example: If URL is `https://abcdefghijklmnop.supabase.co`
   - Then project ref is: `abcdefghijklmnop`

### Step 4: Update Image URLs in Database

1. Open `scripts/update_category_image_urls.sql`
2. Replace `[YOUR_PROJECT_REF]` with your actual project reference
3. Run the updated SQL in Supabase SQL Editor

**Or** manually update each URL:

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://YOUR_PROJECT_REF.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';
-- Repeat for each category
```

### Step 5: Verify URLs

Run this query to check all URLs are set:

```sql
SELECT name, image_url 
FROM public.cuisine_categories 
WHERE image_url = '' OR image_url IS NULL;
```

This should return 0 rows (all URLs should be filled).

### Step 6: Test in App

1. Restart your dev server: `npm run dev`
2. Go to homepage
3. Check category images load correctly
4. Check browser console for any errors

## 🗑️ Optional: Delete Local Files

Once everything works, you can delete the SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## 🆘 Troubleshooting

### Images not showing?
- Check browser console for 404 errors
- Verify bucket is **public** (Settings → Public bucket: ON)
- Verify URLs in database match exact file names in storage
- Check file names have correct capitalization

### Can't upload files?
- Make sure you're in the correct bucket: `cuisine-categories`
- Check you have proper permissions
- Try refreshing the Storage page

### URLs not working?
- Verify your project ref is correct
- Check the file exists in storage with exact same name
- Test the URL directly in browser











## ✅ Completed Steps

1. ✅ Database table created (`cuisine_categories`)
2. ✅ Storage bucket created (`cuisine-categories`)
3. ✅ Component updated to fetch from database

## 🔍 Verify Setup

Run `scripts/verify_category_setup.sql` in Supabase SQL Editor to verify:
- Table was created with 10 categories
- Storage bucket exists
- Policies are set up correctly

## 📤 Next: Upload Images

### Step 1: Go to Supabase Storage

1. Open Supabase Dashboard
2. Go to **Storage** (left sidebar)
3. Click on **cuisine-categories** bucket

### Step 2: Upload SVG Files

Upload these files from your `public/` folder:
- `pizza.svg`
- `NorthIndian.svg`
- `chinese.svg`
- `deserts.svg`
- `chaap.svg`
- `multicuisine.svg`
- `waffles.svg`
- `coffee.svg`
- `QuickBites.svg`

**Important:** Upload them with the **exact same filenames** as shown above.

### Step 3: Get Your Project Reference

1. In Supabase Dashboard, go to **Settings** → **API**
2. Find your **Project URL**
3. Extract the project reference (the part before `.supabase.co`)
   - Example: If URL is `https://abcdefghijklmnop.supabase.co`
   - Then project ref is: `abcdefghijklmnop`

### Step 4: Update Image URLs in Database

1. Open `scripts/update_category_image_urls.sql`
2. Replace `[YOUR_PROJECT_REF]` with your actual project reference
3. Run the updated SQL in Supabase SQL Editor

**Or** manually update each URL:

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://YOUR_PROJECT_REF.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';
-- Repeat for each category
```

### Step 5: Verify URLs

Run this query to check all URLs are set:

```sql
SELECT name, image_url 
FROM public.cuisine_categories 
WHERE image_url = '' OR image_url IS NULL;
```

This should return 0 rows (all URLs should be filled).

### Step 6: Test in App

1. Restart your dev server: `npm run dev`
2. Go to homepage
3. Check category images load correctly
4. Check browser console for any errors

## 🗑️ Optional: Delete Local Files

Once everything works, you can delete the SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## 🆘 Troubleshooting

### Images not showing?
- Check browser console for 404 errors
- Verify bucket is **public** (Settings → Public bucket: ON)
- Verify URLs in database match exact file names in storage
- Check file names have correct capitalization

### Can't upload files?
- Make sure you're in the correct bucket: `cuisine-categories`
- Check you have proper permissions
- Try refreshing the Storage page

### URLs not working?
- Verify your project ref is correct
- Check the file exists in storage with exact same name
- Test the URL directly in browser










## ✅ Completed Steps

1. ✅ Database table created (`cuisine_categories`)
2. ✅ Storage bucket created (`cuisine-categories`)
3. ✅ Component updated to fetch from database

## 🔍 Verify Setup

Run `scripts/verify_category_setup.sql` in Supabase SQL Editor to verify:
- Table was created with 10 categories
- Storage bucket exists
- Policies are set up correctly

## 📤 Next: Upload Images

### Step 1: Go to Supabase Storage

1. Open Supabase Dashboard
2. Go to **Storage** (left sidebar)
3. Click on **cuisine-categories** bucket

### Step 2: Upload SVG Files

Upload these files from your `public/` folder:
- `pizza.svg`
- `NorthIndian.svg`
- `chinese.svg`
- `deserts.svg`
- `chaap.svg`
- `multicuisine.svg`
- `waffles.svg`
- `coffee.svg`
- `QuickBites.svg`

**Important:** Upload them with the **exact same filenames** as shown above.

### Step 3: Get Your Project Reference

1. In Supabase Dashboard, go to **Settings** → **API**
2. Find your **Project URL**
3. Extract the project reference (the part before `.supabase.co`)
   - Example: If URL is `https://abcdefghijklmnop.supabase.co`
   - Then project ref is: `abcdefghijklmnop`

### Step 4: Update Image URLs in Database

1. Open `scripts/update_category_image_urls.sql`
2. Replace `[YOUR_PROJECT_REF]` with your actual project reference
3. Run the updated SQL in Supabase SQL Editor

**Or** manually update each URL:

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://YOUR_PROJECT_REF.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';
-- Repeat for each category
```

### Step 5: Verify URLs

Run this query to check all URLs are set:

```sql
SELECT name, image_url 
FROM public.cuisine_categories 
WHERE image_url = '' OR image_url IS NULL;
```

This should return 0 rows (all URLs should be filled).

### Step 6: Test in App

1. Restart your dev server: `npm run dev`
2. Go to homepage
3. Check category images load correctly
4. Check browser console for any errors

## 🗑️ Optional: Delete Local Files

Once everything works, you can delete the SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## 🆘 Troubleshooting

### Images not showing?
- Check browser console for 404 errors
- Verify bucket is **public** (Settings → Public bucket: ON)
- Verify URLs in database match exact file names in storage
- Check file names have correct capitalization

### Can't upload files?
- Make sure you're in the correct bucket: `cuisine-categories`
- Check you have proper permissions
- Try refreshing the Storage page

### URLs not working?
- Verify your project ref is correct
- Check the file exists in storage with exact same name
- Test the URL directly in browser











## ✅ Completed Steps

1. ✅ Database table created (`cuisine_categories`)
2. ✅ Storage bucket created (`cuisine-categories`)
3. ✅ Component updated to fetch from database

## 🔍 Verify Setup

Run `scripts/verify_category_setup.sql` in Supabase SQL Editor to verify:
- Table was created with 10 categories
- Storage bucket exists
- Policies are set up correctly

## 📤 Next: Upload Images

### Step 1: Go to Supabase Storage

1. Open Supabase Dashboard
2. Go to **Storage** (left sidebar)
3. Click on **cuisine-categories** bucket

### Step 2: Upload SVG Files

Upload these files from your `public/` folder:
- `pizza.svg`
- `NorthIndian.svg`
- `chinese.svg`
- `deserts.svg`
- `chaap.svg`
- `multicuisine.svg`
- `waffles.svg`
- `coffee.svg`
- `QuickBites.svg`

**Important:** Upload them with the **exact same filenames** as shown above.

### Step 3: Get Your Project Reference

1. In Supabase Dashboard, go to **Settings** → **API**
2. Find your **Project URL**
3. Extract the project reference (the part before `.supabase.co`)
   - Example: If URL is `https://abcdefghijklmnop.supabase.co`
   - Then project ref is: `abcdefghijklmnop`

### Step 4: Update Image URLs in Database

1. Open `scripts/update_category_image_urls.sql`
2. Replace `[YOUR_PROJECT_REF]` with your actual project reference
3. Run the updated SQL in Supabase SQL Editor

**Or** manually update each URL:

```sql
UPDATE public.cuisine_categories 
SET image_url = 'https://YOUR_PROJECT_REF.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';
-- Repeat for each category
```

### Step 5: Verify URLs

Run this query to check all URLs are set:

```sql
SELECT name, image_url 
FROM public.cuisine_categories 
WHERE image_url = '' OR image_url IS NULL;
```

This should return 0 rows (all URLs should be filled).

### Step 6: Test in App

1. Restart your dev server: `npm run dev`
2. Go to homepage
3. Check category images load correctly
4. Check browser console for any errors

## 🗑️ Optional: Delete Local Files

Once everything works, you can delete the SVG files from `/public`:
- pizza.svg
- NorthIndian.svg
- chinese.svg
- deserts.svg
- chaap.svg
- multicuisine.svg
- waffles.svg
- coffee.svg
- QuickBites.svg

## 🆘 Troubleshooting

### Images not showing?
- Check browser console for 404 errors
- Verify bucket is **public** (Settings → Public bucket: ON)
- Verify URLs in database match exact file names in storage
- Check file names have correct capitalization

### Can't upload files?
- Make sure you're in the correct bucket: `cuisine-categories`
- Check you have proper permissions
- Try refreshing the Storage page

### URLs not working?
- Verify your project ref is correct
- Check the file exists in storage with exact same name
- Test the URL directly in browser

















