# 📱 Testing with Android Studio (Step-by-Step)

## ✅ **Quick Start**

Since you have Android Studio, you can test the app right now!

---

## 🚀 **Step 1: Sync and Open Project**

```bash
# Build the optimized web app
npm run build

# Sync with Capacitor
npx cap sync android

# Open in Android Studio
npm run cap:open:android
```

**What happens:**
- Android Studio opens
- Project loads (wait for Gradle sync - takes 2-5 minutes first time)
- You'll see the Android project structure

---

## 📱 **Step 2: Create/Start Emulator**

### **Option A: Create New Emulator**

1. In Android Studio, click **"Device Manager"** (top toolbar, phone icon)
2. Click **"Create Device"**
3. Choose a phone:
   - **Recommended**: Pixel 7 or Pixel 6
   - **API Level**: 33 or 34 (Android 13/14)
4. Click **"Next"**
5. Download system image if needed (click **"Download"**)
6. Click **"Finish"**

### **Option B: Use Existing Emulator**

1. In **Device Manager**, find your emulator
2. Click **▶️ Play** button to start it
3. Wait for emulator to boot (30-60 seconds)

---

## ▶️ **Step 3: Run the App**

1. **Select your emulator** from device dropdown (top toolbar)
   - Should show your emulator name (e.g., "Pixel 7 API 34")

2. **Click the green Run button** (▶️) or press `Shift + F10`

3. **Wait for build:**
   - First build: 2-5 minutes
   - Subsequent builds: 30-60 seconds
   - Progress shown in bottom status bar

4. **App launches!** 🎉

---

## 🧪 **Step 4: Test the App**

### **Basic Functionality:**

- [ ] **App opens** without crashing
- [ ] **Homepage loads** with cafes
- [ ] **Images load** from ImageKit (check network)
- [ ] **Navigation works** (can click cafes, menus)
- [ ] **Login/Signup** works
- [ ] **Cart** works
- [ ] **Order placement** works

### **Check App Size:**

1. In emulator: **Settings** → **Apps** → **MUJ Food Club**
2. Check **Storage** size
3. **Expected**: ~15-20 MB (down from 71 MB!)

### **Check Image Loading:**

1. Open **Chrome** on your computer
2. Go to: `chrome://inspect`
3. Find your app under "Remote Target"
4. Click **"inspect"**
5. Go to **Network** tab
6. Navigate in app
7. Images should load from `ik.imagekit.io`

---

## 📊 **What to Verify**

### **✅ App Size Optimization:**

| Check | Expected | How to Verify |
|-------|----------|---------------|
| **APK Size** | ~15-20 MB | Check file size in `android/app/build/outputs/apk/` |
| **Installed Size** | ~15-20 MB | Settings → Apps → MUJ Food Club → Storage |
| **Images in Build** | 0 (except fav.png) | Images load from ImageKit, not bundled |

### **✅ ImageKit Integration:**

- Images load from `ik.imagekit.io` URLs
- No images in APK (except fav.png)
- Images appear correctly in app

---

## 🐛 **Troubleshooting**

### **Gradle Sync Failed:**

1. **File** → **Invalidate Caches** → **Restart**
2. **File** → **Sync Project with Gradle Files**
3. Wait for sync to complete

### **App Crashes on Launch:**

1. Open **Logcat** tab (bottom of Android Studio)
2. Look for red error messages
3. Check if Supabase URL is correct in environment
4. Verify network connection in emulator

### **White Screen:**

1. Open Chrome: `chrome://inspect`
2. Find your app
3. Click **"inspect"**
4. Check **Console** for errors
5. Check **Network** tab for failed requests

### **Images Not Loading:**

1. Check internet connection in emulator
2. Verify ImageKit URL in `.env` file
3. Check Network tab in Chrome DevTools
4. Images should load from `ik.imagekit.io`

### **Build Fails:**

1. Check **Build** tab (bottom) for errors
2. Try: **Build** → **Clean Project**
3. Then: **Build** → **Rebuild Project**

---

## 🎯 **Quick Commands**

```bash
# Build and sync
npm run build && npx cap sync android

# Open Android Studio
npm run cap:open:android

# Check APK size (after building)
ls -lh android/app/build/outputs/apk/release/app-release.apk

# View logs
adb logcat | grep -i "foodclub"
```

---

## ✅ **Success Checklist**

After testing, you should have:

- [x] App runs on emulator
- [x] App size is ~15-20 MB (not 71 MB)
- [x] Images load from ImageKit
- [x] All features work correctly
- [x] No crashes or errors

---

## 🚀 **Next Steps**

Once testing is successful:

1. **Build Release APK** for distribution
2. **Test on real device** (when you have one)
3. **Prepare for Play Store** submission

---

**Ready to test?** Run:
```bash
npm run build && npx cap sync android && npm run cap:open:android
```

Then follow the steps above! 🎉



