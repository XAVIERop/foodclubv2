# 🐛 Bug Fix Checklist - MUJ Food Club

**Date:** January 2025  
**Status:** 🔴 In Progress  
**Testing Accounts:** MUJ Account (pulkit.229302047), Cafe Account, Gmail Account (maahi gmail)

---

## ✅ **Issue #1: Chatkara Banner Redirect** - FIXED

**Status:** ✅ **COMPLETED**

**Problem:**
- Clicking Chatkara banner redirects to "all cafes" instead of Chatkara
- Page lags and can't go back to home screen

**Solution:**
- Fixed banner click handler in `MobilePromotionalBanners.tsx`
- Added special handling for Chatkara, Cook House, Pizza Bakers, Punjabi Tadka
- Replaced `window.location.href` with React Router `navigate()` to prevent full page reloads
- Fixed missing `useNavigate()` hook in `ModernMenuLayout.tsx` for back button

**Files Changed:**
- `src/components/MobilePromotionalBanners.tsx`
- `src/components/HeroBannerSection.tsx`
- `src/components/ModernMenuLayout.tsx`

**Banner UUIDs:**
- Cook House: `48cabbce-6b24-4be6-8be6-f2f01f21752b`
- Pizza Bakers: `9fb950ad-fa96-495a-809f-d112d4933ede`
- Punjabi Tadka: `6097276a-f9c2-4a1e-b95d-eda66b3f6cc3`

---

## ✅ **Issue #2: Navigation Bar Overlap** - FIXED

**Status:** ✅ **COMPLETED**

**Problem:**
- Navigation bar (Home, All Cafe, Grabit) is overlapping with checkout page "Place Order" bar

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Added check in `BottomNavigation.tsx` to hide navigation bar on checkout page
- Navigation bar now returns `null` when `location.pathname.includes('/checkout')`
- This prevents overlap with the fixed bottom "Place Order" bar

**Files Changed:**
- `src/components/BottomNavigation.tsx`

---

## ✅ **Issue #3: Order Type Dropdown** - FIXED

**Status:** ✅ **COMPLETED**

**Problem:**
- Order type dropdown shows "Delivery" as main option which creates confusion
- Request: Remove dropdown

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Removed collapsible/dropdown behavior for order type selection on mobile
- Order type options (Delivery, Takeaway, Dine In) are now always visible
- Removed collapsible header button that showed only selected option
- Removed unused `isOrderTypeOpen` state
- Radio buttons are now always visible, making selection clearer

**Files Changed:**
- `src/pages/Checkout.tsx`

---

## ✅ **Issue #4: Cart Cross Button Not Working** - FIXED

**Status:** ✅ **COMPLETED**

**Problem:**
- After selecting items in cart, can't press the cross (X) button on cart bar at bottom of screen

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Increased touch target size to minimum 44x44px (mobile accessibility standard)
- Increased z-index from `z-[60]` to `z-[100]` to ensure button is above other elements
- Added `onTouchStart` handler with `stopPropagation()` for better touch handling
- Added `touchAction: 'manipulation'` style for better mobile touch response
- Added `active:` states for visual feedback
- Increased icon size from `w-4 h-4` to `w-5 h-5` for better visibility
- Added explicit `type="button"` to prevent form submission issues

**Files Changed:**
- `src/components/MobileFloatingCart.tsx`

---

## ✅ **Issue #5: Beverages No Photo in Slider** - FIXED

**Status:** ✅ **COMPLETED**

**Problem:**
- Beverages category has no photo in slider

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Removed Beverages category from the slider (as requested)
- Added filter in `CafeCategories.tsx` to exclude Beverages category
- Category is now hidden from the cuisine categories slider

**Files Changed:**
- `src/components/CafeCategories.tsx`

---

## ✅ **Issue #6: Slider Below Search Stops Sliding** - FIXED

**Status:** ✅ **COMPLETED**

**Problem:**
- Slider just below search bar stops sliding sometimes
- Needs restructuring or redesign

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Improved scrolling behavior in `CafeCategories.tsx`
- Added `-webkit-overflow-scrolling: touch` for better iOS scrolling
- Added `scrollBehavior: 'smooth'` for smooth scrolling
- Added `touchAction: 'pan-x'` to ensure horizontal touch scrolling works properly
- Enhanced CSS properties to prevent scroll blocking

