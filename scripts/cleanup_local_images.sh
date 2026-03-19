#!/bin/bash

# Cleanup Local Images After ImageKit Migration
# This script helps safely remove local images that are now on ImageKit

set -e

echo "🧹 ImageKit Migration Cleanup Script"
echo "===================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -d "public" ]; then
    echo -e "${RED}❌ Error: 'public' directory not found. Run this script from project root.${NC}"
    exit 1
fi

# Create backup directory
BACKUP_DIR="backup_images_$(date +%Y%m%d_%H%M%S)"
echo -e "${YELLOW}📦 Creating backup directory: ${BACKUP_DIR}${NC}"
mkdir -p "$BACKUP_DIR"

# List of images that can be safely moved to backup
# (These are now on ImageKit and in database)

IMAGES_TO_BACKUP=(
    # Cafe Cards
    "public/chatkara_card.png"
    "public/cookhouse_card.png"
    "public/dialog_card.jpg"
    "public/foodcourt_card.jpg"
    "public/havmor_card.jpg"
    "public/letsgolive_card.jpg"
    "public/minimeals_cardhome.png"
    "public/munchbox_card.png"
    "public/punjabitadka_card.jpg"
    "public/stardom_card.webp"
    "public/tasteofindia_card.jpg"
    "public/teatradition_card.jpeg"
    "public/thewaffleco.png"
    "public/wafflefitnfresh_card.jpeg"
    "public/china_card.png"
    
    # Cafe Logos
    "public/chatkara_logo.jpg"
    "public/chinatown_logo.png"
    "public/cookhouse_logo.jpg"
    "public/crazychef_logo.png"
    "public/dev_logo.png"
    "public/dialog_logo.JPG"
    "public/foodcourt_logo.png"
    "public/havmor_logo.png"
    "public/italianoven_logo.png"
    "public/letsgo_logo.png"
    "public/minimeals_logo.png"
    "public/munchbox_logo.png"
    "public/punjabitadka_logo.png"
    "public/soyachaap_logo.png"
    "public/stardom_logo.jpg"
    "public/tasteofind_logo.jpeg"
    "public/teatradition_logo.png"
    "public/thekitchencurry_logo.png"
    "public/wafflefit&fresh_logo.png"
    "public/zaika_logo.png"
    "public/zerodegreecafe_logo.jpg"
    
    # Banner Images
    "public/chatkara_bb.png"
    "public/cookhouse_bb.png"
    "public/minimeals_bb.png"
    
    # Promotional
    "public/chatkara_offer.jpeg"
    "public/cookhouse_offer.jpeg"
    
    # Other
    "public/pizz.png"
    "public/foc.png"
)

echo -e "${YELLOW}📋 Moving images to backup...${NC}"
moved_count=0
for img in "${IMAGES_TO_BACKUP[@]}"; do
    if [ -f "$img" ]; then
        # Preserve directory structure in backup
        backup_path="$BACKUP_DIR/$(basename "$img")"
        mv "$img" "$backup_path" 2>/dev/null && {
            echo -e "  ${GREEN}✅${NC} Moved: $(basename "$img")"
            ((moved_count++))
        } || {
            echo -e "  ${YELLOW}⚠️${NC}  Skipped (not found): $(basename "$img")"
        }
    fi
done

echo ""
echo -e "${GREEN}✅ Moved ${moved_count} images to backup${NC}"
echo ""

# Remove imagekit_upload folder if it exists
if [ -d "imagekit_upload" ]; then
    echo -e "${YELLOW}🗑️  Removing imagekit_upload folder...${NC}"
    rm -rf imagekit_upload
    echo -e "${GREEN}✅ Removed imagekit_upload folder${NC}"
    echo ""
fi

# Summary
echo "===================================="
echo -e "${GREEN}✅ Cleanup Complete!${NC}"
echo ""
echo "📦 Backup location: $BACKUP_DIR"
echo ""
echo "⚠️  IMPORTANT:"
echo "   1. Test your application thoroughly"
echo "   2. Verify all images load from ImageKit"
echo "   3. Check browser console for 404 errors"
echo "   4. Only delete backup after confirming everything works"
echo ""
echo "To restore from backup:"
echo "   cp $BACKUP_DIR/* public/"
echo ""
echo "To delete backup (after testing):"
echo "   rm -rf $BACKUP_DIR"



