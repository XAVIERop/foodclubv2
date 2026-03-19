import React, { useState } from 'react';
import SearchBar from './SearchBar';
import MobilePromotionalBanners from './MobilePromotionalBanners';
import MobileCafeSlideList from './MobileCafeSlideList';
import MobileFeaturedCafeCarousel from './MobileFeaturedCafeCarousel';
import { FeaturedCafeGrid } from './FeaturedCafeGrid';
import CafeIconGrid from './CafeIconGrid';
import CafeCategories from './CafeCategories';
import { Button } from './ui/button';
import { shouldUserSeeCafe } from '@/utils/residencyUtils';

interface Cafe {
  id: string;
  name: string;
  type: string;
  description: string;
  location: string;
  phone: string;
  hours: string;
  accepting_orders: boolean;
  average_rating: number | null;
  total_ratings: number | null;
  cuisine_categories: string[] | null;
  priority: number | null;
  location_scope?: 'ghs' | 'off_campus';
  slug?: string;
  image_url?: string | null;
}

interface MobileLayoutProps {
  cafes: Cafe[];
  onBlockChange: (block: string) => void;
  selectedBlock: string;
  profile?: any; // User profile for scope filtering
}

const MobileLayout: React.FC<MobileLayoutProps> = ({ 
  cafes, 
  onBlockChange, 
  selectedBlock,
  profile
}) => {
  // Filter cafes based on user scope only (no filter buttons)
  const filteredCafes = cafes.filter(cafe => shouldUserSeeCafe(profile, cafe));
  return (
    <div className="min-h-screen bg-gray-50 pb-24 pt-16">
      {/* Top Section with White Background - Extends to Categories */}
      <div className="bg-white pt-14 rounded-b-3xl" style={{ marginTop: '-1px' }}>
        {/* Search Bar - Same functionality as desktop */}
        <SearchBar />

        {/* What's on your mind? section - Categories */}
        <div className="pb-4">
          <CafeCategories cafes={cafes} />
        </div>
      </div>

      {/* Promotional Banners */}
      <MobilePromotionalBanners visibleCafes={filteredCafes} />

      {/* Featured Cafes Slide List */}
      <MobileCafeSlideList cafes={filteredCafes} />

      {/* Explore all cafes nearby section */}
      <div className="px-4 py-4 bg-white">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 text-left">
          Explore all cafes nearby!
        </h2>
        
        {/* Cafe Icon Grid - HIDDEN */}
        {/* {filteredCafes.length > 0 && (
          <CafeIconGrid cafes={filteredCafes} />
        )} */}
      </div>

      {/* Featured Cafe Grid - Top 6 cafes with Show All button */}
      <div className="px-4 py-4">
        <FeaturedCafeGrid cafes={filteredCafes} />
      </div>

      {/* Featured Cafe Carousel - Below Show All Cafes button */}
      <div className="py-4 bg-white">
        <MobileFeaturedCafeCarousel cafes={filteredCafes} title="Featured this week" />
      </div>

      {/* Bottom Spacing - Increased for proper mobile scrolling and navigation */}
      <div className="h-32 pb-safe"></div>
    </div>
  );
};

export default MobileLayout;
