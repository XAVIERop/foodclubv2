# Building Circl with Cursor - Step-by-Step Plan

## 🎯 Overview

This document provides a **step-by-step approach** to build Circl using Cursor. Unlike Lovable (which generates entire apps), Cursor works best with **iterative, incremental development**.

---

## 🔄 Cursor vs Lovable Approach

### Lovable Approach
- Give one big prompt → Get entire app
- Good for: Quick prototypes, starting from scratch
- Less control over code structure

### Cursor Approach (Recommended for You)
- ✅ **Iterative development**: Build feature by feature
- ✅ **Full control**: You guide each step
- ✅ **Code review**: Review and refine as you go
- ✅ **Better integration**: Can build on existing codebase
- ✅ **Learning**: Understand the codebase as you build

---

## 📋 STEP-BY-STEP BUILD PLAN

### **Phase 1: Project Setup & Foundation** (Day 1)

#### Step 1.1: Initialize New Project or Use Existing
**Prompt for Cursor:**
```
Create a new Vite + React + TypeScript project called "circl" with:
- Vite as build tool
- React Router v6
- TanStack Query
- Tailwind CSS
- shadcn/ui components
- Supabase client setup

Use the same structure as MUJFOODCLUB but for a new Circl app.
```

#### Step 1.2: Setup Supabase
**Prompt for Cursor:**
```
Set up Supabase integration:
1. Create .env file with Supabase URL and anon key
2. Create src/integrations/supabase/client.ts
3. Create src/integrations/supabase/types.ts for TypeScript types
4. Test connection with a simple query
```

#### Step 1.3: Database Schema
**Prompt for Cursor:**
```
Create Supabase migration files for Circl database schema:

1. Core tables:
   - profiles (extends auth.users)
   - colleges
   - user_favorites
   - notifications

2. Food vertical:
   - cafes
   - menu_items

3. Stay vertical:
   - stay_listings
   - stay_inquiries

4. Travel vertical:
   - travel_listings
   - travel_bookings

Include proper foreign keys, indexes, and RLS policies.
Generate TypeScript types from the schema.
```

---

### **Phase 2: Authentication & Onboarding** (Day 1-2)

#### Step 2.1: Auth Setup
**Prompt for Cursor:**
```
Create authentication system using Supabase Auth:
1. Create src/hooks/useAuth.ts hook (similar to MUJFOODCLUB pattern)
2. Create src/contexts/AuthContext.tsx provider
3. Create src/pages/Auth.tsx with phone/email login
4. Add protected route wrapper component
```

#### Step 2.2: Onboarding Flow
**Prompt for Cursor:**
```
Create onboarding flow:
1. Create src/pages/Onboarding.tsx with multi-step form:
   - Step 1: Welcome screen
   - Step 2: College/campus selection (fetch from colleges table)
   - Step 3: Basic profile setup (name, avatar)
2. Store selected college in user profile
3. Redirect to home after completion
```

---

### **Phase 3: Home Dashboard** (Day 2)

#### Step 3.1: Home Layout
**Prompt for Cursor:**
```
Create the main home dashboard at src/pages/Index.tsx:
1. Header component with logo, search, notifications, profile
2. Hero section with "Welcome to Circl" message
3. Vertical cards grid showing:
   - Food card (icon, name, description)
   - Stay card (icon, name, description)
   - Travel card (icon, name, description)
   - Services card (placeholder)
4. Each card should navigate to respective vertical
5. Use shadcn/ui Card components
6. Mobile-first responsive design
```

#### Step 3.2: Navigation
**Prompt for Cursor:**
```
Create navigation components:
1. src/components/Header.tsx - Fixed header with search, notifications, profile
2. src/components/BottomNavigation.tsx - Mobile bottom nav with:
   - Home icon
   - Search icon
   - Saved icon
   - Profile icon
3. Use lucide-react icons
4. Make it sticky/fixed
```

---

### **Phase 4: Food Vertical** (Day 3)

#### Step 4.1: Food List Page
**Prompt for Cursor:**
```
Create Food vertical:
1. Create src/modules/food/pages/FoodList.tsx
2. Fetch cafes from Supabase filtered by user's college
3. Display in card grid:
   - Cafe image
   - Name
   - Cuisine type
   - Rating (if available)
   - Distance (placeholder for now)
4. Add route /food to App.tsx
5. Use TanStack Query for data fetching
6. Add loading and error states
```

