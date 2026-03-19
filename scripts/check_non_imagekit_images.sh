#!/bin/bash

# Quick script to find images NOT using ImageKit
# Usage: ./scripts/check_non_imagekit_images.sh

echo "🔍 Finding images NOT using ImageKit..."
echo "=========================================="
echo ""

echo "1️⃣ Direct image paths (should use getImageUrl()):"
echo "---------------------------------------------------"
grep -rn "src=.*[\"']/.*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -v "getImageUrl\|ik.imagekit.io\|data:\|placeholder" \
  | sed 's/^/  /'

echo ""
echo "2️⃣ Hardcoded ImageKit URLs (should use getImageUrl()):"
echo "--------------------------------------------------------"
grep -rn "https://ik.imagekit.io" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -v "getImageUrl\|getOptimizedImageUrl" \
  | sed 's/^/  /'

echo ""
echo "3️⃣ require() statements with images:"
echo "--------------------------------------"
grep -rn "require.*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | sed 's/^/  /'

echo ""
echo "4️⃣ import statements with images:"
echo "-----------------------------------"
grep -rn "import.*from.*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | sed 's/^/  /'

echo ""
echo "✅ Summary:"
echo "Files using ImageKit functions (getImageUrl, getOptimizedImageUrl):"
grep -rl "getImageUrl\|getOptimizedImageUrl" src/ --include="*.tsx" --include="*.ts" | wc -l | xargs echo "  Count:"



