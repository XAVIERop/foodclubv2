#!/bin/bash

# Script to list all image files that need to be uploaded to ImageKit
# This finds images using local paths (not ImageKit URLs)

echo "📋 Images That Need to Be Uploaded to ImageKit"
echo "=============================================="
echo ""

# Extract unique image paths from source code
echo "🔍 Scanning source code for image references..."
echo ""

# Find direct image paths in src attributes
echo "1️⃣ Direct Image Paths (from src attributes):"
echo "---------------------------------------------"
grep -roh "src=.*[\"']\(/[^\"']*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)\)[\"']" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -o "[\"']/[^\"']*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)[\"']" \
  | sed "s/[\"']//g" \
  | sort -u \
  | grep -v "^$" \
  | while read path; do
      echo "  $path"
    done

echo ""

# Find image paths in object properties (like cafeImages mappings)
echo "2️⃣ Image Paths in Object Mappings:"
echo "-----------------------------------"
grep -roh "['\"]\(/[^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)\)['\"]" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -o "['\"]/[^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)['\"]" \
  | sed "s/['\"]//g" \
  | sort -u \
  | grep -v "^$" \
  | grep -v "getImageUrl\|ik.imagekit.io\|data:" \
  | while read path; do
      echo "  $path"
    done

echo ""

# Find import statements
echo "3️⃣ Images from Import Statements:"
echo "-----------------------------------"
grep -roh "import.*from.*['\"][^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)['\"]" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -o "['\"][^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)['\"]" \
  | sed "s/['\"]//g" \
  | sed "s|@/assets/|/|g" \
  | sed "s|@/|/|g" \
  | sort -u \
  | while read path; do
      echo "  $path"
    done

echo ""

# Find backgroundImage paths
echo "4️⃣ Background Image Paths:"
echo "--------------------------"
grep -roh "backgroundImage.*['\"]\(/[^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)\)['\"]" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -o "['\"]/[^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)['\"]" \
  | sed "s/['\"]//g" \
  | sort -u \
  | grep -v "ik.imagekit.io" \
  | while read path; do
      echo "  $path"
    done

echo ""
echo "=============================================="
echo "📊 Summary:"
echo ""

# Create a combined unique list
ALL_IMAGES=$(cat <<'EOF' | bash
grep -roh "src=.*[\"']\(/[^\"']*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)\)[\"']" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -o "[\"']/[^\"']*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)[\"']" \
  | sed "s/[\"']//g" \
  | sort -u; \
grep -roh "['\"]\(/[^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)\)['\"]" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -o "['\"]/[^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)['\"]" \
  | sed "s/['\"]//g" \
  | sort -u \
  | grep -v "getImageUrl\|ik.imagekit.io\|data:"; \
grep -roh "import.*from.*['\"][^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)['\"]" src/ \
  --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" \
  | grep -o "['\"][^'\"]*\.\(png\|jpg\|jpeg\|webp\|svg\|gif\|avif\)['\"]" \
  | sed "s/['\"]//g" \
  | sed "s|@/assets/|/|g" \
  | sed "s|@/|/|g" \
  | sort -u
EOF
)

UNIQUE_COUNT=$(echo "$ALL_IMAGES" | sort -u | wc -l | xargs)
echo "  Total unique image paths found: $UNIQUE_COUNT"
echo ""
echo "💡 Next Steps:"
echo "  1. Upload these images to ImageKit"
echo "  2. Keep the same folder structure (e.g., /foc.png → /foc.png in ImageKit)"
echo "  3. Update code to use getImageUrl() instead of direct paths"
echo ""