**Files Changed:**
- `src/components/CafeCategories.tsx`

---

## ✅ **Issue #7: Banna Chowki - "Chaap e nawabi" in Veg** - NOT A BUG

**Status:** ✅ **CANCELLED - Working as Intended**

**Problem:**
- "Chaap e nawabi" is showing in veg category but should be non-veg

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Cafe:** Banna's Chowki

**Resolution:**
- User confirmed: "Chaap e nawabi" is correctly a veg item
- No fix needed - item is properly categorized
- Issue closed as "Not a bug"

---

## ✅ **Issue #8: Select Location Gap** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- When clicking "Select Location", there's a gap on top of screen showing cart items
- This creates a mismatch/visual issue

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Added body scroll prevention when modal is open (prevents background scrolling and gap visibility)
- Added safe area padding (`pt-safe`) to modal header for mobile status bar
- Ensured modal panel covers entire screen from absolute top (`top-0 h-full`)
- Added white background to header to prevent visual gaps
- Modal backdrop now properly covers all content including cart items

**Files Changed:**
- `src/components/AddressMapModal.tsx`

---

## ✅ **Issue #9: Featured This Week Slider Black Screen** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- "Featured this week" cafe slider shows black screen on sides
- Not static/fixed in screen properly

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Added white background to carousel container (`backgroundColor: 'white'` in inline style)
- Added extended background fill layer that extends 200% width to cover side areas where cards are visible
- Added white background to parent container in MobileLayout
- Added `overflow-hidden` to outer container to prevent visual issues
- Background layer positioned behind cards with `zIndex: -1` to ensure it's always visible

**Files Changed:**
- `src/components/MobileFeaturedCafeCarousel.tsx`
- `src/components/MobileLayout.tsx`

---

## ✅ **Issue #10: Grabit "Order Now" Banner Not Working** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- Main banner "Order Now" of Grabit isn't working

**Platform:** Mobile & Laptop

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Added special handling for Grabit in `handleBannerClick` function
- Added special handling for Grabit in `handleCtaClick` function
- Grabit banner now navigates to `/grabit` instead of `/menu/grabit`
- Handles multiple Grabit identifiers: 'grabit', '24', 'grocery' (case-insensitive)
- Added specific cases for `navigate_to_grabit` and `menu_grabit` actions

**Files Changed:**
- `src/components/HeroBannerSection.tsx`

---

## ✅ **Issue #11: Category Slider Filtering** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- Slider with Pizza/North Indian doesn't filter cafes well

**Platform:** Mobile & Laptop

**Account:** MUJ Account (pulkit.229302047), Gmail Account (maahi gmail)

**Solution:**
- Improved category filtering logic in `Cafes.tsx`
- Added case-insensitive matching for category names
- Added whitespace trimming to handle variations
- Added proper null/empty array handling
- Added debug logging to help identify filtering issues
- Filtering now properly checks if `cuisine_categories` array includes the selected category

**Files Changed:**
- `src/pages/Cafes.tsx`

---

## ✅ **Issue #12: Cart Visibility** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- If something is in cart, it's not visible throughout the page
- Only reflects when adding new item or on Grabit
- Request: Cart should be strictly visible below OR add new column for cart

**Platform:** Mobile

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Removed pathname restriction - cart now shows on all pages when items exist (not just menu/grabit pages)
- Cart is hidden only on checkout page (has its own payment bar) and table-order pages (have their own buttons)
- Updated navigation to work even if cafe is null (cart context handles it)
- Cart component uses reactive hooks from cart context, so it updates automatically when cart changes
- Cart is now visible throughout the app whenever there are items, providing consistent visibility

**Files Changed:**
- `src/components/MobileFloatingCart.tsx`

---

## ✅ **Issue #13: Add Punjabi Tadka and Munch Box to Beverages** - FIXED

**Status:** ✅ **FIXED** (SQL script ready - needs to be executed in database)

**Problem:**
- Need to add Punjabi Tadka and Munch Box cafes to Beverages category

**Platform:** Mobile & Laptop

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Created SQL script to add 'Beverages' to cuisine_categories for both cafes
- Punjabi Tadka: Added 'Beverages' to existing categories ['Pizza', 'North Indian', 'Chinese', 'Multi-Cuisine']
- Munch Box: Added 'Beverages' to existing categories ['Pizza', 'North Indian', 'Chinese', 'Fast Food', 'Multi-Cuisine']
- Script includes verification query to confirm the updates

