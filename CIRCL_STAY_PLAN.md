# Circl Stay - Complete Planning Document

## Overview
Circl Stay is the accommodation platform component of the Circl app ecosystem, sharing the same database (Supabase) as MUJ Food Club.

---

## 1. Business Model Options for Stay

### Option A: Commission-Based (Similar to Food Club)
- **Model**: Take % of each booking transaction
- **Pros**: 
  - Scales with usage
  - Lower barrier for hosts (no upfront cost)
  - Aligns with Food Club model
- **Cons**: 
  - Variable revenue
  - Need to track all transactions
- **Suggested Rate**: 10-15% per booking

### Option B: Fixed Monthly Subscription
- **Model**: Hosts pay fixed monthly fee to list properties
- **Pros**: 
  - Predictable revenue
  - Simpler transaction handling
- **Cons**: 
  - Higher barrier for hosts
  - Doesn't scale with bookings
- **Suggested Rate**: ₹500-2000/month per property

### Option C: Hybrid Model
- **Model**: Base monthly fee + commission on bookings
- **Pros**: 
  - Predictable base revenue
  - Additional revenue from bookings
- **Cons**: 
  - More complex pricing
- **Suggested Structure**: ₹500/month + 5-10% commission

### Option D: Tiered Subscription
- **Model**: Different subscription tiers with different features
- **Basic**: Free listing, 15% commission
- **Premium**: ₹1000/month, 10% commission
- **Enterprise**: ₹3000/month, 5% commission + featured listings

### **Recommendation**: **Option A (Commission-Based)** or **Option D (Tiered)**
- Aligns with Food Club's flexible model
- Lower barrier for hosts to start
- Scales with platform growth

---

## 2. Database Schema Design

### Shared Tables (Already Exist):
- `profiles` - User profiles (shared)
- `cafes` - Can be extended or create `properties` table

### New Tables Needed:

#### `properties` (Main accommodation listings)
```sql
- id (UUID, primary key)
- host_id (UUID, foreign key to profiles)
- title (TEXT)
- description (TEXT)
- property_type (ENUM: 'room', 'apartment', 'house', 'pg', 'hostel')
- address (TEXT)
- city (TEXT)
- pincode (TEXT)
- location_coordinates (POINT/GEOGRAPHY) - for map integration
- total_rooms (INTEGER)
- available_rooms (INTEGER)
- price_per_month (DECIMAL)
- price_per_day (DECIMAL) - for short-term
- deposit_amount (DECIMAL)
- amenities (TEXT[]) - ['wifi', 'ac', 'furnished', 'parking', etc.]
- images (TEXT[]) - array of image URLs
- is_active (BOOLEAN)
- is_verified (BOOLEAN) - admin verification
- accepts_male (BOOLEAN)
- accepts_female (BOOLEAN)
- accepts_couples (BOOLEAN)
- min_stay_months (INTEGER) - minimum rental period
- max_occupancy (INTEGER) - per room
- rules (TEXT[]) - house rules
- nearby_facilities (TEXT) - description
- distance_to_muj (DECIMAL) - in km
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

#### `bookings` (Reservations)
```sql
- id (UUID, primary key)
- property_id (UUID, foreign key to properties)
- tenant_id (UUID, foreign key to profiles)
- host_id (UUID, foreign key to profiles)
- check_in_date (DATE)
- check_out_date (DATE)
- booking_type (ENUM: 'short_term', 'long_term')
- total_amount (DECIMAL)
- deposit_amount (DECIMAL)
- commission_amount (DECIMAL) - platform commission
- status (ENUM: 'pending', 'confirmed', 'cancelled', 'completed', 'disputed')
- payment_status (ENUM: 'pending', 'partial', 'paid', 'refunded')
- payment_method (TEXT)
- payment_id (TEXT) - Razorpay/PhonePe transaction ID
- special_requests (TEXT)
- cancellation_reason (TEXT)
- cancelled_at (TIMESTAMPTZ)
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

