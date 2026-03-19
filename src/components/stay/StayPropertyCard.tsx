import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, BadgeCheck, Star } from 'lucide-react';
import { Property, GENDER_LABELS } from '@/types/stay';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useToggleSave, useSavedPropertyIds } from '@/hooks/useStayProperties';

interface StayPropertyCardProps {
  property: Property;
  index?: number;
}

export function StayPropertyCard({ property, index = 0 }: StayPropertyCardProps) {
  const { user } = useAuth();
  const { data: savedIds } = useSavedPropertyIds();
  const toggleSave = useToggleSave();
  
  const [imageError, setImageError] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const isSaved = savedIds?.includes(property.id) ?? false;
  
  // Provide a fallback property image if empty or error
  const images = property.images && property.images.length > 0 && !imageError
    ? property.images
    : [{ id: 'fallback', propertyId: property.id, imageUrl: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&h=600&fit=crop', displayOrder: 0 }];

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return; // Note: In a real app, you'd trigger a login modal here
    toggleSave.mutate(property.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group flex flex-col gap-3"
    >
      <Link to={`/stay/property/${property.id}`} className="block">
        
        {/* Image Container */}
        <div className="relative aspect-[4/3] sm:aspect-[1/1] overflow-hidden rounded-[16px] bg-gray-200 isolation-auto">
          <img
            src={images[currentImageIndex].imageUrl}
            alt={property.title}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            onError={() => setImageError(true)}
          />

          {/* Floating Top Elements */}
          <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
            {property.isVerified && (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-gray-900 shadow-sm text-xs font-bold tracking-tight">
                <BadgeCheck className="h-3.5 w-3.5 fill-gray-900 text-white" />
                Verified
              </span>
            )}
          </div>

          <button
            onClick={handleSave}
            className="absolute top-3 right-3 z-10 p-2 group/btn"
          >
            <Heart 
              className={cn(
                'h-6 w-6 transition-all duration-300 drop-shadow-md',
                isSaved 
                  ? 'fill-rose-500 text-rose-500 scale-110' 
                  : 'fill-black/30 text-white group-hover/btn:scale-110'
              )} 
            />
          </button>

          {/* Pagination Dots (Only show if multiple images) */}
          {images.length > 1 && (
            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
              {images.map((_, i) => (
                <div 
                  key={i} 
                  className={cn(
                    "rounded-full transition-all duration-300",
                    i === currentImageIndex ? "w-1.5 h-1.5 bg-white scale-110" : "w-1.5 h-1.5 bg-white/60"
                  )}
                />
              ))}
            </div>
          )}
        </div>

        {/* Card Info (No Borders/Background) */}
        <div className="mt-3 flex flex-col gap-0.5 px-0.5">
          {/* Row 1: Title & Rating */}
          <div className="flex justify-between items-start gap-4">
            <h3 className="font-semibold text-base text-gray-900 line-clamp-1 leading-snug">
              {property.title}
            </h3>
            {/* Fake rating for premium vibe until real reviews are added */}
            <div className="flex items-center gap-1 shrink-0 mt-0.5">
              <Star className="h-3.5 w-3.5 fill-gray-900 text-gray-900" />
              <span className="text-sm text-gray-900 font-medium">4.8</span>
            </div>
          </div>

          {/* Row 2: Location */}
          <p className="text-[15px] text-gray-500 line-clamp-1 leading-snug">
            {property.location}, {property.city}
          </p>

          {/* Row 3: Meta (Gender & Key Amenities) */}
          <p className="text-[15px] text-gray-500 line-clamp-1 leading-snug">
            {GENDER_LABELS[property.genderPreference]} 
            {property.amenities.ac && ' • AC'} 
            {property.amenities.wifi && ' • WiFi'}
          </p>

          {/* Row 4: Price */}
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-base font-semibold text-gray-900">
              ₹{property.priceMonthly.toLocaleString()}
            </span>
            <span className="text-[15px] text-gray-900">month</span>
          </div>
        </div>

      </Link>
    </motion.div>
  );
}
