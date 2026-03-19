# 📱 Unified Push Notifications Setup Guide

## Overview

This guide explains how to set up push notifications that work on both **Web** and **Android** with sound/ring alerts.

## Architecture

- **Web**: Uses OneSignal (browser push notifications)
- **Android**: Uses Capacitor Push Notifications → FCM (Firebase Cloud Messaging)
- **Unified Service**: Automatically detects platform and uses the right method
- **Edge Function**: Sends notifications to both web and native tokens via OneSignal API

---

## ✅ Step 1: Database Migration

Run this SQL script in Supabase SQL Editor:

```sql
-- File: scripts/update_push_subscriptions_for_unified_service.sql
```

This will:
- Rename `player_id` column to `token` (more generic)
- Add `platform` column ('web', 'android', 'ios')
- Update indexes for better performance

---

## ✅ Step 2: Create RPC Function

Run this SQL script in Supabase SQL Editor:

```sql
-- File: scripts/create_get_cafe_staff_push_subscriptions_rpc.sql
```

This creates a function to fetch push subscriptions for cafe staff.

---

## ✅ Step 3: Firebase Setup (For Android)

### 3.1 Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create new project: "MUJ Food Club"
3. Enable **Cloud Messaging (FCM)**

### 3.2 Add Android App to Firebase

1. In Firebase Console, click **"Add app"** → **Android**
2. **Package name**: `in.mujfoodclub.app`
3. Download `google-services.json`
4. Place it in: `android/app/google-services.json`

### 3.3 Configure Android Build

Update `android/app/build.gradle`:

```gradle
// Add at the top
apply plugin: 'com.google.gms.google-services'

// In dependencies section, add:
dependencies {
    // ... existing dependencies ...
    implementation platform('com.google.firebase:firebase-bom:32.7.0')
    implementation 'com.google.firebase:firebase-messaging'
}
```

Update `android/build.gradle`:

```gradle
buildscript {
    dependencies {
        // ... existing dependencies ...
        classpath 'com.google.gms:google-services:4.4.0'
    }
}
```

### 3.4 Sync Android Project

```bash
npm run build
npx cap sync android
```

---

## ✅ Step 4: OneSignal Configuration

### 4.1 OneSignal Dashboard Setup

1. Go to [OneSignal Dashboard](https://app.onesignal.com)
2. Select your app (or create new)
3. Go to **Settings** → **Platforms**
4. Enable **Android (FCM)**
5. Upload your Firebase Server Key:
   - Go to Firebase Console → Project Settings → Cloud Messaging
   - Copy **Server Key**
   - Paste in OneSignal → Android Platform Settings

### 4.2 Environment Variables

**For Web (Vercel/Production):**
```env
VITE_ONESIGNAL_APP_ID=your-onesignal-app-id
VITE_ENABLE_PUSH_NOTIFICATIONS=true
```

**For Supabase Edge Function:**
```env
ONESIGNAL_APP_ID=your-onesignal-app-id
ONESIGNAL_REST_API_KEY=your-onesignal-rest-api-key
```

---

## ✅ Step 5: Deploy Edge Function

```bash
supabase functions deploy send-push-notification
```

---

## ✅ Step 6: Test the Setup

### Web Testing

1. Open web app in browser
2. Grant notification permission
3. Place a test order
4. Should receive notification with sound

### Android Testing

1. Build Android app:
   ```bash
   npm run build
   npx cap sync android
   npm run cap:open:android
   ```

2. Run on device/emulator
3. Grant notification permission when prompted
4. Place a test order
5. Should receive notification with sound/ring

---

## 🔔 How It Works

### For New Orders (Critical Notifications)

1. **Order placed** → `Checkout.tsx` calls Edge Function
2. **Edge Function**:
   - Fetches all cafe staff push subscriptions
   - Separates web tokens (OneSignal) and native tokens (FCM)
   - Sends to OneSignal API with:
     - `sound: 'default'` (plays ring/sound)
     - `priority: 10` (wakes phone from sleep)
     - `android_channel_id: 'high_priority_channel'` (Android)
     - `ios_sound: 'default'` (iOS)
3. **OneSignal delivers**:
   - Web: Browser push notification with sound
   - Android: FCM notification with sound (via OneSignal)
   - iOS: APNs notification with sound (via OneSignal)

### Sound/Ring Behavior

- **Phone ON + App Open**: Notification appears with sound ✅
- **Phone ON + App Background**: Notification wakes phone, plays sound ✅
- **Phone ON + Screen Locked**: Notification wakes screen, plays sound ✅
- **Phone OFF**: Notification queued, delivered when phone turns on (no sound until phone is on)

---

## 📱 Android-Specific Notes

### Notification Channels

Android requires notification channels for different priority levels. The code uses `high_priority_channel` for critical notifications.

To customize, update `android/app/src/main/res/values/strings.xml`:

```xml
<resources>
    <string name="default_notification_channel_id">high_priority_channel</string>
</resources>
```

### Permissions

Android automatically requests notification permission when app first runs (handled by Capacitor).

---

## 🐛 Troubleshooting

### Web Notifications Not Working

1. Check browser permission: `chrome://settings/content/notifications`
2. Check OneSignal App ID in `.env.local`
3. Check browser console for errors
4. Verify service worker is registered

### Android Notifications Not Working

1. Check Firebase `google-services.json` is in correct location
2. Check Firebase Server Key is added to OneSignal
3. Check Android app has notification permission
4. Check device logs: `adb logcat | grep -i "push\|notification\|fcm"`

### No Sound/Ring

1. Check device Do Not Disturb settings
2. Check app notification settings in device Settings
3. Verify `sound: 'default'` is in notification payload
4. Check notification channel priority (Android)

---

## 📊 Database Schema

### push_subscriptions Table

```sql
- id: UUID (primary key)
- user_id: UUID (references profiles)
- token: TEXT (OneSignal player_id for web, FCM token for native)
- platform: TEXT ('web', 'android', 'ios')
- device_type: TEXT
- browser: TEXT
- preferences: JSONB
- is_active: BOOLEAN
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

---

## 🚀 Next Steps

1. ✅ Run database migration
2. ✅ Create RPC function
3. ✅ Set up Firebase for Android
4. ✅ Configure OneSignal
5. ✅ Deploy Edge Function
6. ✅ Test on web
7. ✅ Test on Android device

---

## 💡 Key Benefits

- ✅ **Single codebase** - Same code works for web and Android
- ✅ **Sound alerts** - Notifications ring even when phone is in background
- ✅ **High priority** - Wakes phone from sleep
- ✅ **Unified service** - Automatically detects platform
- ✅ **OneSignal handles delivery** - No need for separate FCM setup in code

---

**Ready to test!** 🎉