#### Step 4.2: Food Detail Page
**Prompt for Cursor:**
```
Create cafe detail page:
1. Create src/modules/food/pages/CafeDetail.tsx
2. Route: /food/cafes/:id
3. Show:
   - Cafe images
   - Name, description
   - Menu items (fetch from menu_items table)
   - CTA buttons: "Order Now" and "View Menu"
4. Use shadcn/ui components
5. Add "Save" button (heart icon) to save to favorites
```

---

### **Phase 5: Stay Vertical** (Day 4)

#### Step 5.1: Stay List Page
**Prompt for Cursor:**
```
Create Stay vertical:
1. Create src/modules/stay/pages/StayList.tsx
2. Fetch stay_listings from Supabase filtered by college
3. Display in card grid:
   - Listing images (first image from array)
   - Title
   - Type (hostel, PG, flat, etc.)
   - Price range
   - Distance
4. Add filters:
   - Type dropdown (hostel, PG, flat, hotel)
   - Price range slider
5. Add route /stay to App.tsx
```

#### Step 5.2: Stay Detail Page
**Prompt for Cursor:**
```
Create stay listing detail page:
1. Create src/modules/stay/pages/StayDetail.tsx
2. Route: /stay/listings/:id
3. Show:
   - Image gallery (all images from array)
   - Title, description
   - Amenities list
   - Price range
   - Location/address
   - CTA: "Send Inquiry" button
4. Inquiry form (modal/sheet) to submit inquiry
5. Save to stay_inquiries table
```

---

### **Phase 6: Travel Vertical** (Day 5)

#### Step 6.1: Travel List Page
**Prompt for Cursor:**
```
Create Travel vertical:
1. Create src/modules/travel/pages/TravelList.tsx
2. Fetch travel_listings from Supabase
3. Display in card grid:
   - Trip image
   - Destination name
   - Duration
   - Price
4. Add route /travel to App.tsx
```

#### Step 6.2: Travel Detail Page
**Prompt for Cursor:**
```
Create travel detail page:
1. Create src/modules/travel/pages/TravelDetail.tsx
2. Route: /travel/trips/:id
3. Show:
   - Trip image
   - Destination, description
   - Itinerary (list)
   - Price
   - CTA: "Book Trip" button
4. Booking form (simple) to create travel_booking
```

---

### **Phase 7: Search & Filters** (Day 6)

#### Step 7.1: Global Search
**Prompt for Cursor:**
```
Create global search functionality:
1. Create src/components/SearchBar.tsx component
2. Add to Header
3. Create src/pages/SearchResults.tsx
4. Search across:
   - Cafes (food)
   - Stay listings
   - Travel listings
5. Show results grouped by vertical
6. Use Supabase full-text search or simple LIKE queries
```

#### Step 7.2: Filter Components
**Prompt for Cursor:**
```
Create reusable filter components:
1. Create src/modules/shared/components/FilterPanel.tsx
2. Include:
   - Category/type selector (shadcn Select)
   - Price range slider (shadcn Slider)
   - Distance filter
3. Make it reusable for all verticals
4. Use URL params to persist filters
```

---

### **Phase 8: Saved/Favorites** (Day 6)

#### Step 8.1: Save Functionality
**Prompt for Cursor:**
```
Implement save/favorite functionality:
1. Create src/hooks/useFavorites.ts hook
2. Add heart icon to all listing cards
3. Save to user_favorites table:
   - user_id
   - item_type ('food', 'stay', 'travel')
   - item_id
4. Toggle save/unsave
5. Show saved state with filled heart icon
```

#### Step 8.2: Saved Items Page
**Prompt for Cursor:**
```
Create saved items page:
1. Create src/pages/Saved.tsx
2. Fetch user's favorites from user_favorites table
3. Group by vertical (Food, Stay, Travel)
4. Display saved items in cards
5. Allow unsaving
6. Add route /saved
7. Add to bottom navigation
```

---

### **Phase 9: User Profile** (Day 7)

#### Step 9.1: Profile Page
**Prompt for Cursor:**
```
Create user profile page:
1. Create src/pages/Profile.tsx
2. Display:
   - Profile picture (avatar)
   - Name, email, phone
   - Selected college
   - Edit button
3. Show saved items count
4. Basic settings
5. Add route /profile
```

---

### **Phase 10: Notifications** (Day 7)

#### Step 10.1: Notification System
**Prompt for Cursor:**
```
Create notification system:
1. Create src/hooks/useNotifications.ts hook
2. Fetch from notifications table
3. Create src/components/NotificationCenter.tsx (sheet/modal)
4. Add bell icon to Header with badge count
5. Show unread count
6. Mark as read functionality
7. Use Supabase Realtime or polling
```

---

