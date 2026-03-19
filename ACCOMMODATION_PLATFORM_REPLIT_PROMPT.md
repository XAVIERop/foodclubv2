🔮 MASTER PROMPT FOR REPLIT AI

(Paste everything below as-is)

🧠 PROJECT OVERVIEW

Build a modern accommodation discovery & booking platform similar to Magicbricks + Airbnb, focused on student-heavy and urban areas.

The platform must:

- Work as a standalone web platform
- Also work as a module inside the Circl app (like foodclub)
- Be mobile-first, extremely modern, clean, and fast
- Be designed for India-first, but globally scalable

This platform will list:

- Hostels
- PGs
- Flats / Shared Apartments
- Airbnb-style short stays
- Hotels

Nearby universities, campuses, tech parks, and hubs.

🏗️ TECH STACK (MANDATORY)

Use the following stack to align with existing Circl architecture:

Frontend: React + TypeScript + Vite (NOT Next.js)
- This ensures compatibility with Circl app integration
- Use React Router for routing (can be prefixed for Circl)

Styling: Tailwind CSS + shadcn/ui
- Same as Foodclub for consistency

Backend: Supabase (PostgreSQL + Edge Functions)
- Use Supabase instead of separate Node.js/Express
- This aligns with Foodclub architecture
- Supabase provides: Auth, Database, Storage, Realtime

Database: PostgreSQL (via Supabase)
- Use Supabase client library
- Supabase provides built-in auth, RLS (Row Level Security), realtime

Auth: Supabase Auth (Email + Google)
- Can integrate with Circl's auth later
- Use Supabase Auth for MVP

Maps: Google Maps API (or Mapbox if better UX)
- Same as Foodclub

Deployment-ready: Vercel-compatible (or Netlify)
- But also ensure it works in Capacitor for mobile apps

Code must be:
- Clean
- Modular
- Well-commented
- Easy to extend later

🎯 CORE USERS

- Students / Rent Seekers
- Property Owners / Hostel Managers
- Admins (Circl internal team)

🚀 MVP FEATURES (PRIORITY ORDER)

MUST HAVE (Core MVP):

1. 🔍 Advanced Property Listing & Discovery
   - List properties with:
     * Type (Hostel / PG / Flat / Airbnb / Hotel)
     * Location (area + map pin)
     * Price (monthly / daily)
     * Gender preference (boys / girls / co-ed)
     * Furnishing (furnished / semi / unfurnished)
   - Grid + map view toggle

2. 🏠 Property Detail Page (Very Premium)
   - Each listing page must have:
     * Image carousel (high quality)
     * Key highlights (icons)
     * Rent & security breakdown
     * House rules
     * Nearby landmarks
     * Map embed
     * Contact CTA

3. 🛂 Authentication System
   - Email + Google login (via Supabase Auth)
   - Separate role-based access:
     * User
     * Owner
     * Admin

4. 👤 Owner Dashboard
   - Owners can:
     * Add new property
     * Upload photos
     * Edit price & availability
     * View enquiries
     * Toggle active/inactive listing

5. 📞 Contact / Enquiry System (MVP Booking Flow)
   - "Contact Owner" CTA
   - Simple enquiry form
   - Owner receives email notification
   - (No payment gateway for MVP)

6. 📱 Mobile-First UI (CRITICAL)
   - App-like UI
   - Sticky bottom CTAs
   - Smooth animations
   - Skeleton loaders

SHOULD HAVE (Important but can be simplified):

7. 🧠 Smart Filters
   - Price range slider
   - Property type
   - Food included (yes/no)
   - AC / WiFi / Laundry
   - Room type (single / double / shared)
   - Availability status

8. ❤️ Wishlist / Save Properties
   - Logged-in users can save properties
   - View saved list later
   - Data stored per user

9. 🗺️ Interactive Map-Based Search
   - Google Maps with live pins
   - Auto-refresh results on map move
   - Distance from university/campus shown

10. 🛠️ Admin Panel
    - Admin can:
      * Approve/reject listings
      * Feature / highlight properties
      * Remove spam listings
      * View basic analytics (counts)

NICE TO HAVE (If time allows):

11. 🌐 SEO-Friendly Pages
    - City-based pages: /stay-in/jaipur
    - Area-based pages: /stay-near/muj
    - Server-side rendering for SEO

12. 🎨 Modern Design System
    - Minimalist Airbnb-like design
    - Rounded cards
    - Soft shadows
    - Large imagery
    - Dark mode support (bonus)

✨ BONUS (If Time Allows)

- Recently viewed properties
- Similar listings suggestions
- Featured badges (Verified / Popular)
- Distance-based sorting
- Dummy reviews (MVP-ready)

🧩 CIRCL INTEGRATION REQUIREMENT (CRITICAL)

This platform must be designed to work in TWO modes:

A. STANDALONE MODE:
   - Works as independent web app
   - Has its own branding
   - Can be deployed separately
   - Has its own domain
   - Uses its own Supabase auth

B. CIRCL MODULE MODE:
   - Can be embedded inside Circl app (like foodclub)
   - Shares authentication with Circl (when integrated)
   - Uses Circl's shared services (if available):
     * User profiles
     * Payment/wallet system
     * Notifications
     * Location services
   - Must be modular/importable
   - Should use environment variables to detect mode:
     * VITE_APP_MODE=standalone OR VITE_APP_MODE=circl
   - When in Circl mode, should integrate with Circl navigation

ARCHITECTURE REQUIREMENTS:

- Design code structure to be modular from day 1
- Create a "module wrapper" that can be imported by Circl app
- Keep business logic separate from routing/navigation
- Use dependency injection for shared services (auth, payments)
- Design API layer to work with or without Circl core
- Ensure routes can be prefixed (e.g., /stay vs /circl/stay)

EXAMPLE STRUCTURE:
```
src/
├── modules/
│   ├── accommodation/        # Core accommodation logic
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── shared/               # Shared utilities
│   └── circl-integration/    # Circl-specific adapters (optional for MVP)
├── App.tsx                   # Main app (standalone mode)
├── Module.tsx                # Module export (Circl mode)
└── main.tsx                  # Entry point
```

✅ CIRCL INTEGRATION CHECKLIST

Ensure the following for easy Circl integration:

