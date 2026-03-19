# 📦 Shared Dependencies Analysis

## 🎯 **Root Package.json Strategy**

Since both Food Club and Transport use the same tech stack, we can hoist most dependencies to the root `package.json`.

---

## 📋 **Root Dependencies** (Shared)

```json
{
  "dependencies": {
    // React Core
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    
    // Routing
    "react-router-dom": "^6.30.1",
    
    // Backend
    "@supabase/supabase-js": "^2.86.2",
    
    // State Management
    "@tanstack/react-query": "^5.87.4",
    "@tanstack/react-query-devtools": "^5.87.4",
    
    // UI Components - Radix UI
    "@radix-ui/react-accordion": "^1.2.11",
    "@radix-ui/react-alert-dialog": "^1.1.14",
    "@radix-ui/react-aspect-ratio": "^1.1.7",
    "@radix-ui/react-avatar": "^1.1.10",
    "@radix-ui/react-checkbox": "^1.3.2",
    "@radix-ui/react-collapsible": "^1.1.11",
    "@radix-ui/react-context-menu": "^2.2.15",
    "@radix-ui/react-dialog": "^1.1.14",
    "@radix-ui/react-dropdown-menu": "^2.1.15",
    "@radix-ui/react-hover-card": "^1.1.14",
    "@radix-ui/react-label": "^2.1.7",
    "@radix-ui/react-menubar": "^1.1.15",
    "@radix-ui/react-navigation-menu": "^1.2.13",
    "@radix-ui/react-popover": "^1.1.14",
    "@radix-ui/react-progress": "^1.1.7",
    "@radix-ui/react-radio-group": "^1.3.7",
    "@radix-ui/react-scroll-area": "^1.2.9",
    "@radix-ui/react-select": "^2.2.5",
    "@radix-ui/react-separator": "^1.1.7",
    "@radix-ui/react-slider": "^1.3.5",
    "@radix-ui/react-slot": "^1.2.3",
    "@radix-ui/react-switch": "^1.2.5",
    "@radix-ui/react-tabs": "^1.1.12",
    "@radix-ui/react-toast": "^1.2.14",
    "@radix-ui/react-toggle": "^1.1.9",
    "@radix-ui/react-toggle-group": "^1.1.10",
    "@radix-ui/react-tooltip": "^1.2.7",
    
    // Icons
    "lucide-react": "^0.462.0",
    
    // Forms
    "react-hook-form": "^7.61.1",
    "@hookform/resolvers": "^3.10.0",
    
    // Utilities
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.6.0",
    "class-variance-authority": "^0.7.1",
    "date-fns": "^3.6.0",
    "zod": "^3.25.76",
    
    // UI Utilities
    "cmdk": "^1.1.1",
    "embla-carousel-react": "^8.6.0",
    "input-otp": "^1.4.2",
    "next-themes": "^0.3.0",
    "react-day-picker": "^8.10.1",
    "react-resizable-panels": "^2.1.9",
    "sonner": "^1.7.4",
    "vaul": "^0.9.9",
    
    // Charts (used by Food Club, might be used by Transport)
    "recharts": "^2.15.4"
  },
  "devDependencies": {
    // Build Tools
    "vite": "^5.4.19",
    "@vitejs/plugin-react-swc": "^3.11.0",
    "typescript": "^5.8.3",
    
    // Linting
    "eslint": "^9.32.0",
    "@eslint/js": "^9.32.0",
    "eslint-plugin-react-hooks": "^5.2.0",
    "eslint-plugin-react-refresh": "^0.4.20",
    "typescript-eslint": "^8.38.0",
    "globals": "^15.15.0",
    
    // Styling
    "tailwindcss": "^3.4.17",
    "tailwindcss-animate": "^1.0.7",
    "@tailwindcss/typography": "^0.5.16",
    "autoprefixer": "^10.4.21",
    "postcss": "^8.5.6",
    
    // Types
    "@types/node": "^22.18.12",
    "@types/react": "^18.3.23",
    "@types/react-dom": "^18.3.7"
  }
}
```

---

## 📦 **Food Club Specific Dependencies**

```json
{
  "dependencies": {
    // Mobile
    "@capacitor/android": "^7.4.4",
    "@capacitor/app": "^7.1.0",
    "@capacitor/camera": "^7.0.2",
    "@capacitor/cli": "^7.4.4",
    "@capacitor/core": "^7.4.4",
    "@capacitor/filesystem": "^7.1.5",
    "@capacitor/haptics": "^7.0.2",
    "@capacitor/ios": "^7.4.4",
    "@capacitor/keyboard": "^7.0.3",
    "@capacitor/network": "^7.0.2",
    "@capacitor/push-notifications": "^7.0.3",
    "@capacitor/share": "^7.0.2",
    "@capacitor/splash-screen": "^7.0.3",
    "@capacitor/status-bar": "^7.0.3",
    
    // Food Club Specific
    "imagekit": "^6.0.0",
    "qrcode": "^1.5.4",
    "@types/qrcode": "^1.5.5",
    "react-onesignal": "^3.4.0",
    "form-data": "^4.0.4",
    "node-fetch": "^3.3.2",
    "@vercel/speed-insights": "^1.2.0",
    "pdf-lib": "^1.17.1",
    "sharp": "^0.34.3",
    "terser": "^5.44.0",
    "vite-plugin-pwa": "^1.0.3",
    "rollup-plugin-visualizer": "^6.0.5"
  }
}
```

---

## 📦 **Transport Specific Dependencies**

```json
{
  "dependencies": {
    // Transport might have specific deps
    // (none identified from package.json)
  },
  "devDependencies": {
    // Dev tool (can be removed)
    "lovable-tagger": "^1.1.11"
  }
}
```

---

## 🎯 **Benefits of Hoisting**

1. **Single Version** - One version of each dependency
2. **Smaller node_modules** - Shared deps installed once
3. **Faster Installs** - Less to download
4. **Consistent Versions** - No version conflicts
5. **Easier Updates** - Update once, works everywhere

---

## 📋 **Package-Specific Dependencies**

Each package only needs:
- Module-specific dependencies
- Dependencies not shared with others

**Example:**
- Food Club: Capacitor, ImageKit, QR codes
- Transport: (none identified yet)
- Core: Supabase, TanStack Query
- Shared UI: Radix UI components

---

**This strategy maximizes code sharing and minimizes duplication!** 🎯


