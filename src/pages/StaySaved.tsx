import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Heart, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StayPropertyCard } from '@/components/stay/StayPropertyCard';
import { useSavedProperties } from '@/hooks/useStayProperties';
import { useAuth } from '@/hooks/useAuth';

export default function StaySaved() {
  const { user } = useAuth();
  const { data: properties, isLoading } = useSavedProperties();

  if (!user) {
    return (
      <div className="min-h-screen bg-background font-bnb tracking-[Trim]">
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
          <div className="container flex items-center gap-3 h-14">
            <Button variant="ghost" size="icon" asChild className="h-8 w-8">
              <Link to="/stay"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
            <span className="font-semibold">Saved Properties</span>
          </div>
        </header>
        <div className="flex flex-col items-center justify-center py-24 text-center px-4">
          <Heart className="h-12 w-12 text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold mb-2">Sign in to save properties</h2>
          <p className="text-muted-foreground mb-6">Create an account to save your favorite stays.</p>
          <Button asChild>
            <Link to="/auth">Sign In</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-bnb tracking-[Trim]">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="container flex items-center gap-3 h-14">
          <Button variant="ghost" size="icon" asChild className="h-8 w-8">
            <Link to="/stay"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <span className="font-semibold">Saved Properties</span>
        </div>
      </header>

      <div className="container py-8">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
          </div>
        ) : properties && properties.length > 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {properties.map((property, index) => (
              <StayPropertyCard key={property.id} property={property} index={index} />
            ))}
          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Heart className="h-12 w-12 text-gray-300 mb-4" />
            <h2 className="text-xl font-semibold mb-2">No saved properties</h2>
            <p className="text-muted-foreground mb-6">Browse properties and save the ones you like.</p>
            <Button asChild className="bg-[#FF385C] hover:bg-[#E61E4D]">
              <Link to="/stay/explore">Explore Properties</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
