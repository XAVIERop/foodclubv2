# 📋 Complete List of Images to Upload to ImageKit

**Total: 56 unique images** (excluding placeholder.svg)

---

## 🎯 Critical Images (Must Upload)

These are actively used in the codebase and need to be uploaded first.

### 📁 Root Level Images (51 images)

#### 🏪 Cafe Card Images (15 images)
Used in: `EnhancedCafeCard.tsx`, `ModernMenuLayout.tsx`, `MobileCafeSlideList.tsx`, `HorizontalCafeCard.tsx`

- `/chatkara_card.png`
- `/china_card.png`
- `/cookhouse_card.png`
- `/devsweets_card.png`
- `/dialog_card.jpg`
- `/foodcourt_card.jpg`
- `/havmor_card.jpg`
- `/italainoven_card.jpg` ⚠️ (Note: typo in filename - "italain" instead of "italian")
- `/letsgolive_card.jpg`
- `/minimeals_card.png`
- `/minimeals_cardhome.png`
- `/munchbox_card.png`
- `/punjabitadka_card.jpg`
- `/stardom_card.webp`
- `/tasteofindia_card.jpg`
- `/teatradition_card.jpeg`
- `/thewaffleco.png`
- `/wafflefitnfresh_card.jpeg`

#### 🏷️ Cafe Logo Images (20 images)
Used in: `CafeIconGrid.tsx`, various cafe card components

- `/chatkara_logo.jpg`
- `/chinatown_logo.png`
- `/cookhouse_logo.jpg`
- `/crazychef_logo.png`
- `/dev_logo.png`
- `/dialog_logo.JPG`
- `/foodcourt_logo.png`
- `/havmor_logo.png`
- `/italianoven_logo.png`
- `/letsgo_logo.png`
- `/minimeals_logo.png`
- `/munchbox_logo.png`
- `/punjabitadka_logo.png`
- `/soyachaap_logo.png`
- `/stardom_logo.jpg`
- `/tasteofind_logo.jpeg`
- `/teatradition_logo.png`
- `/thekitchencurry_logo.png`
- `/wafflefit&fresh_logo.png` ⚠️ (Note: "&" in filename)
- `/zaika_logo.png`
- `/zerodegreecafe_logo.jpg`

#### 🎨 Hero/Banner Images (4 images)
Used in: `ModernMenuLayout.tsx`, `HeroBannerSection.tsx`, `SwiggyStyleHero.tsx`

- `/chatkara_bb.png`
- `/cookhouse_bb.png`
- `/minimeals_bb.png`
- `/menu_hero.png` ⚠️ **Critical** - Default menu background

#### 🎁 Promotional Images (3 images)
Used in: `MobilePromotionalBanners.tsx`

- `/chatkara_offer.jpeg`
- `/cookhouse_offer.jpeg`
- `/promo-fitness.jpg`
- `/promo-new.jpg`
- `/promo-weekend.jpg`

#### 🍕 Other Images (6 images)

- `/foc.png` ⚠️ **Used in Header** - Food Court logo (rider-app)
- `/pizz.png` - Pizza Bakers logo/card
- `/img.png` - Generic image
- `/china_card.png` - China Town card (already listed above, but also used separately)

### 📁 Optimized Images Directory (4 images)
Used in: `HeroBannerSection.tsx` with `getImageUrl()` - these are already using ImageKit utility!

- `/optimized_images/chatkara_bb.webp`
- `/optimized_images/cookhouse_bb.webp`
- `/optimized_images/minimeals_bb.webp`
- `/optimized_images/minimeals_bbb.png`

---

## 📝 Notes

### ⚠️ Special Cases

1. **`/placeholder.svg`** - ❌ **DO NOT UPLOAD** - This is a fallback image, keep it local
2. **`/foc.png`** - ✅ **ADDED TO LIST** - Used in `rider-app/src/components/Header.tsx` (already uploaded to ImageKit according to backup)
3. **Category Icons** - The script didn't detect SVG category icons (`/NorthIndian.svg`, `/chaap.svg`, etc.) but they might be used. Check if these need uploading.

### 🔍 Images Found in Public Folder But Not in Code

These exist in `/public/` but aren't referenced in code (might be unused or future use):

- `authenticindian.png`
- `chaap_homebanner.png`
- `chinesedelight.png`
- `cookhouse_banner.jpg`
- `fcc.svg`
- `fclog.jpeg`
- `fodcourt_bb.png`
- `foodcourt.png`
- `image copy.png`
- `image.png`
- `pizzabakers_logo.jpg`
- `pizzalover.png`
- `soyachaap_card.png`
- `tasteofindia_logo.png`
- `thegarrisonco_card.jpeg`

**Action**: Review if these are needed, otherwise skip.

---

## 📤 Upload Instructions

### Step 1: Organize in ImageKit

Create this folder structure in ImageKit:

```
/foodclub/
  /Cafe/
    /Chatkara/
      chatkara_card.png
      chatkara_logo.jpg
      chatkara_bb.png
      chatkara_offer.jpeg
    /Cook House/
      cookhouse_card.png
      cookhouse_logo.jpg
      cookhouse_bb.png
      cookhouse_offer.jpeg
    /[Other Cafes]/
      [respective images]
  /Menu/
    menu_hero.png
  /Promo/
    promo-fitness.jpg
    promo-new.jpg
    promo-weekend.jpg
  /optimized_images/
    chatkara_bb.webp
    cookhouse_bb.webp
    minimeals_bb.webp
    minimeals_bbb.png
  /Other/
    pizz.png
    img.png
```

### Step 2: Upload Process

1. Go to [ImageKit Dashboard](https://imagekit.io/dashboard)
2. Navigate to **Media Library**
3. Create folders as shown above
4. Upload images maintaining the exact folder structure
5. **Important**: Keep the same filenames (case-sensitive)

### Step 3: Verify URLs

After uploading, ImageKit URLs should look like:
- `https://ik.imagekit.io/foodclub/Cafe/Chatkara/chatkara_card.png`
- `https://ik.imagekit.io/foodclub/Menu/menu_hero.png`

---

## ✅ Upload Checklist

### Priority 1: Critical Cafe Images (35 images)
- [ ] All cafe card images (15)
- [ ] All cafe logo images (20)

### Priority 2: Hero/Banner Images (4 images)
- [ ] Hero banner images (3)
- [ ] Menu hero image (1) ⚠️ **Critical**

### Priority 3: Promotional Images (5 images)
- [ ] Promo images (5)

### Priority 4: Optimized Images (4 images)
- [ ] Optimized banner images (4)

### Priority 5: Other Images (2 images)
- [ ] Other images (2)

---

## 🔄 After Upload

1. **Update Database** - Store ImageKit URLs in `cafes.image_url` and `menu_items.image_url`
2. **Update Code** - Replace hardcoded paths with `getImageUrl()` calls
3. **Test** - Verify all images load correctly
4. **Cleanup** - Optionally remove from `/public/` folder (keep as backup)

---

## 📊 Summary

| Category | Count | Priority |
|----------|-------|----------|
| Cafe Cards | 15 | 🔴 High |
| Cafe Logos | 20 | 🔴 High |
| Hero/Banners | 4 | 🔴 High |
| Promotional | 5 | 🟡 Medium |
| Optimized | 4 | 🟡 Medium |
| Other | 3 | 🟢 Low |
| **Total** | **56** | |

---

**Generated**: $(date)
**Script**: `scripts/extract_image_paths.js`

