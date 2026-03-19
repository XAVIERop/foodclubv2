# 📱 Build Test APK in Android Studio

## 🚀 **Quick Steps**

### **Method 1: Build APK in Android Studio (Easiest)**

1. **Open Android Studio** (should already be open)

2. **Wait for Gradle Sync**
   - Android Studio will sync the project automatically
   - Wait for "Gradle sync finished" at the bottom

3. **Build APK**
   - Click **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
   - Or use shortcut: `Ctrl+Shift+A` (Mac: `Cmd+Shift+A`) → type "Build APK"

4. **Wait for Build**
   - Build progress shown at bottom
   - Should take 1-2 minutes

5. **Locate APK**
   - When build completes, click **"locate"** in the notification
   - Or find it at: `android/app/build/outputs/apk/debug/app-debug.apk`

6. **Install APK**
   - **Option A**: Transfer to phone and install
   - **Option B**: Use ADB: `adb install android/app/build/outputs/apk/debug/app-debug.apk`

---

### **Method 2: Run Directly on Device/Emulator**

1. **Connect Device or Start Emulator**
   - Connect Android phone via USB (enable USB debugging)
   - OR start an emulator from Device Manager

2. **Select Device**
   - Top toolbar → Select your device from dropdown

3. **Click Run Button** (▶️ green play button)
   - Or press `Shift + F10` (Windows/Linux) or `Ctrl + R` (Mac)

4. **App Installs Automatically**
   - Android Studio builds and installs automatically
   - App opens on device

---

## 📋 **Step-by-Step Guide**

### **Step 1: Open Android Studio**
- Project should already be open in `android/` folder
- If not: File → Open → Select `android` folder

### **Step 2: Wait for Gradle Sync**
- Bottom right: "Gradle sync in progress..."
- Wait until it says "Gradle sync finished"

### **Step 3: Build Debug APK**

**Option A: Via Menu**
1. Click **Build** in top menu
2. Select **Build Bundle(s) / APK(s)**
3. Select **Build APK(s)**

**Option B: Via Terminal in Android Studio**
1. Open terminal at bottom
2. Run: `./gradlew assembleDebug`
3. APK will be at: `app/build/outputs/apk/debug/app-debug.apk`

### **Step 4: Find Your APK**

After build completes:
- **Notification**: Click "locate" link
- **Or navigate**: `android/app/build/outputs/apk/debug/app-debug.apk`

### **Step 5: Install on Device**

**Via ADB (if device connected):**
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

**Via File Transfer:**
1. Copy APK to phone
2. Open file manager on phone
3. Tap APK file
4. Allow "Install from unknown sources" if prompted
5. Tap Install

---

## 🎯 **Recommended: Run Directly**

**Easiest way to test:**

1. **Connect your Android phone** via USB
2. **Enable USB Debugging**:
   - Settings → About Phone → Tap "Build Number" 7 times
   - Settings → Developer Options → Enable "USB Debugging"
3. **In Android Studio**: Click the green **Run** button (▶️)
4. **Select your device** from the dropdown
5. **App builds and installs automatically**

---

## ✅ **What You'll Get**

- **Debug APK**: ~71 MB (current)
- **Location**: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Ready to install** on any Android device

---

## 🐛 **Troubleshooting**

**"Gradle sync failed"**
- File → Invalidate Caches → Restart
- File → Sync Project with Gradle Files

**"No device found"**
- Check USB connection
- Enable USB debugging on phone
- Run: `adb devices` to verify connection

**"Build failed"**
- Check error message
- Usually Java version issue (Android Studio handles this)

---

**Ready? Open Android Studio and click the Run button!** ▶️


