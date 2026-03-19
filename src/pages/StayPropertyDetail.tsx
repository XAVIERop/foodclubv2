import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft, Heart, Share, MapPin, Star, Shield,
  Home, Users, Wifi, Wind, UtensilsCrossed, Car, Dumbbell, Zap, BadgeCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProperty, useToggleSave, useSavedPropertyIds, useSubmitEnquiry } from '@/hooks/useStayProperties';
import { GENDER_LABELS, FURNISHING_LABELS, ROOM_TYPE_LABELS } from '@/types/stay';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

const amenityIcons = {
  ac: { icon: Wind, label: 'Air Conditioning' },
  wifi: { icon: Wifi, label: 'High-Speed WiFi' },
  laundry: { icon: Home, label: 'Laundry Service' },
  food: { icon: UtensilsCrossed, label: 'Meals Included' },
  parking: { icon: Car, label: 'Parking Space' },
  gym: { icon: Dumbbell, label: 'Gym Access' },
  security: { icon: Shield, label: '24/7 Security' },
  powerBackup: { icon: Zap, label: 'Power Backup' },
};

export default function StayPropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const { data: property, isLoading } = useProperty(id || '');
  const { data: savedIds } = useSavedPropertyIds();
  const toggleSave = useToggleSave();
  const submitEnquiry = useSubmitEnquiry();

  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const isSaved = savedIds?.includes(id || '') ?? false;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center pb-20">
        <div className="w-8 h-8 rounded-full border-2 border-gray-900 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Property Not Found</h1>
        <p className="text-gray-500 mb-6 text-center">We couldn't find the property you're looking for.</p>
        <Button onClick={() => navigate(-1)} className="bg-gray-900 text-white rounded-lg px-8">
          Go Back
        </Button>
      </div>
    );
  }

  const images = property.images?.length > 0
    ? property.images
    : [{ id: 'placeholder', propertyId: property.id, imageUrl: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200&h=800&fit=crop', displayOrder: 0 }];

  const activeAmenities = Object.entries(property.amenities)
    .filter(([, value]) => value)
    .map(([key]) => amenityIcons[key as keyof typeof amenityIcons]);

  const handleApply = async () => {
    if (!user) {
      toast({ title: 'Please log in', description: 'You need an account to send an enquiry.', variant: 'destructive' });
      navigate('/auth');
      return;
    }

    // Default auto enquiry message
    const autoMessage = `Hi, I am interested in ${property.title}. Is it available?`;
    
    // Using property contact or submitting to DB
    const result = await submitEnquiry.mutateAsync({
      propertyId: property.id,
      message: autoMessage,
      phoneNumber: user?.phone || '9999999999',
    });

    if (result.success) {
      toast({ title: 'Request Sent', description: 'The owner will contact you shortly.' });
    } else {
      toast({ title: 'Failed to send', description: result.error, variant: 'destructive' });
    }
  };

  return (
    <div className="bg-white min-h-screen pb-24 md:pb-32 selection:bg-[#FF385C]/20 font-bnb tracking-[Trim]">
      
      {/* 1. Header Hero Image (Full Bleed on Mobile) */}
      <div className="relative w-full md:max-w-6xl md:mx-auto md:mt-6 md:rounded-2xl overflow-hidden bg-gray-200 aspect-square md:aspect-[21/9]">
        <img
          src={images[currentImageIndex].imageUrl}
          alt={property.title}
          className="w-full h-full object-cover"
        />

        {/* Gradient shadow at top so icons are visible */}
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-black/40 to-transparent" />

        {/* Top Nav Overlays */}
        <div className="absolute top-safe left-4 right-4 flex justify-between items-center z-10 pt-4 md:pt-6">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-lg transition-transform hover:scale-105"
          >
            <ChevronLeft className="h-5 w-5 text-gray-900 ml-[-2px]" />
          </button>

          <div className="flex gap-3">
            <button
              onClick={() => {
                navigator.share?.({ title: property.title, url: window.location.href }).catch(() => {});
              }}
              className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-lg transition-transform hover:scale-105"
            >
              <Share className="h-4 w-4 text-gray-900" />
            </button>
            <button
              onClick={() => toggleSave.mutate(property.id)}
              className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 group/fav"
            >
              <Heart 
                className={cn('h-5 w-5 transition-colors', isSaved ? 'fill-[#FF385C] text-[#FF385C]' : 'text-gray-900 group-hover/fav:text-[#FF385C]')} 
              />
            </button>
          </div>
        </div>

        {/* Pagination Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-1.5 z-10">
            {images.map((_, idx) => (
              <div 
                key={idx} 
                className={cn("rounded-full transition-all duration-300", idx === currentImageIndex ? "w-1.5 h-1.5 bg-white scale-110" : "w-1.5 h-1.5 bg-white/50")}
              />
            ))}
          </div>
        )}

        {/* Invisible Tap Zones for Gallery Navigation */}
        {images.length > 1 && (
          <>
            <div 
              className="absolute top-1/4 bottom-1/4 left-0 w-1/4 z-0" 
              onClick={() => setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length)}
            />
            <div 
              className="absolute top-1/4 bottom-1/4 right-0 w-1/4 z-0" 
              onClick={() => setCurrentImageIndex((prev) => (prev + 1) % images.length)}
            />
          </>
        )}
      </div>

      {/* Main Content Area */}
      <main className="px-6 py-6 md:px-0 md:max-w-3xl md:mx-auto">
        
        {/* Title & Subtitle */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 leading-tight mb-2 tracking-tight">
            {property.title}
          </h1>
          
          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[15px] font-medium text-gray-800">
            <span className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-gray-900" />
              4.8
            </span>
            <span className="text-gray-300">•</span>
            <span className="underline decoration-gray-400 decoration-1 underline-offset-2">
              {property.location}, {property.city}
            </span>
          </div>
        </motion.div>

        <div className="h-px w-full bg-gray-200 my-6" />

        {/* Highlights Section */}
        <div className="space-y-6">
          
          <div className="flex gap-4 items-start">
            <Users className="w-6 h-6 text-gray-900 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-gray-900">For {GENDER_LABELS[property.genderPreference]}</h3>
              <p className="text-sm text-gray-500 mt-0.5">This property is restricted to specific genders.</p>
            </div>
          </div>

          <div className="flex gap-4 items-start">
            <Home className="w-6 h-6 text-gray-900 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-gray-900">{ROOM_TYPE_LABELS[property.roomType]} Room</h3>
              <p className="text-sm text-gray-500 mt-0.5">The room comes {FURNISHING_LABELS[property.furnishing].toLowerCase()}.</p>
            </div>
          </div>

          {property.isVerified && (
            <div className="flex gap-4 items-start">
              <Shield className="w-6 h-6 text-[#FF385C] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-gray-900">Verified by StayCircl</h3>
                <p className="text-sm text-gray-500 mt-0.5">We have physically inspected and verified this listing.</p>
              </div>
            </div>
          )}
        </div>

        <div className="h-px w-full bg-gray-200 my-8" />

        {/* Description */}
        {property.description && (
          <div className="mb-8">
            <h2 className="text-[22px] font-semibold text-gray-900 mb-4 tracking-tight">About this space</h2>
            <p className="text-gray-700 leading-relaxed text-[15px]">
              {property.description}
            </p>
          </div>
        )}

        <div className="h-px w-full bg-gray-200 my-8" />

        {/* Amenities */}
        {activeAmenities.length > 0 && (
          <div>
            <h2 className="text-[22px] font-semibold text-gray-900 mb-6 tracking-tight">What this place offers</h2>
            <div className="grid grid-cols-2 gap-y-4 gap-x-4">
              {activeAmenities.map((amenity, index) => (
                <div key={index} className="flex items-center gap-4 text-gray-800">
                  <amenity.icon className="h-6 w-6 shrink-0 text-gray-600 stroke-[1.5px]" />
                  <span className="text-[15px]">{amenity.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* House Rules */}
        {property.houseRules && property.houseRules.length > 0 && (
          <>
            <div className="h-px w-full bg-gray-200 my-8" />
            <div>
              <h2 className="text-[22px] font-semibold text-gray-900 mb-4 tracking-tight">Things to know</h2>
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900 text-[15px]">House rules</h3>
                {property.houseRules.map((rule, idx) => (
                  <p key={idx} className="text-gray-700 text-[15px] leading-relaxed relative pl-4">
                    <span className="absolute left-0 top-2 w-1 h-1 bg-gray-900 rounded-full" />
                    {rule}
                  </p>
                ))}
              </div>
            </div>
          </>
        )}
        
      </main>

      {/* Sticky Booking Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-4 pb-safe flex items-center justify-between z-50">
        <div className="flex flex-col">
          <span className="text-base text-gray-900">
            <span className="font-bold text-gray-900">₹{property.priceMonthly.toLocaleString()}</span> / month
          </span>
          <span className="text-sm font-medium underline text-gray-500">
            Total before bills
          </span>
        </div>
        
        <Button 
          onClick={handleApply}
          disabled={submitEnquiry.isPending}
          className="bg-gradient-to-r from-[#FF385C] to-[#E61E4D] hover:opacity-95 text-white font-bold h-12 px-8 rounded-lg shadow-md"
        >
          {submitEnquiry.isPending ? 'Sending...' : 'Reserve'}
        </Button>
      </div>

    </div>
  );
}