**Files Created:**
- `scripts/add_beverages_to_punjabi_tadka_munch_box.sql`

**Action Required:**
- Execute the SQL script in Supabase SQL editor or database admin panel
- Verify that both cafes now appear when filtering by Beverages category

---

## ✅ **Issue #14: Food Club Logo Size (Not Signed In)** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- Food Club logo is too large when not signed in, looks odd

**Platform:** Laptop

**Account:** Not signed in

**Solution:**
- Reduced logo size for signed-out state on desktop from `h-10` (40px) to `h-7` (28px)
- Signed-in logo remains at `h-10` (40px) for consistency
- Mobile logo size remains unchanged at `h-8` (32px)
- Logo now has appropriate sizing based on authentication state

**Files Changed:**
- `src/components/Header.tsx`

---

## ✅ **Issue #15: Search Bar and Banner Merging** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- Search bar and banner are merging a little from top

**Platform:** Laptop

**Account:** MUJ Account (pulkit.229302047)

**Solution:**
- Increased margin-top on Hero Banner Section from `lg:mt-16` (64px) to `lg:mt-20` (80px) on desktop
- Added 16px additional spacing between search bar (in header) and banner
- Mobile spacing remains unchanged at `mt-14` (56px)
- Banner now has proper separation from the search bar on laptop view

**Files Changed:**
- `src/pages/Index.tsx`

---

## ✅ **Issue #16: Grabit Missing Photos** - FIXED

**Status:** ✅ **FIXED** (SQL script ready - needs to be executed in database)

**Problem:**
- No photo for Nimbooz in Grabit
- No photo for Mother Dairy Milkshake in Grabit

**Platform:** Laptop

**Account:** MUJ Account (pulkit.229302047)

**Cafe:** Grabit

**Solution:**
- Created SQL script to update image_url for Nimbooz and Mother Dairy Milkshake items
- Nimbooz: Uses ImageKit URL `https://ik.imagekit.io/foodclub/Grocery/Products/Nimbooz%20350ml.webp`
- Mother Dairy Milkshake: Uses ImageKit URL `https://ik.imagekit.io/foodclub/Grocery/mother%20dairy%20logo.webp`
- Script uses ILIKE pattern matching to find items with variations in naming (nimbooz/numbooz, etc.)
- Only updates items that currently have NULL, empty, or default `/menu_hero.png` image_url
- Includes verification query to confirm updates

**Files Created:**
- `scripts/add_images_nimbooz_mother_dairy_grabit.sql`

**Action Required:**
- Execute the SQL script in Supabase SQL editor or database admin panel
- Verify that images now display for Nimbooz and Mother Dairy Milkshake items in Grabit

---

## ✅ **Issue #17: Referral Dashboard Visibility** - FIXED

**Status:** ✅ **FIXED**

**Problem:**
- Profile dropdown has "Referral Dashboard" showing all referral codes of ex-team members
- Only visible for Pulkit, not for Maahi

**Platform:** Laptop

**Account:** MUJ Account (pulkit.229302047) - Only Pulkit sees this