### **Phase 11: Admin Structure** (Day 8)

#### Step 11.1: Admin Routes
**Prompt for Cursor:**
```
Create admin structure:
1. Create src/pages/admin/AdminDashboard.tsx
2. Create admin routes:
   - /admin/food (manage cafes)
   - /admin/stay (manage listings)
   - /admin/travel (manage trips)
3. Add role check (use Supabase RLS or user metadata)
4. Create forms to add/edit:
   - Cafes and menu items
   - Stay listings
   - Travel listings
5. Use react-hook-form with shadcn form components
```

---

## 🎨 DESIGN IMPLEMENTATION

### Step: Apply Design System
**Prompt for Cursor:**
```
Apply design system to all components:
1. Use orange/amber as primary color (like Food Club)
2. Ensure all cards use consistent styling
3. Add proper spacing (Tailwind spacing scale)
4. Use lucide-react icons consistently
5. Add loading skeletons for all list pages
6. Add empty states with friendly messages
7. Ensure mobile-first responsive design
8. Test on mobile viewport (375px width)
```

---

## 🚀 HOW TO USE THIS WITH CURSOR

### Method 1: Step-by-Step (Recommended)
1. **Start with Phase 1** - Copy Step 1.1 prompt to Cursor
2. **Review generated code** - Make sure it matches your patterns
3. **Move to next step** - Copy Step 1.2, etc.
4. **Iterate** - Refine as you go

### Method 2: Feature-by-Feature
1. Pick a feature (e.g., "Food Vertical")
2. Copy all related steps
3. Ask Cursor to implement the entire feature
4. Review and refine

### Method 3: Big Picture First
1. Copy the entire prompt from LOVABLE_CIRCL_PROMPT.md
2. Ask Cursor: "Build this app following the specifications"
3. Cursor will generate the structure
4. Then refine feature by feature

---

## 💡 CURSOR TIPS

### Effective Prompts for Cursor:
- ✅ **Be specific**: "Create a React component that..."
- ✅ **Reference existing code**: "Similar to how Header.tsx works in MUJFOODCLUB..."
- ✅ **Ask for patterns**: "Use the same Context Provider pattern as AuthProvider"
- ✅ **Request TypeScript**: "Create TypeScript interfaces for..."
- ✅ **Ask for error handling**: "Include error boundaries and loading states"

### Example Good Prompts:
```
Create a FoodList component similar to the Cafes page in MUJFOODCLUB, but:
- Fetch from cafes table filtered by user's college
- Display in card grid using shadcn Card component
- Use TanStack Query for data fetching
- Include loading skeleton and error state
- Make it mobile-first responsive
```

---

## 📝 CHECKLIST FOR EACH PHASE

After each phase, verify:
- [ ] Code compiles without errors
- [ ] TypeScript types are correct
- [ ] Routes work correctly
- [ ] Mobile responsive
- [ ] Loading states work
- [ ] Error handling in place
- [ ] Matches design guidelines
- [ ] Follows existing code patterns

---

## 🔄 INTEGRATION WITH EXISTING CODEBASE

If building in the same repo as MUJFOODCLUB:

**Prompt for Cursor:**
```
I want to add Circl as a new app in this monorepo. Create:
1. New folder structure: src-circl/ (or separate app folder)
2. Share common components from src/components/shared/
3. Use same Supabase instance but different schema/tables
4. Keep Food Club app working independently
5. Both apps can share: auth, utilities, UI components
```

---

## ✅ FINAL STEPS

### Testing
**Prompt for Cursor:**
```
Create a testing checklist:
1. Test all routes work
2. Test authentication flow
3. Test saving favorites
4. Test search functionality
5. Test filters
6. Test on mobile viewport
7. Test admin features
8. Verify all TypeScript types
```

### Deployment Prep
**Prompt for Cursor:**
```
Prepare for deployment:
1. Add environment variables documentation
2. Create build scripts
3. Add error tracking (optional)
4. Optimize images
5. Add meta tags for SEO
6. Create README with setup instructions
```

---

## 🎯 SUCCESS METRICS

After completing all phases, you should have:
- ✅ Working authentication
- ✅ Home dashboard with vertical cards
- ✅ All 3 verticals (Food, Stay, Travel) functional
- ✅ Search and filters working
- ✅ Saved items working
- ✅ User profile
- ✅ Basic notifications
- ✅ Admin structure
- ✅ Mobile-responsive design
- ✅ Clean, modern UI

---

**Start with Phase 1, Step 1.1 and work through incrementally. Cursor works best when you build iteratively and review code as you go!** 🚀









