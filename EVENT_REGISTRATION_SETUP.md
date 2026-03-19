# Event Registration System - Setup Guide

## Overview
Complete event registration system for Lohri event and future events with:
- Homepage banner for event promotion
- Registration form (name, email, phone, hosteller/day scholar)
- Admin dashboard for managing registrations
- CSV/Excel export functionality
- Email confirmation system

## Setup Steps

### 1. Database Migration
Run the migration to create the events system:
```sql
-- File: supabase/migrations/20250130000001_create_events_system.sql
-- Run this in Supabase SQL Editor
```

This will:
- Create `events` table
- Create `event_registrations` table
- Insert the Lohri event (Jan 13, 2026, Bannas Chowki)
- Set up RLS policies
- Create helper functions

### 2. Verify Event Creation
After running the migration, verify the event was created:
```sql
SELECT * FROM public.events WHERE is_active = true;
```

### 3. Frontend Components Created
✅ `src/components/EventBanner.tsx` - Homepage banner
✅ `src/components/EventRegistrationModal.tsx` - Registration form
✅ `src/pages/EventRegistrationsDashboard.tsx` - Admin dashboard
✅ `src/services/eventEmailService.ts` - Email service (placeholder)

### 4. Routes Added
✅ `/admin/event-registrations` - Admin dashboard route
✅ Event banner added to homepage (`src/pages/Index.tsx`)

### 5. Email Configuration (TODO)
The email service is set up but needs configuration:

**Option A: Supabase Edge Function**
1. Create a Supabase Edge Function for sending emails
2. Integrate with Resend, SendGrid, or similar service
3. Update `src/services/eventEmailService.ts` to call the edge function

**Option B: Direct Integration**
1. Add Resend/SendGrid API key to environment variables
2. Update `sendEventRegistrationEmail` function to call API directly

**For now**: Emails are logged to console. Registration still works without emails.

## Features

### Registration Form
- Pre-fills data for logged-in users
- Validates email format and phone number
- Prevents duplicate registrations (same email per event)
- Checks capacity limits
- Shows event details (date, time, location)

### Admin Dashboard
- View all registrations for an event
- Filter by status (registered, confirmed, cancelled, attended)
- Filter by accommodation type (hosteller, day scholar)
- Search by name, email, or phone
- Export to CSV/Excel
- Update registration status
- View statistics (total, hostellers, day scholars, capacity)

### Homepage Banner
- Automatically shows active events
- Displays event details (date, time, location)
- Shows registration count
- "Register for Free" button opens registration modal
- Only shows if registration is open and deadline hasn't passed

## Usage

### For Users
1. Visit homepage
2. See event banner (if event is active)
3. Click "Register for Free"
4. Fill in form (auto-filled if logged in)
5. Submit registration
6. Receive confirmation

### For Admins
1. Go to `/admin/event-registrations`
2. Select event from dropdown
3. View all registrations
4. Filter/search as needed
5. Export to CSV
6. Update registration statuses

## Database Queries

### Create New Event
```sql
INSERT INTO public.events (
  name,
  description,
  event_date,
  event_time,
  location,
  capacity,
  registration_deadline,
  is_active,
  is_registration_open
)
VALUES (
  'Event Name',
  'Event description',
  '2026-01-13',
  '18:00:00',
  'Location',
  NULL, -- NULL for unlimited
  '2026-01-12 23:59:59',
  true,
  true
);
```

### Close Registration
```sql
UPDATE public.events
SET is_registration_open = false
WHERE id = 'event-id-here';
```

### View Registrations
```sql
SELECT 
  er.*,
  e.name as event_name
FROM public.event_registrations er
JOIN public.events e ON e.id = er.event_id
WHERE er.event_id = 'event-id-here'
ORDER BY er.created_at DESC;
```

## Next Steps

1. ✅ Run database migration
2. ✅ Test registration form
3. ✅ Test admin dashboard
4. ⏳ Set up email service (Resend/SendGrid)
5. ⏳ Test email confirmations
6. ⏳ Add email templates

## Notes

- Registration is free for everyone
- No payment processing needed
- Capacity can be set to NULL for unlimited registrations
- Registration deadline is optional
- Email service is optional (registration works without it)