#### `property_reviews` (Ratings & Reviews)
```sql
- id (UUID, primary key)
- property_id (UUID, foreign key to properties)
- booking_id (UUID, foreign key to bookings)
- reviewer_id (UUID, foreign key to profiles)
- rating (INTEGER) - 1-5
- review_text (TEXT)
- cleanliness_rating (INTEGER)
- location_rating (INTEGER)
- value_rating (INTEGER)
- host_response_rating (INTEGER)
- is_verified_booking (BOOLEAN)
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

#### `property_inquiries` (Pre-booking questions)
```sql
- id (UUID, primary key)
- property_id (UUID, foreign key to properties)
- inquirer_id (UUID, foreign key to profiles)
- message (TEXT)
- status (ENUM: 'pending', 'responded', 'closed')
- host_response (TEXT)
- responded_at (TIMESTAMPTZ)
- created_at (TIMESTAMPTZ)
```

#### `property_favorites` (Saved properties)
```sql
- id (UUID, primary key)
- property_id (UUID, foreign key to properties)
- user_id (UUID, foreign key to profiles)
- created_at (TIMESTAMPTZ)
- UNIQUE(property_id, user_id)
```

#### `host_subscriptions` (If using subscription model)
```sql
- id (UUID, primary key)
- host_id (UUID, foreign key to profiles)
- property_id (UUID, foreign key to properties) - nullable if all properties
- subscription_tier (ENUM: 'basic', 'premium', 'enterprise')
- commission_rate (DECIMAL) - based on tier
- monthly_fee (DECIMAL)
- start_date (DATE)
- end_date (DATE)
- is_active (BOOLEAN)
- payment_status (ENUM: 'pending', 'paid', 'overdue', 'cancelled')
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

#### `property_availability` (Calendar/availability tracking)
```sql
- id (UUID, primary key)
- property_id (UUID, foreign key to properties)
- date (DATE)
- is_available (BOOLEAN)
- blocked_reason (TEXT) - if blocked by host
- created_at (TIMESTAMPTZ)
- UNIQUE(property_id, date)
```

---

## 3. Feature Set - Complete List

### For Tenants/Students:

#### Search & Discovery
- [ ] Search by location (near MUJ, specific area)
- [ ] Filter by:
  - Price range (monthly/daily)
  - Property type (room, apartment, PG, hostel)
  - Gender preference (male, female, couples)
  - Amenities (WiFi, AC, furnished, parking, etc.)
  - Distance from MUJ
  - Availability dates
- [ ] Map view (show properties on map)
- [ ] List view with photos
- [ ] Sort by: price, distance, rating, newest

#### Property Details
- [ ] Photo gallery (multiple images)
- [ ] Detailed description
- [ ] Amenities list
- [ ] Location map
- [ ] Distance to MUJ
- [ ] House rules
- [ ] Nearby facilities
- [ ] Availability calendar
- [ ] Reviews & ratings
- [ ] Host profile
- [ ] Similar properties

#### Booking Management
- [ ] Book property (short-term/long-term)
- [ ] Select check-in/check-out dates
- [ ] View booking summary
- [ ] Payment integration (Razorpay/PhonePe)
- [ ] Booking confirmation
- [ ] View booking history
- [ ] Cancel booking (with policy)
- [ ] Request modifications
- [ ] Download receipt/invoice

#### Communication
- [ ] Message host (inquiry system)
- [ ] View host responses
- [ ] Booking-related chat

#### Reviews & Ratings
- [ ] Rate property after stay
- [ ] Write detailed review
- [ ] Rate specific aspects (cleanliness, location, value, host)
- [ ] View all reviews
- [ ] Report inappropriate reviews

#### User Features
- [ ] Save favorites
- [ ] View saved properties
- [ ] Booking history
- [ ] Profile management
- [ ] Notifications (booking updates, messages)

### For Hosts/Property Owners:

#### Property Management
- [ ] Add new property listing
- [ ] Edit property details
- [ ] Upload multiple photos
- [ ] Set pricing (monthly/daily)
- [ ] Set availability calendar
- [ ] Block/unblock dates
- [ ] Manage amenities
- [ ] Set house rules
- [ ] Activate/deactivate listing
- [ ] View property analytics

#### Booking Management
- [ ] View booking requests
- [ ] Accept/reject bookings
- [ ] View confirmed bookings
- [ ] Manage check-ins/check-outs
- [ ] View booking calendar
- [ ] Cancel bookings (with policy)
- [ ] Generate invoices

#### Communication
- [ ] Respond to inquiries
- [ ] Message tenants
- [ ] Booking-related chat

#### Financial Management
- [ ] View earnings dashboard
- [ ] Payment history
- [ ] Commission breakdown
- [ ] Payout requests
- [ ] Subscription management (if applicable)
- [ ] Financial reports

