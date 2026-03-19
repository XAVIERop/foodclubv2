import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import fs from 'fs';

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
    allowedHosts: [".loca.lt", "localhost"],
    headers: {
      // Temporarily relaxed for localtunnel showcasing
      'X-Content-Type-Options': 'nosniff',
      'X-XSS-Protection': '1; mode=block',
      // Cache-busting headers for development
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
  },
  // Public directory configuration
  // Images are excluded via plugin below since we use ImageKit CDN
  publicDir: 'public',
  plugins: [
    // Custom plugin to remove images from dist after build (since we use ImageKit)
    {
      name: 'remove-images-from-build',
      closeBundle() {
        const distDir = path.resolve(__dirname, 'dist');
        if (!fs.existsSync(distDir)) return;
        
        const imageExtensions = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
        const keepFiles = ['fav.png', 'favicon.ico', 'placeholder.svg'];
        const foldersToRemove = ['optimized', 'compressed']; // Remove backup/optimization folders
        
        // Remove entire folders that shouldn't be in build
        foldersToRemove.forEach(folderName => {
          const folderPath = path.join(distDir, folderName);
          if (fs.existsSync(folderPath)) {
            try {
              fs.rmSync(folderPath, { recursive: true, force: true });
              console.log(`🗑️  Removed folder from build: ${folderName}/`);
            } catch (e) {
              console.warn(`⚠️  Could not remove folder: ${folderPath}`, e);
            }
          }
        });
        
        function removeImages(dir: string) {
          const files = fs.readdirSync(dir, { withFileTypes: true });
          
          files.forEach(file => {
            const fullPath = path.join(dir, file.name);
            
            if (file.isDirectory()) {
              removeImages(fullPath);
              // Remove empty directories
              try {
                const dirFiles = fs.readdirSync(fullPath);
                if (dirFiles.length === 0) {
                  fs.rmdirSync(fullPath);
                }
              } catch (e) {
                // Directory not empty or error, skip
              }
            } else if (file.isFile()) {
              const isImage = imageExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
              const shouldKeep = keepFiles.includes(file.name);
              
              if (isImage && !shouldKeep) {
                try {
                  fs.unlinkSync(fullPath);
                  console.log(`🗑️  Removed image from build: ${path.relative(distDir, fullPath)}`);
                } catch (e) {
                  console.warn(`⚠️  Could not remove: ${fullPath}`, e);
                }
              }
            }
          });
        }
        
        removeImages(distDir);
        console.log('✅ Removed images from build (using ImageKit CDN instead)');
      }
    },
    react(),
    VitePWA({
      // Keep SW updates in waiting state; app decides safe activation timing.
      registerType: 'prompt',
      includeAssets: ['fav.png', 'chatkara_logo.jpg'],
      manifest: {
        name: 'Food Club',
        short_name: 'Food Club',
        description: 'Order food from your favorite cafes at MUJ GHS Hostel. Earn rewards with our QR-based loyalty program.',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'fav.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'fav.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg,webp}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB
        // Import push notification handlers into the generated service worker
        importScripts: ['/push-sw.js'],
        // Disable aggressive caching for HTML files
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkFirst', // Changed from CacheFirst to NetworkFirst
            options: {
              cacheName: 'supabase-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24, // Reduced from 7 days to 1 day
              },
            },
          },
          {
            urlPattern: /\.(?:html)$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'html-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60, // 1 hour for HTML files
              },
            },
          },
        ],
      },
    }),
    // Bundle analyzer (only when ANALYZE=true)
    process.env.ANALYZE && visualizer({
      filename: 'dist/bundle-analysis.html',
      open: false, // Don't auto-open, user can open manually
      gzipSize: true,
      brotliSize: true,
    }),
  ].filter(Boolean), // Remove falsy values (when ANALYZE is not set)
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Force single React instance to fix "Invalid hook call" / duplicate React
      react: path.resolve(__dirname, "./node_modules/react"),
      "react-dom": path.resolve(__dirname, "./node_modules/react-dom"),
    },
    dedupe: ['react', 'react-dom'],
  },
  build: {
    rollupOptions: {
      output: {
        // Add cache busting with timestamps
        entryFileNames: `assets/[name]-[hash].js`,
        chunkFileNames: `assets/[name]-[hash].js`,
        assetFileNames: `assets/[name]-[hash].[ext]`,
        manualChunks: {
          // Core React libraries
          vendor: ['react', 'react-dom'],
          
          // Supabase
          supabase: ['@supabase/supabase-js'],
          
          // UI Components - split by usage
          'ui-core': [
            '@radix-ui/react-slot',
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-popover',
            '@radix-ui/react-tooltip'
          ],
          'ui-forms': [
            '@radix-ui/react-select',
            '@radix-ui/react-checkbox',
            '@radix-ui/react-radio-group',
            '@radix-ui/react-switch',
            '@radix-ui/react-label'
          ],
          'ui-layout': [
            '@radix-ui/react-tabs',
            '@radix-ui/react-accordion',
            '@radix-ui/react-collapsible',
            '@radix-ui/react-separator'
          ],
          'ui-navigation': [
            '@radix-ui/react-navigation-menu',
            '@radix-ui/react-menubar',
            '@radix-ui/react-context-menu'
          ],
          'ui-display': [
            '@radix-ui/react-avatar',
            '@radix-ui/react-progress',
            '@radix-ui/react-scroll-area',
            '@radix-ui/react-alert-dialog',
            '@radix-ui/react-hover-card'
          ],
          
          // Router
          router: ['react-router-dom'],
          
          // Charts and analytics - REMOVED: Now lazy loaded in POSAnalytics
          // charts: ['recharts'], // Lazy loaded to save ~100KB on initial load
          
          // Utilities
          utils: ['clsx', 'tailwind-merge', 'class-variance-authority'],
          
          // Icons
          icons: ['lucide-react'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
    target: 'esnext',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', '@supabase/supabase-js', 'date-fns'],
  },
});