- [ ] Code is modular (can be imported as a module)
- [ ] Auth can be swapped (use dependency injection or env vars)
- [ ] Routes can be prefixed
- [ ] No hardcoded user/auth assumptions
- [ ] API calls are abstracted (can use Circl's API layer later)
- [ ] Navigation is abstracted (can use Circl's router later)
- [ ] Environment variables for mode detection
- [ ] Shared services are injectable

🔐 DATA MODELS (MUST DEFINE)

Create Supabase tables for:

- User (if standalone) OR use Circl's user system
- Property
- PropertyImages
- Enquiries
- SavedProperties

IMPORTANT FOR CIRCL INTEGRATION:

- Design tables to work with or without Circl's user system
- Use user_id that can reference either:
  * Standalone: Supabase auth.users table
  * Circl mode: Circl's shared users table (future)
- Consider using schema organization:
  * Keep accommodation-related tables together
  * Use clear naming conventions
  * This allows multiple verticals in same database

EXAMPLE TABLES:

```sql
-- Properties table
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT,
  property_type TEXT, -- 'hostel', 'pg', 'flat', 'airbnb', 'hotel'
  price_monthly DECIMAL,
  price_daily DECIMAL,
  location TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  gender_preference TEXT, -- 'boys', 'girls', 'co-ed'
  furnishing TEXT, -- 'furnished', 'semi', 'unfurnished'
  amenities JSONB, -- {ac: true, wifi: true, laundry: true, food: true}
  room_type TEXT, -- 'single', 'double', 'shared'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Property Images table
CREATE TABLE property_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enquiries table
CREATE TABLE enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id),
  user_id UUID REFERENCES auth.users(id),
  message TEXT,
  phone_number TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'contacted', 'closed'
  created_at TIMESTAMP DEFAULT NOW()
);

-- Saved Properties table
CREATE TABLE saved_properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);
```

Ensure relations are clean and extensible.

📱 MOBILE APP READINESS

Design the codebase to be:

- Capacitor-ready (like Foodclub)
- Can be wrapped into native iOS/Android apps
- Ensure all features work in mobile browsers
- Test responsive design thoroughly
- Consider mobile-specific features:
  * Location permissions
  * Camera for property photos
  * Push notifications (via Supabase)

🧪 SAMPLE DATA

Seed database with:

- At least 10 dummy properties
- Multiple property types (Hostel, PG, Flat, Airbnb, Hotel)
- Multiple locations (focus on student-heavy areas):
  * Near universities (like MUJ - Manipal University Jaipur)
  * Tech parks
  * Urban hubs
- Include realistic pricing (₹2000-₹15000/month range)
- Add sample images (use placeholder service like Unsplash)
- Include both active and inactive listings
- Add sample enquiries and saved properties

🧾 OUTPUT EXPECTATIONS

When done, provide:

- Running web app (standalone mode)
- Clean repo structure
- README explaining:
  * How to run in standalone mode
  * How to integrate with Circl app
  * Key features
  * Future scope
  * Environment variables setup
- Module export file for Circl integration
- Environment variable documentation (.env.example)
- Screens that look startup-grade & investor-ready

🧠 IMPORTANT INSTRUCTIONS

- Focus on UX > Features
- Avoid overengineering payments (skip for MVP)
- Write scalable, readable code
- Assume this will go to real users
- Design for both standalone AND Circl integration from the start
- Make it modular, not monolithic
- Use Supabase RLS (Row Level Security) for data security
- Handle loading states and errors gracefully
- Ensure responsive design works on all screen sizes

🔥 END OF PROMPT





(Paste everything below as-is)

🧠 PROJECT OVERVIEW

Build a modern accommodation discovery & booking platform similar to Magicbricks + Airbnb, focused on student-heavy and urban areas.

The platform must:

- Work as a standalone web platform
- Also work as a module inside the Circl app (like foodclub)
- Be mobile-first, extremely modern, clean, and fast
- Be designed for India-first, but globally scalable

This platform will list:

- Hostels
- PGs
- Flats / Shared Apartments
- Airbnb-style short stays
- Hotels

Nearby universities, campuses, tech parks, and hubs.

🏗️ TECH STACK (MANDATORY)

Use the following stack to align with existing Circl architecture:

Frontend: React + TypeScript + Vite (NOT Next.js)
- This ensures compatibility with Circl app integration
- Use React Router for routing (can be prefixed for Circl)

Styling: Tailwind CSS + shadcn/ui
- Same as Foodclub for consistency

Backend: Supabase (PostgreSQL + Edge Functions)
- Use Supabase instead of separate Node.js/Express
- This aligns with Foodclub architecture
- Supabase provides: Auth, Database, Storage, Realtime

Database: PostgreSQL (via Supabase)
- Use Supabase client library
- Supabase provides built-in auth, RLS (Row Level Security), realtime

Auth: Supabase Auth (Email + Google)
- Can integrate with Circl's auth later
- Use Supabase Auth for MVP

Maps: Google Maps API (or Mapbox if better UX)
- Same as Foodclub

Deployment-ready: Vercel-compatible (or Netlify)
- But also ensure it works in Capacitor for mobile apps

Code must be:
- Clean
- Modular
- Well-commented
- Easy to extend later

🎯 CORE USERS

- Students / Rent Seekers
- Property Owners / Hostel Managers
- Admins (Circl internal team)

🚀 MVP FEATURES (PRIORITY ORDER)

MUST HAVE (Core MVP):

1. 🔍 Advanced Property Listing & Discovery
   - List properties with:
     * Type (Hostel / PG / Flat / Airbnb / Hotel)
     * Location (area + map pin)
     * Price (monthly / daily)
     * Gender preference (boys / girls / co-ed)
     * Furnishing (furnished / semi / unfurnished)
   - Grid + map view toggle

2. 🏠 Property Detail Page (Very Premium)
   - Each listing page must have:
     * Image carousel (high quality)
     * Key highlights (icons)
     * Rent & security breakdown
     * House rules
     * Nearby landmarks
     * Map embed
     * Contact CTA

3. 🛂 Authentication System
   - Email + Google login (via Supabase Auth)
   - Separate role-based access:
     * User
     * Owner
     * Admin

4. 👤 Owner Dashboard
   - Owners can:
     * Add new property
     * Upload photos
     * Edit price & availability
     * View enquiries
     * Toggle active/inactive listing

5. 📞 Contact / Enquiry System (MVP Booking Flow)
   - "Contact Owner" CTA
   - Simple enquiry form
   - Owner receives email notification
   - (No payment gateway for MVP)

6. 📱 Mobile-First UI (CRITICAL)
   - App-like UI
   - Sticky bottom CTAs
   - Smooth animations
   - Skeleton loaders

SHOULD HAVE (Important but can be simplified):

7. 🧠 Smart Filters
   - Price range slider
   - Property type
   - Food included (yes/no)
   - AC / WiFi / Laundry
   - Room type (single / double / shared)
   - Availability status

8. ❤️ Wishlist / Save Properties
   - Logged-in users can save properties
   - View saved list later
   - Data stored per user

9. 🗺️ Interactive Map-Based Search
   - Google Maps with live pins
   - Auto-refresh results on map move
   - Distance from university/campus shown

10. 🛠️ Admin Panel
    - Admin can:
      * Approve/reject listings
      * Feature / highlight properties
      * Remove spam listings
      * View basic analytics (counts)

NICE TO HAVE (If time allows):

11. 🌐 SEO-Friendly Pages
    - City-based pages: /stay-in/jaipur
    - Area-based pages: /stay-near/muj
    - Server-side rendering for SEO

12. 🎨 Modern Design System
    - Minimalist Airbnb-like design
    - Rounded cards
    - Soft shadows
    - Large imagery
    - Dark mode support (bonus)

✨ BONUS (If Time Allows)

- Recently viewed properties
- Similar listings suggestions
- Featured badges (Verified / Popular)
- Distance-based sorting
- Dummy reviews (MVP-ready)

🧩 CIRCL INTEGRATION REQUIREMENT (CRITICAL)

This platform must be designed to work in TWO modes:

A. STANDALONE MODE:
   - Works as independent web app
   - Has its own branding
   - Can be deployed separately
   - Has its own domain
   - Uses its own Supabase auth

B. CIRCL MODULE MODE:
   - Can be embedded inside Circl app (like foodclub)
   - Shares authentication with Circl (when integrated)
   - Uses Circl's shared services (if available):
     * User profiles
     * Payment/wallet system
     * Notifications
     * Location services
   - Must be modular/importable
   - Should use environment variables to detect mode:
     * VITE_APP_MODE=standalone OR VITE_APP_MODE=circl
   - When in Circl mode, should integrate with Circl navigation

ARCHITECTURE REQUIREMENTS:

- Design code structure to be modular from day 1
- Create a "module wrapper" that can be imported by Circl app
- Keep business logic separate from routing/navigation
- Use dependency injection for shared services (auth, payments)
- Design API layer to work with or without Circl core
- Ensure routes can be prefixed (e.g., /stay vs /circl/stay)

EXAMPLE STRUCTURE:
```
src/
├── modules/
│   ├── accommodation/        # Core accommodation logic
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── shared/               # Shared utilities
│   └── circl-integration/    # Circl-specific adapters (optional for MVP)
├── App.tsx                   # Main app (standalone mode)
├── Module.tsx                # Module export (Circl mode)
└── main.tsx                  # Entry point
```

✅ CIRCL INTEGRATION CHECKLIST

Ensure the following for easy Circl integration:

- [ ] Code is modular (can be imported as a module)
- [ ] Auth can be swapped (use dependency injection or env vars)
- [ ] Routes can be prefixed
- [ ] No hardcoded user/auth assumptions
- [ ] API calls are abstracted (can use Circl's API layer later)
- [ ] Navigation is abstracted (can use Circl's router later)
- [ ] Environment variables for mode detection
- [ ] Shared services are injectable

🔐 DATA MODELS (MUST DEFINE)

Create Supabase tables for:

- User (if standalone) OR use Circl's user system
- Property
- PropertyImages
- Enquiries
- SavedProperties

IMPORTANT FOR CIRCL INTEGRATION:

- Design tables to work with or without Circl's user system
- Use user_id that can reference either:
  * Standalone: Supabase auth.users table
  * Circl mode: Circl's shared users table (future)
- Consider using schema organization:
  * Keep accommodation-related tables together
  * Use clear naming conventions
  * This allows multiple verticals in same database

EXAMPLE TABLES:

```sql
-- Properties table
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT,
  property_type TEXT, -- 'hostel', 'pg', 'flat', 'airbnb', 'hotel'
  price_monthly DECIMAL,
  price_daily DECIMAL,
  location TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  gender_preference TEXT, -- 'boys', 'girls', 'co-ed'
  furnishing TEXT, -- 'furnished', 'semi', 'unfurnished'
  amenities JSONB, -- {ac: true, wifi: true, laundry: true, food: true}
  room_type TEXT, -- 'single', 'double', 'shared'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Property Images table
CREATE TABLE property_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enquiries table
CREATE TABLE enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id),
  user_id UUID REFERENCES auth.users(id),
  message TEXT,
  phone_number TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'contacted', 'closed'
  created_at TIMESTAMP DEFAULT NOW()
);

-- Saved Properties table
CREATE TABLE saved_properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);
```

Ensure relations are clean and extensible.

📱 MOBILE APP READINESS

Design the codebase to be:

- Capacitor-ready (like Foodclub)
- Can be wrapped into native iOS/Android apps
- Ensure all features work in mobile browsers
- Test responsive design thoroughly
- Consider mobile-specific features:
  * Location permissions
  * Camera for property photos
  * Push notifications (via Supabase)

🧪 SAMPLE DATA

Seed database with:

- At least 10 dummy properties
- Multiple property types (Hostel, PG, Flat, Airbnb, Hotel)
- Multiple locations (focus on student-heavy areas):
  * Near universities (like MUJ - Manipal University Jaipur)
  * Tech parks
  * Urban hubs
- Include realistic pricing (₹2000-₹15000/month range)
- Add sample images (use placeholder service like Unsplash)
- Include both active and inactive listings
- Add sample enquiries and saved properties

🧾 OUTPUT EXPECTATIONS

When done, provide:

- Running web app (standalone mode)
- Clean repo structure
- README explaining:
  * How to run in standalone mode
  * How to integrate with Circl app
  * Key features
  * Future scope
  * Environment variables setup
- Module export file for Circl integration
- Environment variable documentation (.env.example)
- Screens that look startup-grade & investor-ready

🧠 IMPORTANT INSTRUCTIONS

- Focus on UX > Features
- Avoid overengineering payments (skip for MVP)
- Write scalable, readable code
- Assume this will go to real users
- Design for both standalone AND Circl integration from the start
- Make it modular, not monolithic
- Use Supabase RLS (Row Level Security) for data security
- Handle loading states and errors gracefully
- Ensure responsive design works on all screen sizes

🔥 END OF PROMPT




(Paste everything below as-is)

🧠 PROJECT OVERVIEW

Build a modern accommodation discovery & booking platform similar to Magicbricks + Airbnb, focused on student-heavy and urban areas.

The platform must:

- Work as a standalone web platform
- Also work as a module inside the Circl app (like foodclub)
- Be mobile-first, extremely modern, clean, and fast
- Be designed for India-first, but globally scalable

This platform will list:

- Hostels
- PGs
- Flats / Shared Apartments
- Airbnb-style short stays
- Hotels

Nearby universities, campuses, tech parks, and hubs.

🏗️ TECH STACK (MANDATORY)

Use the following stack to align with existing Circl architecture:

Frontend: React + TypeScript + Vite (NOT Next.js)
- This ensures compatibility with Circl app integration
- Use React Router for routing (can be prefixed for Circl)

Styling: Tailwind CSS + shadcn/ui
- Same as Foodclub for consistency

Backend: Supabase (PostgreSQL + Edge Functions)
- Use Supabase instead of separate Node.js/Express
- This aligns with Foodclub architecture
- Supabase provides: Auth, Database, Storage, Realtime

Database: PostgreSQL (via Supabase)
- Use Supabase client library
- Supabase provides built-in auth, RLS (Row Level Security), realtime

Auth: Supabase Auth (Email + Google)
- Can integrate with Circl's auth later
- Use Supabase Auth for MVP

Maps: Google Maps API (or Mapbox if better UX)
- Same as Foodclub

Deployment-ready: Vercel-compatible (or Netlify)
- But also ensure it works in Capacitor for mobile apps

Code must be:
- Clean
- Modular
- Well-commented
- Easy to extend later

🎯 CORE USERS

- Students / Rent Seekers
- Property Owners / Hostel Managers
- Admins (Circl internal team)

🚀 MVP FEATURES (PRIORITY ORDER)

MUST HAVE (Core MVP):

1. 🔍 Advanced Property Listing & Discovery
   - List properties with:
     * Type (Hostel / PG / Flat / Airbnb / Hotel)
     * Location (area + map pin)
     * Price (monthly / daily)
     * Gender preference (boys / girls / co-ed)
     * Furnishing (furnished / semi / unfurnished)
   - Grid + map view toggle

2. 🏠 Property Detail Page (Very Premium)
   - Each listing page must have:
     * Image carousel (high quality)
     * Key highlights (icons)
     * Rent & security breakdown
     * House rules
     * Nearby landmarks
     * Map embed
     * Contact CTA

3. 🛂 Authentication System
   - Email + Google login (via Supabase Auth)
   - Separate role-based access:
     * User
     * Owner
     * Admin

4. 👤 Owner Dashboard
   - Owners can:
     * Add new property
     * Upload photos
     * Edit price & availability
     * View enquiries
     * Toggle active/inactive listing

5. 📞 Contact / Enquiry System (MVP Booking Flow)
   - "Contact Owner" CTA
   - Simple enquiry form
   - Owner receives email notification
   - (No payment gateway for MVP)

6. 📱 Mobile-First UI (CRITICAL)
   - App-like UI
   - Sticky bottom CTAs
   - Smooth animations
   - Skeleton loaders

SHOULD HAVE (Important but can be simplified):

7. 🧠 Smart Filters
   - Price range slider
   - Property type
   - Food included (yes/no)
   - AC / WiFi / Laundry
   - Room type (single / double / shared)
   - Availability status

8. ❤️ Wishlist / Save Properties
   - Logged-in users can save properties
   - View saved list later
   - Data stored per user

9. 🗺️ Interactive Map-Based Search
   - Google Maps with live pins
   - Auto-refresh results on map move
   - Distance from university/campus shown

10. 🛠️ Admin Panel
    - Admin can:
      * Approve/reject listings
      * Feature / highlight properties
      * Remove spam listings
      * View basic analytics (counts)

NICE TO HAVE (If time allows):

11. 🌐 SEO-Friendly Pages
    - City-based pages: /stay-in/jaipur
    - Area-based pages: /stay-near/muj
    - Server-side rendering for SEO

12. 🎨 Modern Design System
    - Minimalist Airbnb-like design
    - Rounded cards
    - Soft shadows
    - Large imagery
    - Dark mode support (bonus)

✨ BONUS (If Time Allows)

- Recently viewed properties
- Similar listings suggestions
- Featured badges (Verified / Popular)
- Distance-based sorting
- Dummy reviews (MVP-ready)

🧩 CIRCL INTEGRATION REQUIREMENT (CRITICAL)

This platform must be designed to work in TWO modes:

A. STANDALONE MODE:
   - Works as independent web app
   - Has its own branding
   - Can be deployed separately
   - Has its own domain
   - Uses its own Supabase auth

B. CIRCL MODULE MODE:
   - Can be embedded inside Circl app (like foodclub)
   - Shares authentication with Circl (when integrated)
   - Uses Circl's shared services (if available):
     * User profiles
     * Payment/wallet system
     * Notifications
     * Location services
   - Must be modular/importable
   - Should use environment variables to detect mode:
     * VITE_APP_MODE=standalone OR VITE_APP_MODE=circl
   - When in Circl mode, should integrate with Circl navigation

ARCHITECTURE REQUIREMENTS:

- Design code structure to be modular from day 1
- Create a "module wrapper" that can be imported by Circl app
- Keep business logic separate from routing/navigation
- Use dependency injection for shared services (auth, payments)
- Design API layer to work with or without Circl core
- Ensure routes can be prefixed (e.g., /stay vs /circl/stay)

EXAMPLE STRUCTURE:
```
src/
├── modules/
│   ├── accommodation/        # Core accommodation logic
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── shared/               # Shared utilities
│   └── circl-integration/    # Circl-specific adapters (optional for MVP)
├── App.tsx                   # Main app (standalone mode)
├── Module.tsx                # Module export (Circl mode)
└── main.tsx                  # Entry point
```

✅ CIRCL INTEGRATION CHECKLIST

Ensure the following for easy Circl integration:

- [ ] Code is modular (can be imported as a module)
- [ ] Auth can be swapped (use dependency injection or env vars)
- [ ] Routes can be prefixed
- [ ] No hardcoded user/auth assumptions
- [ ] API calls are abstracted (can use Circl's API layer later)
- [ ] Navigation is abstracted (can use Circl's router later)
- [ ] Environment variables for mode detection
- [ ] Shared services are injectable

🔐 DATA MODELS (MUST DEFINE)

Create Supabase tables for:

- User (if standalone) OR use Circl's user system
- Property
- PropertyImages
- Enquiries
- SavedProperties

IMPORTANT FOR CIRCL INTEGRATION:

- Design tables to work with or without Circl's user system
- Use user_id that can reference either:
  * Standalone: Supabase auth.users table
  * Circl mode: Circl's shared users table (future)
- Consider using schema organization:
  * Keep accommodation-related tables together
  * Use clear naming conventions
  * This allows multiple verticals in same database

EXAMPLE TABLES:

```sql
-- Properties table
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT,
  property_type TEXT, -- 'hostel', 'pg', 'flat', 'airbnb', 'hotel'
  price_monthly DECIMAL,
  price_daily DECIMAL,
  location TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  gender_preference TEXT, -- 'boys', 'girls', 'co-ed'
  furnishing TEXT, -- 'furnished', 'semi', 'unfurnished'
  amenities JSONB, -- {ac: true, wifi: true, laundry: true, food: true}
  room_type TEXT, -- 'single', 'double', 'shared'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Property Images table
CREATE TABLE property_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enquiries table
CREATE TABLE enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id),
  user_id UUID REFERENCES auth.users(id),
  message TEXT,
  phone_number TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'contacted', 'closed'
  created_at TIMESTAMP DEFAULT NOW()
);

-- Saved Properties table
CREATE TABLE saved_properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);
```

Ensure relations are clean and extensible.

📱 MOBILE APP READINESS

Design the codebase to be:

- Capacitor-ready (like Foodclub)
- Can be wrapped into native iOS/Android apps
- Ensure all features work in mobile browsers
- Test responsive design thoroughly
- Consider mobile-specific features:
  * Location permissions
  * Camera for property photos
  * Push notifications (via Supabase)

🧪 SAMPLE DATA

Seed database with:

- At least 10 dummy properties
- Multiple property types (Hostel, PG, Flat, Airbnb, Hotel)
- Multiple locations (focus on student-heavy areas):
  * Near universities (like MUJ - Manipal University Jaipur)
  * Tech parks
  * Urban hubs
- Include realistic pricing (₹2000-₹15000/month range)
- Add sample images (use placeholder service like Unsplash)
- Include both active and inactive listings
- Add sample enquiries and saved properties

🧾 OUTPUT EXPECTATIONS

When done, provide:

- Running web app (standalone mode)
- Clean repo structure
- README explaining:
  * How to run in standalone mode
  * How to integrate with Circl app
  * Key features
  * Future scope
  * Environment variables setup
- Module export file for Circl integration
- Environment variable documentation (.env.example)
- Screens that look startup-grade & investor-ready

🧠 IMPORTANT INSTRUCTIONS

- Focus on UX > Features
- Avoid overengineering payments (skip for MVP)
- Write scalable, readable code
- Assume this will go to real users
- Design for both standalone AND Circl integration from the start
- Make it modular, not monolithic
- Use Supabase RLS (Row Level Security) for data security
- Handle loading states and errors gracefully
- Ensure responsive design works on all screen sizes

🔥 END OF PROMPT





(Paste everything below as-is)

🧠 PROJECT OVERVIEW

Build a modern accommodation discovery & booking platform similar to Magicbricks + Airbnb, focused on student-heavy and urban areas.

The platform must:

- Work as a standalone web platform
- Also work as a module inside the Circl app (like foodclub)
- Be mobile-first, extremely modern, clean, and fast
- Be designed for India-first, but globally scalable

This platform will list:

- Hostels
- PGs
- Flats / Shared Apartments
- Airbnb-style short stays
- Hotels

Nearby universities, campuses, tech parks, and hubs.

🏗️ TECH STACK (MANDATORY)

Use the following stack to align with existing Circl architecture:

Frontend: React + TypeScript + Vite (NOT Next.js)
- This ensures compatibility with Circl app integration
- Use React Router for routing (can be prefixed for Circl)

Styling: Tailwind CSS + shadcn/ui
- Same as Foodclub for consistency

Backend: Supabase (PostgreSQL + Edge Functions)
- Use Supabase instead of separate Node.js/Express
- This aligns with Foodclub architecture
- Supabase provides: Auth, Database, Storage, Realtime

Database: PostgreSQL (via Supabase)
- Use Supabase client library
- Supabase provides built-in auth, RLS (Row Level Security), realtime

Auth: Supabase Auth (Email + Google)
- Can integrate with Circl's auth later
- Use Supabase Auth for MVP

Maps: Google Maps API (or Mapbox if better UX)
- Same as Foodclub

Deployment-ready: Vercel-compatible (or Netlify)
- But also ensure it works in Capacitor for mobile apps

Code must be:
- Clean
- Modular
- Well-commented
- Easy to extend later

🎯 CORE USERS

- Students / Rent Seekers
- Property Owners / Hostel Managers
- Admins (Circl internal team)

🚀 MVP FEATURES (PRIORITY ORDER)

MUST HAVE (Core MVP):

1. 🔍 Advanced Property Listing & Discovery
   - List properties with:
     * Type (Hostel / PG / Flat / Airbnb / Hotel)
     * Location (area + map pin)
     * Price (monthly / daily)
     * Gender preference (boys / girls / co-ed)
     * Furnishing (furnished / semi / unfurnished)
   - Grid + map view toggle

2. 🏠 Property Detail Page (Very Premium)
   - Each listing page must have:
     * Image carousel (high quality)
     * Key highlights (icons)
     * Rent & security breakdown
     * House rules
     * Nearby landmarks
     * Map embed
     * Contact CTA

3. 🛂 Authentication System
   - Email + Google login (via Supabase Auth)
   - Separate role-based access:
     * User
     * Owner
     * Admin

4. 👤 Owner Dashboard
   - Owners can:
     * Add new property
     * Upload photos
     * Edit price & availability
     * View enquiries
     * Toggle active/inactive listing

5. 📞 Contact / Enquiry System (MVP Booking Flow)
   - "Contact Owner" CTA
   - Simple enquiry form
   - Owner receives email notification
   - (No payment gateway for MVP)

6. 📱 Mobile-First UI (CRITICAL)
   - App-like UI
   - Sticky bottom CTAs
   - Smooth animations
   - Skeleton loaders

SHOULD HAVE (Important but can be simplified):

7. 🧠 Smart Filters
   - Price range slider
   - Property type
   - Food included (yes/no)
   - AC / WiFi / Laundry
   - Room type (single / double / shared)
   - Availability status

8. ❤️ Wishlist / Save Properties
   - Logged-in users can save properties
   - View saved list later
   - Data stored per user

9. 🗺️ Interactive Map-Based Search
   - Google Maps with live pins
   - Auto-refresh results on map move
   - Distance from university/campus shown

10. 🛠️ Admin Panel
    - Admin can:
      * Approve/reject listings
      * Feature / highlight properties
      * Remove spam listings
      * View basic analytics (counts)

NICE TO HAVE (If time allows):

11. 🌐 SEO-Friendly Pages
    - City-based pages: /stay-in/jaipur
    - Area-based pages: /stay-near/muj
    - Server-side rendering for SEO

12. 🎨 Modern Design System
    - Minimalist Airbnb-like design
    - Rounded cards
    - Soft shadows
    - Large imagery
    - Dark mode support (bonus)

✨ BONUS (If Time Allows)

- Recently viewed properties
- Similar listings suggestions
- Featured badges (Verified / Popular)
- Distance-based sorting
- Dummy reviews (MVP-ready)

🧩 CIRCL INTEGRATION REQUIREMENT (CRITICAL)

This platform must be designed to work in TWO modes:

A. STANDALONE MODE:
   - Works as independent web app
   - Has its own branding
   - Can be deployed separately
   - Has its own domain
   - Uses its own Supabase auth

B. CIRCL MODULE MODE:
   - Can be embedded inside Circl app (like foodclub)
   - Shares authentication with Circl (when integrated)
   - Uses Circl's shared services (if available):
     * User profiles
     * Payment/wallet system
     * Notifications
     * Location services
   - Must be modular/importable
   - Should use environment variables to detect mode:
     * VITE_APP_MODE=standalone OR VITE_APP_MODE=circl
   - When in Circl mode, should integrate with Circl navigation

ARCHITECTURE REQUIREMENTS:

- Design code structure to be modular from day 1
- Create a "module wrapper" that can be imported by Circl app
- Keep business logic separate from routing/navigation
- Use dependency injection for shared services (auth, payments)
- Design API layer to work with or without Circl core
- Ensure routes can be prefixed (e.g., /stay vs /circl/stay)

EXAMPLE STRUCTURE:
```
src/
├── modules/
│   ├── accommodation/        # Core accommodation logic
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── shared/               # Shared utilities
│   └── circl-integration/    # Circl-specific adapters (optional for MVP)
├── App.tsx                   # Main app (standalone mode)
├── Module.tsx                # Module export (Circl mode)
└── main.tsx                  # Entry point
```

✅ CIRCL INTEGRATION CHECKLIST

Ensure the following for easy Circl integration:

- [ ] Code is modular (can be imported as a module)
- [ ] Auth can be swapped (use dependency injection or env vars)
- [ ] Routes can be prefixed
- [ ] No hardcoded user/auth assumptions
- [ ] API calls are abstracted (can use Circl's API layer later)
- [ ] Navigation is abstracted (can use Circl's router later)
- [ ] Environment variables for mode detection
- [ ] Shared services are injectable

🔐 DATA MODELS (MUST DEFINE)

Create Supabase tables for:

- User (if standalone) OR use Circl's user system
- Property
- PropertyImages
- Enquiries
- SavedProperties

IMPORTANT FOR CIRCL INTEGRATION:

- Design tables to work with or without Circl's user system
- Use user_id that can reference either:
  * Standalone: Supabase auth.users table
  * Circl mode: Circl's shared users table (future)
- Consider using schema organization:
  * Keep accommodation-related tables together
  * Use clear naming conventions
  * This allows multiple verticals in same database

EXAMPLE TABLES:

```sql
-- Properties table
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT,
  property_type TEXT, -- 'hostel', 'pg', 'flat', 'airbnb', 'hotel'
  price_monthly DECIMAL,
  price_daily DECIMAL,
  location TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  gender_preference TEXT, -- 'boys', 'girls', 'co-ed'
  furnishing TEXT, -- 'furnished', 'semi', 'unfurnished'
  amenities JSONB, -- {ac: true, wifi: true, laundry: true, food: true}
  room_type TEXT, -- 'single', 'double', 'shared'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Property Images table
CREATE TABLE property_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enquiries table
CREATE TABLE enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id),
  user_id UUID REFERENCES auth.users(id),
  message TEXT,
  phone_number TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'contacted', 'closed'
  created_at TIMESTAMP DEFAULT NOW()
);

-- Saved Properties table
CREATE TABLE saved_properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);
```

Ensure relations are clean and extensible.

📱 MOBILE APP READINESS

Design the codebase to be:

- Capacitor-ready (like Foodclub)
- Can be wrapped into native iOS/Android apps
- Ensure all features work in mobile browsers
- Test responsive design thoroughly
- Consider mobile-specific features:
  * Location permissions
  * Camera for property photos
  * Push notifications (via Supabase)

🧪 SAMPLE DATA

Seed database with:

- At least 10 dummy properties
- Multiple property types (Hostel, PG, Flat, Airbnb, Hotel)
- Multiple locations (focus on student-heavy areas):
  * Near universities (like MUJ - Manipal University Jaipur)
  * Tech parks
  * Urban hubs
- Include realistic pricing (₹2000-₹15000/month range)
- Add sample images (use placeholder service like Unsplash)
- Include both active and inactive listings
- Add sample enquiries and saved properties

🧾 OUTPUT EXPECTATIONS

When done, provide:

- Running web app (standalone mode)
- Clean repo structure
- README explaining:
  * How to run in standalone mode
  * How to integrate with Circl app
  * Key features
  * Future scope
  * Environment variables setup
- Module export file for Circl integration
- Environment variable documentation (.env.example)
- Screens that look startup-grade & investor-ready

🧠 IMPORTANT INSTRUCTIONS

- Focus on UX > Features
- Avoid overengineering payments (skip for MVP)
- Write scalable, readable code
- Assume this will go to real users
- Design for both standalone AND Circl integration from the start
- Make it modular, not monolithic
- Use Supabase RLS (Row Level Security) for data security
- Handle loading states and errors gracefully
- Ensure responsive design works on all screen sizes

🔥 END OF PROMPT




(Paste everything below as-is)

🧠 PROJECT OVERVIEW

Build a modern accommodation discovery & booking platform similar to Magicbricks + Airbnb, focused on student-heavy and urban areas.

The platform must:

- Work as a standalone web platform
- Also work as a module inside the Circl app (like foodclub)
- Be mobile-first, extremely modern, clean, and fast
- Be designed for India-first, but globally scalable

This platform will list:

- Hostels
- PGs
- Flats / Shared Apartments
- Airbnb-style short stays
- Hotels

Nearby universities, campuses, tech parks, and hubs.

🏗️ TECH STACK (MANDATORY)

Use the following stack to align with existing Circl architecture:

Frontend: React + TypeScript + Vite (NOT Next.js)
- This ensures compatibility with Circl app integration
- Use React Router for routing (can be prefixed for Circl)

Styling: Tailwind CSS + shadcn/ui
- Same as Foodclub for consistency

Backend: Supabase (PostgreSQL + Edge Functions)
- Use Supabase instead of separate Node.js/Express
- This aligns with Foodclub architecture
- Supabase provides: Auth, Database, Storage, Realtime

Database: PostgreSQL (via Supabase)
- Use Supabase client library
- Supabase provides built-in auth, RLS (Row Level Security), realtime

Auth: Supabase Auth (Email + Google)
- Can integrate with Circl's auth later
- Use Supabase Auth for MVP

Maps: Google Maps API (or Mapbox if better UX)
- Same as Foodclub

Deployment-ready: Vercel-compatible (or Netlify)
- But also ensure it works in Capacitor for mobile apps

Code must be:
- Clean
- Modular
- Well-commented
- Easy to extend later

🎯 CORE USERS

- Students / Rent Seekers
- Property Owners / Hostel Managers
- Admins (Circl internal team)

🚀 MVP FEATURES (PRIORITY ORDER)

MUST HAVE (Core MVP):

1. 🔍 Advanced Property Listing & Discovery
   - List properties with:
     * Type (Hostel / PG / Flat / Airbnb / Hotel)
     * Location (area + map pin)
     * Price (monthly / daily)
     * Gender preference (boys / girls / co-ed)
     * Furnishing (furnished / semi / unfurnished)
   - Grid + map view toggle

2. 🏠 Property Detail Page (Very Premium)
   - Each listing page must have:
     * Image carousel (high quality)
     * Key highlights (icons)
     * Rent & security breakdown
     * House rules
     * Nearby landmarks
     * Map embed
     * Contact CTA

3. 🛂 Authentication System
   - Email + Google login (via Supabase Auth)
   - Separate role-based access:
     * User
     * Owner
     * Admin

4. 👤 Owner Dashboard
   - Owners can:
     * Add new property
     * Upload photos
     * Edit price & availability
     * View enquiries
     * Toggle active/inactive listing

5. 📞 Contact / Enquiry System (MVP Booking Flow)
   - "Contact Owner" CTA
   - Simple enquiry form
   - Owner receives email notification
   - (No payment gateway for MVP)

6. 📱 Mobile-First UI (CRITICAL)
   - App-like UI
   - Sticky bottom CTAs
   - Smooth animations
   - Skeleton loaders

SHOULD HAVE (Important but can be simplified):

7. 🧠 Smart Filters
   - Price range slider
   - Property type
   - Food included (yes/no)
   - AC / WiFi / Laundry
   - Room type (single / double / shared)
   - Availability status

8. ❤️ Wishlist / Save Properties
   - Logged-in users can save properties
   - View saved list later
   - Data stored per user

9. 🗺️ Interactive Map-Based Search
   - Google Maps with live pins
   - Auto-refresh results on map move
   - Distance from university/campus shown

10. 🛠️ Admin Panel
    - Admin can:
      * Approve/reject listings
      * Feature / highlight properties
      * Remove spam listings
      * View basic analytics (counts)

NICE TO HAVE (If time allows):

11. 🌐 SEO-Friendly Pages
    - City-based pages: /stay-in/jaipur
    - Area-based pages: /stay-near/muj
    - Server-side rendering for SEO

12. 🎨 Modern Design System
    - Minimalist Airbnb-like design
    - Rounded cards
    - Soft shadows
    - Large imagery
    - Dark mode support (bonus)

✨ BONUS (If Time Allows)

- Recently viewed properties
- Similar listings suggestions
- Featured badges (Verified / Popular)
- Distance-based sorting
- Dummy reviews (MVP-ready)

🧩 CIRCL INTEGRATION REQUIREMENT (CRITICAL)

This platform must be designed to work in TWO modes:

A. STANDALONE MODE:
   - Works as independent web app
   - Has its own branding
   - Can be deployed separately
   - Has its own domain
   - Uses its own Supabase auth

B. CIRCL MODULE MODE:
   - Can be embedded inside Circl app (like foodclub)
   - Shares authentication with Circl (when integrated)
   - Uses Circl's shared services (if available):
     * User profiles
     * Payment/wallet system
     * Notifications
     * Location services
   - Must be modular/importable
   - Should use environment variables to detect mode:
     * VITE_APP_MODE=standalone OR VITE_APP_MODE=circl
   - When in Circl mode, should integrate with Circl navigation

ARCHITECTURE REQUIREMENTS:

- Design code structure to be modular from day 1
- Create a "module wrapper" that can be imported by Circl app
- Keep business logic separate from routing/navigation
- Use dependency injection for shared services (auth, payments)
- Design API layer to work with or without Circl core
- Ensure routes can be prefixed (e.g., /stay vs /circl/stay)

EXAMPLE STRUCTURE:
```
src/
├── modules/
│   ├── accommodation/        # Core accommodation logic
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── shared/               # Shared utilities
│   └── circl-integration/    # Circl-specific adapters (optional for MVP)
├── App.tsx                   # Main app (standalone mode)
├── Module.tsx                # Module export (Circl mode)
└── main.tsx                  # Entry point
```

✅ CIRCL INTEGRATION CHECKLIST

Ensure the following for easy Circl integration:

- [ ] Code is modular (can be imported as a module)
- [ ] Auth can be swapped (use dependency injection or env vars)
- [ ] Routes can be prefixed
- [ ] No hardcoded user/auth assumptions
- [ ] API calls are abstracted (can use Circl's API layer later)
- [ ] Navigation is abstracted (can use Circl's router later)
- [ ] Environment variables for mode detection
- [ ] Shared services are injectable

🔐 DATA MODELS (MUST DEFINE)

Create Supabase tables for:

- User (if standalone) OR use Circl's user system
- Property
- PropertyImages
- Enquiries
- SavedProperties

IMPORTANT FOR CIRCL INTEGRATION:

- Design tables to work with or without Circl's user system
- Use user_id that can reference either:
  * Standalone: Supabase auth.users table
  * Circl mode: Circl's shared users table (future)
- Consider using schema organization:
  * Keep accommodation-related tables together
  * Use clear naming conventions
  * This allows multiple verticals in same database

EXAMPLE TABLES:

```sql
-- Properties table
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT,
  property_type TEXT, -- 'hostel', 'pg', 'flat', 'airbnb', 'hotel'
  price_monthly DECIMAL,
  price_daily DECIMAL,
  location TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  gender_preference TEXT, -- 'boys', 'girls', 'co-ed'
  furnishing TEXT, -- 'furnished', 'semi', 'unfurnished'
  amenities JSONB, -- {ac: true, wifi: true, laundry: true, food: true}
  room_type TEXT, -- 'single', 'double', 'shared'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Property Images table
CREATE TABLE property_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enquiries table
CREATE TABLE enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id),
  user_id UUID REFERENCES auth.users(id),
  message TEXT,
  phone_number TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'contacted', 'closed'
  created_at TIMESTAMP DEFAULT NOW()
);

-- Saved Properties table
CREATE TABLE saved_properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);
```

Ensure relations are clean and extensible.

📱 MOBILE APP READINESS

Design the codebase to be:

- Capacitor-ready (like Foodclub)
- Can be wrapped into native iOS/Android apps
- Ensure all features work in mobile browsers
- Test responsive design thoroughly
- Consider mobile-specific features:
  * Location permissions
  * Camera for property photos
  * Push notifications (via Supabase)

🧪 SAMPLE DATA

Seed database with:

- At least 10 dummy properties
- Multiple property types (Hostel, PG, Flat, Airbnb, Hotel)
- Multiple locations (focus on student-heavy areas):
  * Near universities (like MUJ - Manipal University Jaipur)
  * Tech parks
  * Urban hubs
- Include realistic pricing (₹2000-₹15000/month range)
- Add sample images (use placeholder service like Unsplash)
- Include both active and inactive listings
- Add sample enquiries and saved properties

🧾 OUTPUT EXPECTATIONS

When done, provide:

- Running web app (standalone mode)
- Clean repo structure
- README explaining:
  * How to run in standalone mode
  * How to integrate with Circl app
  * Key features
  * Future scope
  * Environment variables setup
- Module export file for Circl integration
- Environment variable documentation (.env.example)
- Screens that look startup-grade & investor-ready

🧠 IMPORTANT INSTRUCTIONS

- Focus on UX > Features
- Avoid overengineering payments (skip for MVP)
- Write scalable, readable code
- Assume this will go to real users
- Design for both standalone AND Circl integration from the start
- Make it modular, not monolithic
- Use Supabase RLS (Row Level Security) for data security
- Handle loading states and errors gracefully
- Ensure responsive design works on all screen sizes

🔥 END OF PROMPT





(Paste everything below as-is)

🧠 PROJECT OVERVIEW

Build a modern accommodation discovery & booking platform similar to Magicbricks + Airbnb, focused on student-heavy and urban areas.

The platform must:

- Work as a standalone web platform
- Also work as a module inside the Circl app (like foodclub)
- Be mobile-first, extremely modern, clean, and fast
- Be designed for India-first, but globally scalable

This platform will list:

- Hostels
- PGs
- Flats / Shared Apartments
- Airbnb-style short stays
- Hotels

Nearby universities, campuses, tech parks, and hubs.

🏗️ TECH STACK (MANDATORY)

Use the following stack to align with existing Circl architecture:

Frontend: React + TypeScript + Vite (NOT Next.js)
- This ensures compatibility with Circl app integration
- Use React Router for routing (can be prefixed for Circl)

Styling: Tailwind CSS + shadcn/ui
- Same as Foodclub for consistency

Backend: Supabase (PostgreSQL + Edge Functions)
- Use Supabase instead of separate Node.js/Express
- This aligns with Foodclub architecture
- Supabase provides: Auth, Database, Storage, Realtime

Database: PostgreSQL (via Supabase)
- Use Supabase client library
- Supabase provides built-in auth, RLS (Row Level Security), realtime

Auth: Supabase Auth (Email + Google)
- Can integrate with Circl's auth later
- Use Supabase Auth for MVP

Maps: Google Maps API (or Mapbox if better UX)
- Same as Foodclub

Deployment-ready: Vercel-compatible (or Netlify)
- But also ensure it works in Capacitor for mobile apps

Code must be:
- Clean
- Modular
- Well-commented
- Easy to extend later

🎯 CORE USERS

- Students / Rent Seekers
- Property Owners / Hostel Managers
- Admins (Circl internal team)

🚀 MVP FEATURES (PRIORITY ORDER)

MUST HAVE (Core MVP):

1. 🔍 Advanced Property Listing & Discovery
   - List properties with:
     * Type (Hostel / PG / Flat / Airbnb / Hotel)
     * Location (area + map pin)
     * Price (monthly / daily)
     * Gender preference (boys / girls / co-ed)
     * Furnishing (furnished / semi / unfurnished)
   - Grid + map view toggle

2. 🏠 Property Detail Page (Very Premium)
   - Each listing page must have:
     * Image carousel (high quality)
     * Key highlights (icons)
     * Rent & security breakdown
     * House rules
     * Nearby landmarks
     * Map embed
     * Contact CTA

3. 🛂 Authentication System
   - Email + Google login (via Supabase Auth)
   - Separate role-based access:
     * User
     * Owner
     * Admin

4. 👤 Owner Dashboard
   - Owners can:
     * Add new property
     * Upload photos
     * Edit price & availability
     * View enquiries
     * Toggle active/inactive listing

5. 📞 Contact / Enquiry System (MVP Booking Flow)
   - "Contact Owner" CTA
   - Simple enquiry form
   - Owner receives email notification
   - (No payment gateway for MVP)

6. 📱 Mobile-First UI (CRITICAL)
   - App-like UI
   - Sticky bottom CTAs
   - Smooth animations
   - Skeleton loaders

SHOULD HAVE (Important but can be simplified):

7. 🧠 Smart Filters
   - Price range slider
   - Property type
   - Food included (yes/no)
   - AC / WiFi / Laundry
   - Room type (single / double / shared)
   - Availability status

8. ❤️ Wishlist / Save Properties
   - Logged-in users can save properties
   - View saved list later
   - Data stored per user

9. 🗺️ Interactive Map-Based Search
   - Google Maps with live pins
   - Auto-refresh results on map move
   - Distance from university/campus shown

10. 🛠️ Admin Panel
    - Admin can:
      * Approve/reject listings
      * Feature / highlight properties
      * Remove spam listings
      * View basic analytics (counts)

NICE TO HAVE (If time allows):

11. 🌐 SEO-Friendly Pages
    - City-based pages: /stay-in/jaipur
    - Area-based pages: /stay-near/muj
    - Server-side rendering for SEO

12. 🎨 Modern Design System
    - Minimalist Airbnb-like design
    - Rounded cards
    - Soft shadows
    - Large imagery
    - Dark mode support (bonus)

✨ BONUS (If Time Allows)

- Recently viewed properties
- Similar listings suggestions
- Featured badges (Verified / Popular)
- Distance-based sorting
- Dummy reviews (MVP-ready)

🧩 CIRCL INTEGRATION REQUIREMENT (CRITICAL)

This platform must be designed to work in TWO modes:

A. STANDALONE MODE:
   - Works as independent web app
   - Has its own branding
   - Can be deployed separately
   - Has its own domain
   - Uses its own Supabase auth

B. CIRCL MODULE MODE:
   - Can be embedded inside Circl app (like foodclub)
   - Shares authentication with Circl (when integrated)
   - Uses Circl's shared services (if available):
     * User profiles
     * Payment/wallet system
     * Notifications
     * Location services
   - Must be modular/importable
   - Should use environment variables to detect mode:
     * VITE_APP_MODE=standalone OR VITE_APP_MODE=circl
   - When in Circl mode, should integrate with Circl navigation

ARCHITECTURE REQUIREMENTS:

- Design code structure to be modular from day 1
- Create a "module wrapper" that can be imported by Circl app
- Keep business logic separate from routing/navigation
- Use dependency injection for shared services (auth, payments)
- Design API layer to work with or without Circl core
- Ensure routes can be prefixed (e.g., /stay vs /circl/stay)

EXAMPLE STRUCTURE:
```
src/
├── modules/
│   ├── accommodation/        # Core accommodation logic
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── shared/               # Shared utilities
│   └── circl-integration/    # Circl-specific adapters (optional for MVP)
├── App.tsx                   # Main app (standalone mode)
├── Module.tsx                # Module export (Circl mode)
└── main.tsx                  # Entry point
```

✅ CIRCL INTEGRATION CHECKLIST

Ensure the following for easy Circl integration:

- [ ] Code is modular (can be imported as a module)
- [ ] Auth can be swapped (use dependency injection or env vars)
- [ ] Routes can be prefixed
- [ ] No hardcoded user/auth assumptions
- [ ] API calls are abstracted (can use Circl's API layer later)
- [ ] Navigation is abstracted (can use Circl's router later)
- [ ] Environment variables for mode detection
- [ ] Shared services are injectable

🔐 DATA MODELS (MUST DEFINE)

Create Supabase tables for:

- User (if standalone) OR use Circl's user system
- Property
- PropertyImages
- Enquiries
- SavedProperties

IMPORTANT FOR CIRCL INTEGRATION:

- Design tables to work with or without Circl's user system
- Use user_id that can reference either:
  * Standalone: Supabase auth.users table
  * Circl mode: Circl's shared users table (future)
- Consider using schema organization:
  * Keep accommodation-related tables together
  * Use clear naming conventions
  * This allows multiple verticals in same database

EXAMPLE TABLES:

```sql
-- Properties table
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT,
  property_type TEXT, -- 'hostel', 'pg', 'flat', 'airbnb', 'hotel'
  price_monthly DECIMAL,
  price_daily DECIMAL,
  location TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  gender_preference TEXT, -- 'boys', 'girls', 'co-ed'
  furnishing TEXT, -- 'furnished', 'semi', 'unfurnished'
  amenities JSONB, -- {ac: true, wifi: true, laundry: true, food: true}
  room_type TEXT, -- 'single', 'double', 'shared'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Property Images table
CREATE TABLE property_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enquiries table
CREATE TABLE enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id),
  user_id UUID REFERENCES auth.users(id),
  message TEXT,
  phone_number TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'contacted', 'closed'
  created_at TIMESTAMP DEFAULT NOW()
);

-- Saved Properties table
CREATE TABLE saved_properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);
```

Ensure relations are clean and extensible.

📱 MOBILE APP READINESS

Design the codebase to be:

- Capacitor-ready (like Foodclub)
- Can be wrapped into native iOS/Android apps
- Ensure all features work in mobile browsers
- Test responsive design thoroughly
- Consider mobile-specific features:
  * Location permissions
  * Camera for property photos
  * Push notifications (via Supabase)

🧪 SAMPLE DATA

Seed database with:

- At least 10 dummy properties
- Multiple property types (Hostel, PG, Flat, Airbnb, Hotel)
- Multiple locations (focus on student-heavy areas):
  * Near universities (like MUJ - Manipal University Jaipur)
  * Tech parks
  * Urban hubs
- Include realistic pricing (₹2000-₹15000/month range)
- Add sample images (use placeholder service like Unsplash)
- Include both active and inactive listings
- Add sample enquiries and saved properties

🧾 OUTPUT EXPECTATIONS

When done, provide:

- Running web app (standalone mode)
- Clean repo structure
- README explaining:
  * How to run in standalone mode
  * How to integrate with Circl app
  * Key features
  * Future scope
  * Environment variables setup
- Module export file for Circl integration
- Environment variable documentation (.env.example)
- Screens that look startup-grade & investor-ready

🧠 IMPORTANT INSTRUCTIONS

- Focus on UX > Features
- Avoid overengineering payments (skip for MVP)
- Write scalable, readable code
- Assume this will go to real users
- Design for both standalone AND Circl integration from the start
- Make it modular, not monolithic
- Use Supabase RLS (Row Level Security) for data security
- Handle loading states and errors gracefully
- Ensure responsive design works on all screen sizes

🔥 END OF PROMPT











