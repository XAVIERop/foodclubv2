# 📦 Build Android App Bundle (AAB) for Play Store

## 🎯 **Quick Start: Build AAB**

You have **two options** to build the AAB:

---

## **Option 1: Using Android Studio (Recommended - Easiest)**

Android Studio has Java bundled, so this is the easiest method.

### **Steps:**

1. **Open Android Studio**
   ```bash
   npm run cap:open:android
   ```

2. **Wait for Gradle Sync**
   - Android Studio will sync automatically
   - Wait for "Gradle sync finished" at bottom

3. **Build AAB**
   - Click **Build** → **Generate Signed Bundle / APK**
   - Select **"Android App Bundle"**
   - Click **Next**
   - Select **release** build variant
   - Click **Next**

4. **Select Keystore**
   - **Key store path:** `android/app/mujfoodclub-release.keystore`
   - **Key store password:** [Your keystore password]
   - **Key alias:** `mujfoodclub`
   - **Key password:** [Your key password]
   - Click **Next**

5. **Select Output Location**
   - Choose where to save AAB (or use default)
   - Click **Create**

6. **Wait for Build**
   - Build progress shown at bottom
   - Takes 2-5 minutes

7. **Locate AAB**
   - When complete, click **"locate"** in notification
   - Or find at: `android/app/release/app-release.aab`
   - **File size:** Should be ~15-25 MB

---

## **Option 2: Using Command Line (Requires Java 21)**

If you have Java 21 installed, you can build from command line.

### **Check Java Version:**
```bash
java -version
```

### **If Java 21 Not Installed:**

**Install Java 21:**
```bash
# Using Homebrew (Mac)
brew install openjdk@21

# Set JAVA_HOME
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
```

**Or download from:**
- https://adoptium.net/ (Temurin JDK 21)
- https://www.oracle.com/java/technologies/downloads/#java21

### **Build AAB:**
```bash
cd android
./gradlew bundleRelease
```

### **Locate AAB:**
```
android/app/build/outputs/bundle/release/app-release.aab
```

---

## ✅ **Verify AAB**

After building, verify the AAB:

```bash
# Check file exists
ls -lh android/app/build/outputs/bundle/release/app-release.aab

# Check file size (should be 15-25 MB)
# Check it's not corrupted
```

---

## 📤 **Next Steps**

Once you have the AAB file:

1. **Go to Play Console:** https://play.google.com/console
2. **Create app** (if not done)
3. **Upload AAB** in Production → Releases
4. **Complete store listing** (screenshots, description, etc.)
5. **Submit for review**

See `docs/PLAY_STORE_DEPLOYMENT_GUIDE.md` for complete deployment steps.

---

## ⚠️ **Troubleshooting**

### **Error: Java 21 Not Found**
- **Solution:** Use Android Studio (Option 1) - it has Java bundled
- **Or:** Install Java 21 (see above)

### **Error: Keystore Not Found**
- **Check:** `android/app/mujfoodclub-release.keystore` exists
- **If missing:** You'll need to generate a new keystore

### **Error: Gradle Sync Failed**
- **Solution:** Open Android Studio and let it sync
- **Or:** Run `cd android && ./gradlew --refresh-dependencies`

### **Build Takes Too Long**
- **First build:** 5-10 minutes (normal)
- **Subsequent builds:** 2-5 minutes
- **Tip:** Use Android Studio for faster builds

---

## 💡 **Recommendation**

**Use Android Studio (Option 1)** because:
- ✅ Java is bundled (no installation needed)
- ✅ Visual interface (easier to use)
- ✅ Better error messages
- ✅ Can test on emulator before building
- ✅ Can build APK and AAB from same interface

---

**Ready to build? Open Android Studio and follow Option 1!** 🚀


## 🎯 **Quick Start: Build AAB**

You have **two options** to build the AAB:

---

## **Option 1: Using Android Studio (Recommended - Easiest)**

Android Studio has Java bundled, so this is the easiest method.

### **Steps:**

1. **Open Android Studio**
   ```bash
   npm run cap:open:android
   ```

2. **Wait for Gradle Sync**
   - Android Studio will sync automatically
   - Wait for "Gradle sync finished" at bottom

3. **Build AAB**
   - Click **Build** → **Generate Signed Bundle / APK**
   - Select **"Android App Bundle"**
   - Click **Next**
   - Select **release** build variant
   - Click **Next**

4. **Select Keystore**
   - **Key store path:** `android/app/mujfoodclub-release.keystore`
   - **Key store password:** [Your keystore password]
   - **Key alias:** `mujfoodclub`
   - **Key password:** [Your key password]
   - Click **Next**

5. **Select Output Location**
   - Choose where to save AAB (or use default)
   - Click **Create**

6. **Wait for Build**
   - Build progress shown at bottom
   - Takes 2-5 minutes

7. **Locate AAB**
   - When complete, click **"locate"** in notification
   - Or find at: `android/app/release/app-release.aab`
   - **File size:** Should be ~15-25 MB

---

## **Option 2: Using Command Line (Requires Java 21)**

If you have Java 21 installed, you can build from command line.

### **Check Java Version:**
```bash
java -version
```

### **If Java 21 Not Installed:**

**Install Java 21:**
```bash
# Using Homebrew (Mac)
brew install openjdk@21

# Set JAVA_HOME
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
```

**Or download from:**
- https://adoptium.net/ (Temurin JDK 21)
- https://www.oracle.com/java/technologies/downloads/#java21

### **Build AAB:**
```bash
cd android
./gradlew bundleRelease
```

### **Locate AAB:**
```
android/app/build/outputs/bundle/release/app-release.aab
```

---

## ✅ **Verify AAB**

After building, verify the AAB:

```bash
# Check file exists
ls -lh android/app/build/outputs/bundle/release/app-release.aab

# Check file size (should be 15-25 MB)
# Check it's not corrupted
```

---

## 📤 **Next Steps**

Once you have the AAB file:

1. **Go to Play Console:** https://play.google.com/console
2. **Create app** (if not done)
3. **Upload AAB** in Production → Releases
4. **Complete store listing** (screenshots, description, etc.)
5. **Submit for review**

See `docs/PLAY_STORE_DEPLOYMENT_GUIDE.md` for complete deployment steps.

---

## ⚠️ **Troubleshooting**

### **Error: Java 21 Not Found**
- **Solution:** Use Android Studio (Option 1) - it has Java bundled
- **Or:** Install Java 21 (see above)

### **Error: Keystore Not Found**
- **Check:** `android/app/mujfoodclub-release.keystore` exists
- **If missing:** You'll need to generate a new keystore

### **Error: Gradle Sync Failed**
- **Solution:** Open Android Studio and let it sync
- **Or:** Run `cd android && ./gradlew --refresh-dependencies`

### **Build Takes Too Long**
- **First build:** 5-10 minutes (normal)
- **Subsequent builds:** 2-5 minutes
- **Tip:** Use Android Studio for faster builds

---

## 💡 **Recommendation**

**Use Android Studio (Option 1)** because:
- ✅ Java is bundled (no installation needed)
- ✅ Visual interface (easier to use)
- ✅ Better error messages
- ✅ Can test on emulator before building
- ✅ Can build APK and AAB from same interface

---

**Ready to build? Open Android Studio and follow Option 1!** 🚀











