# 🐛 Testing Issues Summary - January 2025

**Last Updated:** January 2025  
**Status:** 🔴 In Progress

---

## ✅ **FIXED Issues**

### 1. ✅ Cart Persistence Issue - FIXED
**Problem:** Cart visible after logout/login with different account, or when not logged in  
**Status:** ✅ **FIXED**  
**Solution:** 
- Updated `useCart.tsx` to clear cart when user logs out, logs in, or switches accounts
- Cart now clears on logout, login, and account switch
- Cart hidden on auth page

### 2. ✅ Cook House Redirect Issue - FIXED
**Problem:** Cook House banner redirecting to Grabit instead of Cook House  
**Status:** ✅ **FIXED**  
**Solution:** 
- Added Cook House UUID check (`48cabbce-6b24-4be6-8be6-f2f01f21752b`) in `HeroBannerSection.tsx`
- Added name-based matching for Cook House in both `handleBannerClick` and `handleCtaClick`
- Cook House now correctly navigates to `/menu/48cabbce-6b24-4be6-8be6-f2f01f21752b`

### 3. ✅ POS Dashboard Popup - FIXED
**Problem:** When a box is clicked in POS dashboard, the popup opens out of screen (laptop)  
**Status:** ✅ **FIXED**  
**Solution:** 
- Updated popup positioning logic in `EnhancedOrderGrid.tsx`
- Added minimum top offset (100px) to account for header/navbar
- Improved vertical positioning when cards are near top/bottom of viewport

---

## 🔴 **PENDING Issues**

### 1. 🔴 Grabit "Order Now" Banner Not Working
**Platform:** Laptop (MUJ id) & Phone (MUJ id)  
**Problem:** Grabit main "Order Now" banner isn't working  
**Status:** 🔴 **PENDING** - Need to verify if fix is working  
**Files to Check:**
- `src/components/HeroBannerSection.tsx` (Issue #10 was supposedly fixed)
- `src/components/MobilePromotionalBanners.tsx`
- Check database banner `action` field for Grabit

**Action Required:**
- Verify banner `action` field in database
- Test banner click on both desktop and mobile
- Check if banner has correct `cafeId` or `action` value

---

### 2. 🔴 Cart X Button Not Working (Mobile)
**Platform:** Phone (MUJ id) & Phone (Gmail maahi)  
**Problem:** Can't press the cross (X) button on the cart bar at bottom of screen  
**Status:** 🔴 **PENDING** - Issue #4 was supposedly fixed but still reported  
**Files to Check:**
- `src/components/MobileFloatingCart.tsx`

**Action Required:**
- Check z-index conflicts
- Verify touch event handlers
- Test on actual mobile device
- Check if button is being covered by other elements

---

### 3. 🔴 No Photo for Nimbooz in Grabit
**Platform:** Laptop (MUJ id) & Phone (MUJ id)  
**Problem:** No photo for Nimbooz in Grabit  
**Status:** 🔴 **PENDING** - SQL script created (Issue #16) but may not be executed  
**Action Required:**
- Execute SQL script: `scripts/add_images_nimbooz_mother_dairy_grabit.sql`
- Verify image URL in database: `https://ik.imagekit.io/foodclub/Grocery/Products/Nimbooz%20350ml.webp?updatedAt=1762536581522`

---

### 4. 🔴 No Photo for Mother Dairy Milkshake in Grabit
**Platform:** Laptop (MUJ id) & Phone (MUJ id)  
**Problem:** No photo for Mother Dairy Milkshake in Grabit  
**Status:** 🔴 **PENDING** - SQL script created (Issue #16) but may not be executed  
**Action Required:**
- Execute SQL script: `scripts/add_images_nimbooz_mother_dairy_grabit.sql`
- Verify image URL in database: `https://ik.imagekit.io/foodclub/Grocery/mother%20dairy%20logo.webp?updatedAt=1763148228129`

---

### 5. 🔴 Chaap e Nawabi Category Issue
**Platform:** Laptop (MUJ id) & Phone (MUJ id)  
**Problem:** Chaap e nawabi is non veg yet it's in veg category - Banna Chowki  
**Status:** 🔴 **PENDING** - Issue #7 was marked as "Not a Bug" but user still reporting  
**Action Required:**
- Check database: `menu_items` table for "Chaap e nawabi"
- Verify `is_vegetarian` field value
- Update category if needed
- Check if item appears in correct category filter

---

### 6. 🔴 Banner Visibility for Outside GHS Users
**Platform:** Phone (Gmail maahi)  
**Problem:** Punjabi Tadka and Pizza Bakers banners visible to outside people of GHS  
**Status:** 🔴 **PENDING** - Issue #21  
**Action Required:**
- Check banner filtering logic for `location_scope` in database
- Verify banners have correct `location_scope` value ('ghs' vs 'off_campus')
- Check filtering logic in `MobilePromotionalBanners.tsx` and `HeroBannerSection.tsx`
- Test with Gmail/off-campus account

---

### 7. 🔴 Call Option Not Working for Gmail Users
**Platform:** Phone (Gmail maahi)  
**Problem:** Gmail/outside GHS user aren't able to use call option from home screen  
**Status:** 🔴 **PENDING** - Issue #22  
**Action Required:**
- Check call functionality for Gmail accounts
- Debug phone number handling/permissions
- Check if phone number is required/available for Gmail users
- Test with Gmail ID

---

### 8. 🔴 Pages Lagging on Back Navigation
**Platform:** Phone (MUJ id) & Phone (Gmail maahi)  
**Problem:** Pages are lagging a lot to go back  
**Status:** 🔴 **PENDING**  
**Action Required:**
- Check navigation performance
- Look for unnecessary re-renders
- Check if `window.location.href` is being used instead of `navigate()`
- Optimize component loading
- Check for memory leaks

---

## 📋 **Summary**

**Total Issues:** 11  
**Fixed:** 3 ✅  
**Pending:** 8 🔴

### Priority Order:
1. **HIGH PRIORITY:**
   - Cart persistence (FIXED ✅)
   - Cart X button (needs verification)
   - Grabit banner (needs verification)
   - Page lagging (affects UX)

2. **MEDIUM PRIORITY:**
   - Missing images (Nimbooz, Mother Dairy)
   - Banner visibility (GHS filtering)
   - Call option (Gmail users)

3. **LOW PRIORITY:**
   - Chaap e nawabi category (data issue)

---

## 🔧 **Next Steps**

1. **Test Fixed Issues:**
   - Verify cart clearing works on logout/login
   - Test Cook House banner redirect
   - Test POS dashboard popup positioning

2. **Fix Pending Issues:**
   - Execute SQL scripts for missing images
   - Debug cart X button touch handling
   - Verify Grabit banner action in database
   - Check banner location_scope filtering
   - Debug call option for Gmail users
   - Optimize page navigation performance

3. **Database Updates Needed:**
   - Update Nimbooz image URL
   - Update Mother Dairy Milkshake image URL
   - Verify Chaap e nawabi `is_vegetarian` field
   - Check banner `location_scope` values

---

## 📝 **Notes**

- Cart persistence fix should handle all cases: logout, login, account switch
- Cook House redirect fix added UUID and name-based matching
- POS popup fix added minimum top offset for desktop view
- Some issues may require database updates (images, categories)
- Some issues may require testing on actual devices (cart X button, call option)





