# ImageKit Migration - Next Steps

## ✅ What's Done

1. **Images Uploaded to ImageKit** ✅
   - All 46 images copied to `imagekit_upload/` folder
   - Images uploaded to ImageKit

2. **Helper Function Created** ✅
   - Created `src/utils/cafeImageHelper.ts`
   - Provides `getCafeImage()` function with ImageKit support
   - Automatically handles ImageKit URLs and local paths

3. **One Component Updated** ✅
   - `EnhancedCafeCard.tsx` now uses the helper function

## 📋 What Needs to Be Done

### Step 1: Update Database with ImageKit URLs

Run the SQL script to update cafe images in the database:

```bash
# In Supabase Dashboard → SQL Editor
# Run: scripts/update_cafe_images_to_imagekit.sql
```

**Note**: You'll need to update the URLs in the script with your actual ImageKit URLs after upload.

### Step 2: Update Remaining Components

Update these components to use `getCafeImageHelper()` instead of hardcoded mappings:

1. **`src/components/ModernMenuLayout.tsx`**
   - Replace `getCafeHeaderImage()` function
   - Remove hardcoded `cafeImages` object

2. **`src/components/HorizontalCafeCard.tsx`**
   - Replace `getCafeImage()` function
   - Remove hardcoded `cafeImages` object

3. **`src/components/MobileCafeSlideList.tsx`**
   - Replace `getCafeImage()` function
   - Remove hardcoded `cafeImages` object

4. **`src/components/MobileFeaturedCafeCarousel.tsx`**
   - Replace `getCafeImage()` function
   - Remove hardcoded `cafeImages` object

5. **`src/components/SwiggyStyleHero.tsx`**
   - Replace `getCafeImage()` function
   - Remove hardcoded `cafeImages` object

6. **`src/components/HeroBannerSection.tsx`**
   - Check if it has hardcoded mappings
   - Update if needed

7. **`src/components/CafeIconGrid.tsx`**
   - Update logo image paths to use `getImageUrl()`

### Step 3: Update Other Image References

Update these files to use `getImageUrl()` for local paths:

- **`src/components/MobilePromotionalBanners.tsx`**
  - Update `backgroundImage` paths

- **Any other components** with hardcoded image paths

## 🔧 How to Update Components

### Pattern to Replace:

**Before:**
```typescript
const getCafeImage = () => {
  if (cafe.image_url) {
    return cafe.image_url;
  }
  
  const cafeImages: { [key: string]: string } = {
    'Chatkara': '/chatkara_card.png',
    // ... many more mappings
  };
  
  // ... matching logic
  return '/menu_hero.png';
};
```

**After:**
```typescript
import { getCafeImage as getCafeImageHelper } from '@/utils/cafeImageHelper';

const getCafeImage = () => {
  return getCafeImageHelper(cafe);
};
```

## 📝 Example: Updating ModernMenuLayout.tsx

Find this function (around line 166):
```typescript
const getCafeHeaderImage = () => {
  // First, try to use the database image_url if available
  if (cafe?.image_url) {
    return cafe.image_url;
  }
  
  // ... hardcoded mappings
};
```

Replace with:
```typescript
import { getCafeImage as getCafeImageHelper } from '@/utils/cafeImageHelper';

const getCafeHeaderImage = () => {
  return getCafeImageHelper(cafe);
};
```

## ✅ Verification Checklist

After updating:

- [ ] All components use `getCafeImageHelper()` or `getImageUrl()`
- [ ] No hardcoded image paths remain (except placeholder.svg)
- [ ] Database has ImageKit URLs in `cafes.image_url`
- [ ] All images load correctly from ImageKit
- [ ] Test on mobile and desktop
- [ ] Check browser console for 404 errors

## 🚀 Quick Start

1. **Update Database** (5 minutes)
   - Run SQL script with your ImageKit URLs

2. **Update Components** (30-60 minutes)
   - Replace hardcoded mappings with helper function
   - Test each component

3. **Test** (15 minutes)
   - Check all cafe images load
   - Verify ImageKit URLs work
   - Test on different devices

## 📞 Need Help?

If you want me to update all the components automatically, just let me know! I can do it in one go.



