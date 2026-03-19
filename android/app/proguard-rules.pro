# Capacitor ProGuard Rules

# Keep Capacitor and its internal classes
-keep class com.getcapacitor.** { *; }
-keep interface com.getcapacitor.** { *; }

# Keep Cordova plugins (if any)
-keep class org.apache.cordova.** { *; }
-keep interface org.apache.cordova.** { *; }

# Keep JavaScript interfaces
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep line numbers for better crash reporting (optional but recommended)
-keepattributes SourceFile,LineNumberTable

# If you use Google Play Services (e.g., Push Notifications)
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**
