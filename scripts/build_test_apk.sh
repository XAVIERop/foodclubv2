#!/bin/bash
# =====================================================
# BUILD TEST APK FOR TESTING
# =====================================================
# This builds a release APK that can be installed for testing
# =====================================================

echo "🚀 Building test APK..."

# Navigate to android directory
cd android

# Build release APK (unsigned - fine for testing)
echo "📦 Building release APK..."
./gradlew assembleRelease

# Check if build was successful
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Build successful!"
    echo ""
    echo "📱 APK Location:"
    echo "   android/app/build/outputs/apk/release/app-release-unsigned.apk"
    echo ""
    echo "📋 Next steps:"
    echo "   1. Transfer APK to your Android device"
    echo "   2. Enable 'Install from unknown sources' in device settings"
    echo "   3. Tap the APK file to install"
    echo ""
    echo "💡 Or install directly via ADB:"
    echo "   adb install android/app/build/outputs/apk/release/app-release-unsigned.apk"
else
    echo "❌ Build failed. Check errors above."
    exit 1
fi


