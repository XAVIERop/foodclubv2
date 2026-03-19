# Build Circl - Mobile-First Super App for College Students

Build a mobile-first super app called **"Circl"** designed as a one-stop platform for college students. Circl should support multiple verticals (Food, Stay, Travel, Student Services) with a modular architecture that allows easy addition of more verticals later.

The app should feel modern, student-friendly, clean, and intuitive, similar to lifestyle discovery apps like Instagram or TikTok's discovery features.

---

## 🎯 Target Users

- **Primary**: College students (18–25 years)
- **Usage Pattern**: Campus-centric, daily + weekly utility
- **Platform**: Mobile-first (responsive web + native app ready)

---

## 🛠️ TECH STACK REQUIREMENTS (MUST USE)

### Frontend
- **Framework**: React 18+ with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router v6 with lazy loading
- **State Management**: 
  - TanStack Query (React Query) for server state
  - React Context API for global state (AuthProvider, LocationProvider pattern)
- **UI Framework**: 
  - Tailwind CSS for styling
  - shadcn/ui components (use existing component patterns)
- **Mobile**: Capacitor-ready structure (for future native apps)

### Backend & Database
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth (phone/email)
- **Real-time**: Supabase Realtime subscriptions (for notifications)
- **Storage**: Supabase Storage (for images)

### Architecture Patterns
- **Lazy Loading**: All pages/components should use `React.lazy()` for code splitting
- **Error Boundaries**: Wrap routes with ErrorBoundary component
- **Context Providers**: Use provider pattern for shared state (Auth, Location, etc.)
- **Modular Structure**: Vertical-based folder structure (see below)

---

## 📁 PROJECT STRUCTURE

```
src/
├── modules/                    # Vertical-based modules
│   ├── food/                  # Food vertical (can be extracted later)
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   └── types.ts
│   ├── stay/                  # Stay vertical
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   └── types.ts
│   ├── travel/               # Travel vertical
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   └── types.ts
│   └── shared/               # Shared across verticals
│       ├── components/       # Reusable UI components
│       ├── hooks/            # Shared hooks (useAuth, useLocation, etc.)
│       ├── contexts/         # Shared contexts
│       └── utils/            # Shared utilities
├── pages/                    # Top-level pages
│   ├── Index.tsx            # Home dashboard
│   ├── Auth.tsx             # Authentication
│   └── Profile.tsx          # User profile
├── components/              # App-level components
│   ├── Header.tsx
│   ├── BottomNavigation.tsx
│   └── ErrorBoundary.tsx
└── App.tsx                  # Main app with routing
```

---

## ✅ CORE MVP FEATURES (Minimum 10 – MUST IMPLEMENT)

### 1. User Authentication
- **Phone/Email Login**: Supabase Auth integration
- **Onboarding Flow**: 
  - Welcome screens
  - College/campus selection (store in user profile)
  - Basic profile setup
- **Session Management**: Persistent auth with context provider

### 2. Circl Home (Main Dashboard)
- **Central Home Screen**: `/` route
- **Vertical Cards/Tiles**: 
  - Food (with icon, name, brief description)
  - Stay (with icon, name, brief description)
  - Travel (with icon, name, brief description)
  - Services (placeholder for future)
- **Design**: Card-based grid layout, mobile-first responsive
- **Navigation**: Click cards to navigate to respective verticals

