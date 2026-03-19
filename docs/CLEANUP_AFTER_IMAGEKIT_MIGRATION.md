# 🧹 Cleanup After ImageKit Migration

## ✅ Safe to Remove

### 1. Upload Folder (Safe to Delete)
```
imagekit_upload/
```
- **Status**: ✅ Safe to delete
- **Reason**: This was only for uploading images to ImageKit
- **Action**: Delete the entire folder

### 2. Local Cafe Images (Optional - Keep as Backup)
These images are now on ImageKit and in the database, but you might want to keep them as backup:

**Cafe Card Images** (can remove):
- `public/chatkara_card.png`
- `public/cookhouse_card.png`
- `public/dialog_card.jpg`
- `public/foodcourt_card.jpg`
- `public/havmor_card.jpg`
- `public/letsgolive_card.jpg`
- `public/minimeals_cardhome.png`
- `public/munchbox_card.png`
- `public/punjabitadka_card.jpg`
- `public/stardom_card.webp`
- `public/tasteofindia_card.jpg`
- `public/teatradition_card.jpeg`
- `public/thewaffleco.png`
- `public/wafflefitnfresh_card.jpeg`
- `public/china_card.png`

**Cafe Logo Images** (can remove):
- `public/chatkara_logo.jpg`
- `public/chinatown_logo.png`
- `public/cookhouse_logo.jpg`
- `public/crazychef_logo.png`
- `public/dev_logo.png`
- `public/dialog_logo.JPG`
- `public/foodcourt_logo.png`
- `public/havmor_logo.png`
- `public/italianoven_logo.png`
- `public/letsgo_logo.png`
- `public/minimeals_logo.png`
- `public/munchbox_logo.png`
- `public/punjabitadka_logo.png`
- `public/soyachaap_logo.png`
- `public/stardom_logo.jpg`
- `public/tasteofind_logo.jpeg`
- `public/teatradition_logo.png`
- `public/thekitchencurry_logo.png`
- `public/wafflefit&fresh_logo.png`
- `public/zaika_logo.png`
- `public/zerodegreecafe_logo.jpg`

**Banner Images** (can remove):
- `public/chatkara_bb.png`
- `public/cookhouse_bb.png`
- `public/minimeals_bb.png`

**Promotional Images** (can remove if not used):
- `public/chatkara_offer.jpeg`
- `public/cookhouse_offer.jpeg`

**Other Images** (can remove):
- `public/pizz.png`
- `public/foc.png` (if uploaded to ImageKit)

### 3. Optimized Images Folder (Can Remove)
```
public/optimized_images/
```
- **Status**: ⚠️ Check first - Used in `HeroBannerSection.tsx`
- **Action**: Only remove if you've uploaded these to ImageKit and updated the code

## ❌ Keep These (Still Used)

### Critical Files (DO NOT DELETE):
1. **`public/fav.png`** - PWA icon, used in manifest
2. **`public/favicon.svg`** - Favicon
3. **`public/placeholder.svg`** - Fallback image for broken images
4. **`public/menu_hero.png`** - Default fallback image (used in `cafeImageHelper.ts`)

### Files Used via `getImageUrl()`:
- `/menu_hero.png` - Used as fallback in helper function
- `/placeholder.svg` - Used as fallback for errors
- `/optimized_images/*.webp` - Used in `HeroBannerSection.tsx` (check if uploaded to ImageKit)

## 📋 Cleanup Script

I'll create a script to help you clean up safely.

## ⚠️ Before Removing

1. **Verify ImageKit URLs work** - Test that all images load from ImageKit
2. **Check database** - Ensure all cafes have `image_url` set
3. **Test the app** - Make sure nothing breaks
4. **Keep backup** - Consider keeping images in a backup folder first

## 🚀 Recommended Approach

### Phase 1: Remove Upload Folder (Safe)
```bash
rm -rf imagekit_upload/
```

### Phase 2: Move Images to Backup (Safe)
```bash
mkdir -p backup_images
mv public/*_card.* backup_images/ 2>/dev/null
mv public/*_logo.* backup_images/ 2>/dev/null
mv public/*_bb.* backup_images/ 2>/dev/null
```

### Phase 3: Test Everything
- Test all cafe images load
- Test menu pages
- Test mobile views
- Check browser console for 404s

### Phase 4: Delete Backup (After Confirmation)
Only after confirming everything works:
```bash
rm -rf backup_images/
```



