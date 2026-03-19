# 🖼️ Kissan Fresh Cafe Image Setup

## Image Source
Freepik: https://www.freepik.com/free-photo/grapes-strawberries-pineapple-kiwi-apricot-banana-whole-pineapple_3630863.htm

## Steps to Set Up

### Option 1: Download and Upload to ImageKit (Recommended)

1. **Download the Image from Freepik**
   - Visit the Freepik page
   - Click "Download" (you may need a Freepik account)
   - Save the image to your computer

2. **Upload to ImageKit**
   - Log in to your ImageKit dashboard
   - Navigate to the `Kissan Fresh` folder
   - Upload the image (name it something like `cafe_image.jpg` or `cafe_hero.jpg`)

3. **Get the ImageKit URL**
   - After upload, copy the ImageKit URL
   - It should look like: `https://ik.imagekit.io/foodclub/Kissan%20Fresh/cafe_image.jpg`

4. **Update the Database**
   ```sql
   -- Run: scripts/update_kissan_fresh_cafe_image.sql
   -- Replace the URL in the script with your actual ImageKit URL
   ```

### Option 2: Use Direct Image URL (If Available)

If you can get a direct image URL from Freepik:

1. **Get Direct URL**
   - Right-click on the image on Freepik
   - Select "Copy image address" or "Open image in new tab"
   - Copy the direct image URL

2. **Update Database**
   ```sql
   UPDATE public.cafes 
   SET 
       image_url = 'https://direct-freepik-url-here.jpg',
       updated_at = NOW()
   WHERE slug = 'kissanfresh';
   ```

### Option 3: Use ImageKit URL Transformation

If you already have the image in ImageKit or want to use a different path:

```sql
UPDATE public.cafes 
SET 
    image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/your-image-name.jpg',
    updated_at = NOW()
WHERE slug = 'kissanfresh';
```

## Verification

After updating, verify the image appears:

```sql
SELECT 
    name,
    image_url,
    updated_at
FROM public.cafes 
WHERE slug = 'kissanfresh';
```

## Notes

- ⚠️ **Freepik License**: Make sure you have the right license to use the image commercially
- ✅ **ImageKit**: Recommended to use ImageKit for better performance and CDN delivery
- 📐 **Image Size**: Recommended size: 1200x600px or similar aspect ratio for cafe hero images
- 🎨 **Format**: JPG or WebP format recommended for photos