### 3. Food Vertical
- **Route**: `/food` or `/food/cafes`
- **List View**: 
  - Nearby cafes/restaurants filtered by selected college
  - Card-based layout with image, name, rating, distance
  - Pull from Supabase `cafes` table (or create if doesn't exist)
- **Detail Page**: `/food/cafes/:id`
  - Restaurant/cafe details
  - Basic menu view (list of items with prices)
  - CTA buttons: "Order Now" / "View Menu"
- **Filters**: By cuisine type, price range, distance

### 4. Stay Vertical
- **Route**: `/stay` or `/stay/listings`
- **List View**:
  - Listings for hostels, PGs, flats, Airbnbs, hotels
  - Card layout with images, title, price range, type, distance
- **Detail Page**: `/stay/listings/:id`
  - Image gallery (use Supabase Storage)
  - Description, amenities, price range
  - Location map (optional - can use simple text)
  - CTA: "Send Inquiry" or "Book Now" (opens contact form or booking flow)
- **Filters**: 
  - Price range (slider)
  - Type (hostel, PG, flat, hotel)
  - Distance from campus
  - Amenities (wifi, AC, etc.)

### 5. Travel Vertical
- **Route**: `/travel` or `/travel/trips`
- **List View**:
  - Discover nearby trips, places, student-friendly travel options
  - Card layout with image, destination name, price, duration
- **Detail Page**: `/travel/trips/:id`
  - Trip details, itinerary, pricing
  - CTA: "Book Trip" or "Get Details"
- **Filters**: By destination, price, duration, type

### 6. Search & Filters
- **Global Search**: Search bar in header
  - Search across all verticals (food, stay, travel)
  - Show results grouped by vertical
- **Filter Components**: 
  - Reusable filter UI components
  - Category, price, distance filters
  - Use shadcn/ui Select, Slider components

### 7. Saved / Favorites
- **Save Functionality**: 
  - Heart icon on cards to save items
  - Store in Supabase `user_favorites` table
  - Structure: `{ user_id, item_type ('food'|'stay'|'travel'), item_id, created_at }`
- **Saved Items Page**: `/saved`
  - Show all saved items grouped by vertical
  - Allow unsaving

### 8. User Profile
- **Route**: `/profile`
- **Profile Info**: 
  - Display name, email, phone
  - Selected college/campus
  - Profile picture (Supabase Storage)
- **Saved Items**: Link to saved items
- **Settings**: Basic app settings

### 9. Notifications (Basic)
- **Supabase Integration**: Use Supabase Realtime or polling
- **Notification Types**:
  - Booking/inquiry confirmation
  - App updates
  - Saved item updates
- **UI**: 
  - Bell icon in header with badge count
  - Notification center (sheet/modal)
  - Store in `notifications` table

### 10. Admin-Ready Structure
- **Admin Routes**: `/admin/*` (protected)
- **Admin Features**:
  - Add/edit restaurants (Food vertical)
  - Add/edit stays (Stay vertical)
  - Add/edit travel listings (Travel vertical)
  - Content moderation (flag/review system)
- **Admin Check**: Use Supabase RLS or role-based access
- **Forms**: Use react-hook-form with shadcn/ui form components

---

## 🗄️ DATABASE SCHEMA (Supabase)

### Core Tables (Shared)
```sql
-- Users (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT,
  email TEXT,
  phone TEXT,
  college_id UUID REFERENCES colleges(id),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Colleges/Campuses
CREATE TABLE colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT,
  state TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Favorites
CREATE TABLE user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  item_type TEXT NOT NULL, -- 'food', 'stay', 'travel'
  item_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, item_type, item_id)
);

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Food Vertical Tables
```sql
-- Cafes/Restaurants (can reuse existing if available)
CREATE TABLE cafes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  college_id UUID REFERENCES colleges(id),
  cuisine_type TEXT,
  rating DECIMAL(3,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Menu Items
CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID REFERENCES cafes(id),
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2),
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Stay Vertical Tables
```sql
-- Stay Listings
CREATE TABLE stay_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL, -- 'hostel', 'pg', 'flat', 'hotel', 'airbnb'
  college_id UUID REFERENCES colleges(id),
  price_min DECIMAL(10,2),
  price_max DECIMAL(10,2),
  address TEXT,
  amenities TEXT[], -- Array of amenities
  images TEXT[], -- Array of image URLs
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Stay Inquiries
CREATE TABLE stay_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  listing_id UUID REFERENCES stay_listings(id),
  message TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'responded', 'closed'
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Travel Vertical Tables
```sql
-- Travel Listings
CREATE TABLE travel_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  destination TEXT NOT NULL,
  college_id UUID REFERENCES colleges(id),
  price DECIMAL(10,2),
  duration_days INTEGER,
  image_url TEXT,
  itinerary TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Travel Bookings
CREATE TABLE travel_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  listing_id UUID REFERENCES travel_listings(id),
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🎨 DESIGN GUIDELINES

### Visual Style
- **Modern & Minimal**: Clean, uncluttered interface
- **Gen-Z Friendly**: Vibrant but not overwhelming colors
- **Card-Based Layouts**: All listings in card format
- **Typography**: Clear, readable fonts (use system fonts or Inter)
- **Spacing**: Generous whitespace, mobile-optimized touch targets

### Color Scheme
- **Primary**: Use orange/amber tones (similar to existing Food Club)
- **Accent**: Complementary colors for different verticals
- **Background**: Light backgrounds (white/light gray)
- **Text**: High contrast for readability

### Components
- **Use shadcn/ui components**: Button, Card, Input, Select, Sheet, Dialog, etc.
- **Consistent spacing**: Use Tailwind spacing scale
- **Icons**: Use lucide-react icons (already in dependencies)
- **Loading states**: Use skeleton loaders or spinners
- **Empty states**: Friendly empty state messages with illustrations

### Navigation
- **Bottom Navigation**: Mobile-first bottom nav with icons
  - Home
  - Search
  - Saved
  - Profile
- **Header**: Fixed header with logo, search, notifications, profile
- **Vertical Navigation**: Easy switching between verticals from home

---

## 🧱 ARCHITECTURE REQUIREMENTS

### Modular Vertical-Based Architecture
- **Each vertical is self-contained**: Own components, pages, hooks, types
- **Shared components**: In `modules/shared/` for reuse
- **Lazy loading**: Each vertical's pages should be lazy loaded
- **Route structure**: `/food/*`, `/stay/*`, `/travel/*`

### Shared User System
- **Single auth**: All verticals use same auth system
- **Shared profile**: User profile accessible across all verticals
- **Unified notifications**: Single notification system for all verticals

### Future-Ready Structure
- **Wallet & Payments**: Database schema ready (can add later)
- **Reviews & Ratings**: Schema ready for ratings table
- **More Services**: Easy to add new verticals following same pattern

---

## 🚀 IMPLEMENTATION PRIORITIES

### Phase 1: Core Foundation (MVP)
1. ✅ Authentication & Onboarding
2. ✅ Home Dashboard with vertical cards
3. ✅ Food Vertical (list + detail)
4. ✅ Stay Vertical (list + detail)
5. ✅ Travel Vertical (list + detail)
6. ✅ Search functionality
7. ✅ Saved/Favorites
8. ✅ User Profile
9. ✅ Basic Notifications
10. ✅ Admin structure

### Phase 2: Enhancements (Post-MVP)
- Advanced filters
- Reviews & ratings
- Booking flows
- Payment integration
- More student services

---

## 📱 MOBILE-FIRST REQUIREMENTS

- **Responsive Design**: Works on mobile (320px+) and tablet/desktop
- **Touch-Friendly**: Large tap targets (min 44x44px)
- **Bottom Navigation**: Easy thumb access
- **Fast Loading**: Optimize images, lazy load content
- **Offline-Ready**: Consider service worker for basic offline support
- **Capacitor-Ready**: Structure code so it can be wrapped in Capacitor later

---

## ✅ QUALITY REQUIREMENTS

### Code Quality
- **TypeScript**: Strict type checking, no `any` types
- **Component Structure**: Functional components with hooks
- **Error Handling**: Error boundaries, try-catch blocks
- **Loading States**: Show loading spinners/skeletons
- **Error States**: User-friendly error messages

### Performance
- **Code Splitting**: Lazy load all routes
- **Image Optimization**: Use proper image formats, lazy loading
- **Query Optimization**: Use TanStack Query caching
- **Bundle Size**: Keep initial bundle small

### Accessibility
- **Semantic HTML**: Proper HTML elements
- **ARIA Labels**: Where needed
- **Keyboard Navigation**: Tab-friendly
- **Screen Reader**: Basic support

---

## 🎯 SUCCESS CRITERIA

The MVP should:
1. ✅ Be demoable to college students
2. ✅ Show all 3 verticals (Food, Stay, Travel) working
3. ✅ Allow users to browse, search, and save items
4. ✅ Have clean, modern UI that feels intuitive
5. ✅ Be extensible for future verticals
6. ✅ Use the specified tech stack correctly
7. ✅ Follow the modular architecture pattern
8. ✅ Be mobile-first and responsive

---

## 📝 NOTES FOR DEVELOPER

- **Start with Supabase setup**: Create database schema first
- **Use existing patterns**: Follow React Router, Context Provider patterns
- **Reuse components**: Use shadcn/ui components, don't reinvent
- **Mobile-first**: Design for mobile, then enhance for desktop
- **Keep it simple**: MVP focus - don't over-engineer
- **Documentation**: Add comments for complex logic
- **Testing**: At least manual testing of all flows

---

## 🚫 WHAT NOT TO BUILD (Out of Scope for MVP)

- ❌ Full payment integration (just UI placeholders)
- ❌ Complex booking flows (simple inquiry forms are enough)
- ❌ Real-time chat
- ❌ Social features (sharing, comments)
- ❌ Advanced analytics
- ❌ Push notifications (basic in-app notifications only)

---

**Focus on clarity, usability, and speed. Build a solid foundation that can grow into a full super-app!** 🚀









