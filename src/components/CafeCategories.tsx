import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import { applyBackgroundRemovalFilters } from '@/utils/removeImageBackground';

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
}

interface CafeCategoriesProps {
  cafes: Cafe[];
}

interface CuisineCategory {
  id: string;
  name: string;
  display_name: string;
  image_url: string;
  is_active: boolean;
  display_order: number;
}

const CafeCategories: React.FC<CafeCategoriesProps> = ({ cafes }) => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [categories, setCategories] = useState<CuisineCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch categories from database
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data, error } = await supabase
          .from('cuisine_categories')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true });

        if (error) {
          console.error('Error fetching categories:', error);
          // Fallback to empty array if error
          setCategories([]);
        } else {
          // Filter out Beverages category (no photo available)
          const filteredCategories = (data || []).filter(
            category => category.name?.toLowerCase() !== 'beverages'
          );
          setCategories(filteredCategories);
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  const handleCategoryClick = (category: CuisineCategory) => {
    // Make Waffles not clickable
    if (category.name === 'Waffles') {
      return;
    }
    navigate(`/cafes?category=${encodeURIComponent(category.name)}`);
  };

  // Don't render if loading or no categories
  if (loading) {
    return null; // Or you could show a loading skeleton
  }

  if (categories.length === 0) {
    return null; // Don't show anything if no categories
  }

  return (
    <div className={`bg-white pt-4 pb-2`}>
      <div className={`${isMobile ? '' : 'container mx-auto px-4 sm:px-6 lg:px-8'}`}>
        <div 
          className={`flex ${isMobile ? 'pl-4' : 'justify-center'} space-x-4 overflow-x-auto pb-2 scrollbar-hide`}
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
            scrollBehavior: 'smooth',
            touchAction: 'pan-x'
          }}
        >
        {categories.map((category) => {
          const isClickable = category.name !== 'Waffles';
          return (
            <div
              key={category.id}
              className={`flex-shrink-0 w-20 ${isClickable ? 'cursor-pointer hover:scale-105' : 'cursor-not-allowed opacity-60'} transition-transform`}
              onClick={() => handleCategoryClick(category)}
            >
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-2 rounded-lg overflow-hidden bg-transparent">
                  <img 
                    src={category.image_url || '/placeholder.svg'} 
                    alt={category.display_name}
                    className="w-full h-full object-cover"
                    onLoad={(e) => {
                      // Apply background removal filters when image loads
                      try {
                        applyBackgroundRemovalFilters(e.currentTarget);
                      } catch (error) {
                        // Silently fail if filter application fails
                        console.warn('Failed to apply background removal filters:', error);
                      }
                    }}
                    onError={(e) => {
                      // Fallback to placeholder if image fails to load
                      e.currentTarget.src = '/placeholder.svg';
                    }}
                  />
                </div>
                <p className="text-xs font-medium text-gray-700 truncate">{category.display_name}</p>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
};

export default CafeCategories;