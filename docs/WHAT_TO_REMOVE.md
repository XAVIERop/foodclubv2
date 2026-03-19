# 🗑️ What to Remove After ImageKit Migration

## ✅ Safe to Remove Immediately

### 1. Upload Folder
```
imagekit_upload/
```
- **Action**: Delete entire folder
- **Reason**: Only used for uploading, no longer needed

### 2. Local Cafe Images (Move to Backup First)

These images are now on ImageKit and stored in the database. You can remove them, but **move to backup first**:

**Run the cleanup script:**
```bash
./scripts/cleanup_local_images.sh
```

This will:
- Create a backup folder with timestamp
- Move all cafe images to backup
- Remove `imagekit_upload/` folder
- Keep critical files (`fav.png`, `placeholder.svg`, `menu_hero.png`)

## ❌ DO NOT Remove (Still Used)

### Critical Files:
1. **`public/fav.png`** - PWA icon (used in manifest)
2. **`public/favicon.svg`** - Browser favicon
3. **`public/placeholder.svg`** - Fallback for broken images (used in 6+ components)
4. **`public/menu_hero.png`** - Default fallback image (used in `cafeImageHelper.ts`)

### Files Used via `getImageUrl()`:
- **`/menu_hero.png`** - Used as fallback in helper function
- **`/placeholder.svg`** - Used as error fallback
- **`/optimized_images/*.webp`** - Used in `HeroBannerSection.tsx` (check if uploaded to ImageKit first)

## 📋 Quick Cleanup Steps

### Option 1: Use the Script (Recommended)
```bash
./scripts/cleanup_local_images.sh
```

This will:
- ✅ Create timestamped backup
- ✅ Move cafe images to backup
- ✅ Remove upload folder
- ✅ Keep critical files

### Option 2: Manual Cleanup

1. **Remove upload folder:**
   ```bash
   rm -rf imagekit_upload/
   ```

2. **Create backup and move images:**
   ```bash
   mkdir backup_images
   mv public/*_card.* backup_images/ 2>/dev/null
   mv public/*_logo.* backup_images/ 2>/dev/null
   mv public/*_bb.* backup_images/ 2>/dev/null
   mv public/chatkara_offer.jpeg backup_images/ 2>/dev/null
   mv public/cookhouse_offer.jpeg backup_images/ 2>/dev/null
   mv public/pizz.png backup_images/ 2>/dev/null
   mv public/foc.png backup_images/ 2>/dev/null
   ```

3. **Test everything works**

4. **Delete backup after confirming:**
   ```bash
   rm -rf backup_images/
   ```

## ⚠️ Before Removing

1. ✅ **Verify ImageKit URLs work** - All images load correctly
2. ✅ **Check database** - All 29 cafes have `image_url` set
3. ✅ **Test the app** - Nothing breaks
4. ✅ **Keep backup** - Don't delete until confirmed

## 📊 What Gets Removed

### Images Moved to Backup (~40 files):
- All `*_card.*` images (cafe cards)
- All `*_logo.*` images (cafe logos)
- All `*_bb.*` images (banner images)
- Promotional images
- Other cafe-specific images

### Folders Removed:
- `imagekit_upload/` (upload staging folder)

### Files Kept:
- `fav.png` (PWA icon)
- `favicon.svg` (favicon)
- `placeholder.svg` (fallback)
- `menu_hero.png` (default fallback)
- `optimized_images/*` (if still used)

## 🧪 Testing After Cleanup

After moving images to backup, test:

1. **Homepage** - All cafe cards show images
2. **Menu Pages** - Header images load correctly
3. **Mobile Views** - Images display properly
4. **Browser Console** - No 404 errors for images
5. **Network Tab** - Images loading from `ik.imagekit.io`

If everything works, you can delete the backup folder.

## 📝 Summary

**Safe to remove:**
- ✅ `imagekit_upload/` folder
- ✅ Cafe card images (after backup)
- ✅ Cafe logo images (after backup)
- ✅ Banner images (after backup)

**Keep:**
- ❌ `fav.png`
- ❌ `favicon.svg`
- ❌ `placeholder.svg`
- ❌ `menu_hero.png`
- ❌ `optimized_images/` (if still used)



