import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StayPropertyCard } from './StayPropertyCard';
import { useFeaturedProperties } from '@/hooks/useStayProperties';

export function StayFeaturedSection() {
  const { data: properties, isLoading } = useFeaturedProperties();

  if (isLoading) {
    return (
      <div className="container px-4 md:px-8 py-12">
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
        </div>
      </div>
    );
  }

  if (!properties || properties.length === 0) return null;

  return (
    <section className="py-12 md:py-16 bg-gray-50/50">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h2 className="text-2xl md:text-3xl font-bold mb-2">Featured Stays</h2>
            <p className="text-muted-foreground">Hand-picked properties for the best experience</p>
          </div>
          <Button variant="ghost" asChild className="hidden sm:flex">
            <Link to="/stay/explore" className="gap-2">
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property, index) => (
            <StayPropertyCard key={property.id} property={property} index={index} />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-8 text-center sm:hidden"
        >
          <Button variant="outline" asChild>
            <Link to="/stay/explore" className="gap-2">
              View all properties
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