**Solution:**
- Updated referral codes query to only fetch active codes (`is_active = true`)
- This filters out ex-team members' codes if they've been marked as inactive
- Dashboard now only shows active referral codes, hiding ex-team member codes
- Access control remains the same (only visible to Pulkit's email)
- **Note:** Ex-team members' codes should be marked as `is_active = false` in the database to fully hide them

**Files Changed:**
- `src/pages/AdminReferrals.tsx`

**Action Required (Database):**
- Mark ex-team members' referral codes as `is_active = false` in the `referral_codes` table if not already done

---

## ⏳ **Issue #18: Search Bar Visible When Signed Out** - PENDING

**Status:** ⏳ **PENDING**

**Problem:**
- When signed out on laptop (even when zoomed out max), search bar with dishes and cafe filter can be seen
- Order isn't getting placed but UI is still visible

**Platform:** Laptop

**Account:** Signed out

**Action Required:**
- [ ] Hide search bar when signed out
- [ ] Hide cafe filter when signed out
- [ ] Test signed-out state on laptop

---

## ⏳ **Issue #19: Cafe Dashboard Popup Out of Screen** - PENDING

**Status:** ⏳ **PENDING**

**Problem:**
- Cafe dashboard: when box is clicked in POS dashboard, popup opens out of screen (laptop)

**Platform:** Laptop

**Account:** Cafe Account

**Action Required:**
- [ ] Check POS dashboard popup component
- [ ] Fix popup positioning to fit within screen
- [ ] Test on laptop view

---

## ⏳ **Issue #20: Profile Text Overflow** - PENDING

**Status:** ⏳ **PENDING**

**Problem:**
- Profile - Café Dashboard text going out of screen
- Not fitting screen size (laptop and phone)

**Platform:** Laptop & Phone

**Account:** Cafe Account

**Action Required:**
- [ ] Check profile/dashboard text component
- [ ] Fix text overflow (truncate or adjust layout)
- [ ] Test on laptop and mobile

---

## ⏳ **Issue #21: Banner Visibility for Outside GHS** - PENDING

**Status:** ⏳ **PENDING**

**Problem:**
- Pizza Bakers and Punjabi Tadka banners are visible for outside GHS users
- When clicked, shows all 17 cafes for few seconds until refreshed

**Platform:** Mobile & Laptop

**Account:** Gmail Account (maahi gmail) - Outside GHS

**Action Required:**
- [ ] Check banner filtering by location scope
- [ ] Hide Pizza Bakers and Punjabi Tadka banners for outside GHS users
- [ ] OR fix click handler to work correctly for outside GHS
- [ ] Test with outside GHS account

---

## ⏳ **Issue #22: Call Option Not Working for Gmail** - PENDING

**Status:** ⏳ **PENDING**

**Problem:**
- Call option not working for Gmail ID

**Platform:** Mobile & Laptop

**Account:** Gmail Account (maahi gmail)

**Action Required:**
- [ ] Check call button functionality
- [ ] Verify phone number format for Gmail accounts
- [ ] Fix call handler
- [ ] Test with Gmail account

---

## ⏳ **Issue #23: Cart Persistence Across Accounts** - PENDING

**Status:** ⏳ **PENDING**

**Problem:**
- When adding items in Banna Chowki cart from Gmail account, then logging in with MUJ account, items from Gmail account appear in MUJ account cart

**Platform:** Mobile & Laptop

**Account:** Gmail Account → MUJ Account

**Cafe:** Banna's Chowki

**Action Required:**
- [ ] Check cart storage mechanism (localStorage vs user-specific)
- [ ] Ensure carts are separate per account
- [ ] Clear cart when switching accounts
- [ ] Test account switching with items in cart

---

## 📊 **Progress Summary**

- **Total Issues:** 23
- **Fixed:** 16 (Issue #1, Issue #2, Issue #3, Issue #4, Issue #5, Issue #6, Issue #8, Issue #9, Issue #10, Issue #11, Issue #12, Issue #13, Issue #14, Issue #15, Issue #16, Issue #17)
- **Not a Bug:** 1 (Issue #7)
- **Pending:** 6

---

## 🎯 **Next Steps**

1. ✅ **Issue #1** - COMPLETED
2. ✅ **Issue #2** - COMPLETED
3. ✅ **Issue #3** - COMPLETED
4. ✅ **Issue #4** - COMPLETED
5. ✅ **Issue #5** - COMPLETED
6. ✅ **Issue #6** - COMPLETED
7. ✅ **Issue #7** - NOT A BUG (Chaap is correctly veg)
8. ✅ **Issue #8** - COMPLETED
9. ✅ **Issue #9** - COMPLETED
10. ✅ **Issue #10** - COMPLETED
11. ✅ **Issue #11** - COMPLETED
12. ✅ **Issue #12** - COMPLETED
13. ✅ **Issue #13** - COMPLETED (SQL script ready)
14. ✅ **Issue #14** - COMPLETED
15. ✅ **Issue #15** - COMPLETED
16. ✅ **Issue #16** - COMPLETED (SQL script ready)
17. ✅ **Issue #17** - COMPLETED
18. ⏳ **Issue #18** - Search bar visible when signed out (Next to fix)
19. Continue fixing issues one by one

---

**Last Updated:** January 2025