#### Reviews & Ratings
- [ ] View property reviews
- [ ] Respond to reviews
- [ ] View ratings breakdown

### Admin Features:

#### Property Management
- [ ] Verify properties
- [ ] Approve/reject listings
- [ ] Edit any property
- [ ] Suspend properties
- [ ] View all properties

#### Booking Management
- [ ] View all bookings
- [ ] Resolve disputes
- [ ] Cancel bookings
- [ ] Refund management

#### User Management
- [ ] Manage hosts
- [ ] Manage tenants
- [ ] Suspend accounts
- [ ] View user activity

#### Financial Management
- [ ] View all transactions
- [ ] Commission tracking
- [ ] Payout management
- [ ] Financial reports
- [ ] Subscription management

#### Content Moderation
- [ ] Review property listings
- [ ] Moderate reviews
- [ ] Handle reports
- [ ] Content guidelines enforcement

---

## 4. Technical Architecture

### Frontend Structure:
```
circl-stay/
├── src/
│   ├── pages/
│   │   ├── Home.tsx (search/discovery)
│   │   ├── PropertyDetails.tsx
│   │   ├── BookProperty.tsx
│   │   ├── MyBookings.tsx
│   │   ├── HostDashboard.tsx
│   │   ├── AddProperty.tsx
│   │   ├── ManageProperty.tsx
│   │   └── AdminDashboard.tsx
│   ├── components/
│   │   ├── PropertyCard.tsx
│   │   ├── PropertyFilters.tsx
│   │   ├── BookingCalendar.tsx
│   │   ├── ReviewCard.tsx
│   │   └── ...
│   ├── hooks/
│   │   ├── useProperties.ts
│   │   ├── useBookings.ts
│   │   └── ...
│   └── services/
│       ├── propertyService.ts
│       ├── bookingService.ts
│       └── paymentService.ts
```

### Shared Services (with Food Club):
- Authentication (Supabase Auth)
- User Profiles (profiles table)
- Payments (Razorpay/PhonePe integration)
- Notifications (Supabase Realtime)

---

## 5. Development Roadmap

### Phase 1: Core Property Management (MVP)
**Duration: 2-3 weeks**

1. Database schema setup
2. Host: Add/Edit property
3. Tenant: Search & view properties
4. Basic booking flow
5. Payment integration
6. Simple admin dashboard

### Phase 2: Enhanced Features
**Duration: 2-3 weeks**

1. Advanced filters & search
2. Map integration
3. Availability calendar
4. Reviews & ratings
5. Messaging/inquiry system
6. Favorites

### Phase 3: Business Logic
**Duration: 1-2 weeks**

1. Commission calculation
2. Subscription management (if applicable)
3. Payout system
4. Cancellation policies
5. Dispute resolution

### Phase 4: Integration with Food Club
**Duration: 1-2 weeks**

1. Unified navigation
2. Shared user dashboard
3. Cross-service analytics
4. Unified notifications

### Phase 5: Polish & Optimization
**Duration: 1 week**

1. Performance optimization
2. UI/UX improvements
3. Mobile responsiveness
4. Testing & bug fixes

---

## 6. Key Decisions Needed

1. **Business Model**: Commission-only, Subscription-only, or Hybrid?
2. **Booking Types**: Support both short-term (daily) and long-term (monthly)?
3. **Payment Flow**: 
   - Full payment upfront?
   - Deposit + monthly installments?
4. **Cancellation Policy**: 
   - Flexible (full refund)?
   - Moderate (partial refund)?
   - Strict (no refund)?
5. **Verification**: 
   - Auto-approve listings?
   - Manual admin verification?
   - Host verification (ID, property docs)?

---

## 7. Next Steps

1. **Finalize Business Model** - Decide on commission vs subscription
2. **Create Database Schema** - Set up all tables in Supabase
3. **Build MVP** - Start with Phase 1 features
4. **Test & Iterate** - Get feedback, improve
5. **Integrate** - Connect with Food Club

---

## Questions for You:

1. **Business Model Preference?** (Commission, Subscription, or Hybrid)
2. **Booking Types?** (Daily, Monthly, or Both)
3. **Payment Structure?** (Full upfront, Deposit+Installments)
4. **Priority Features?** (What's most important for launch?)

Let me know your preferences and we can start building! 🚀





