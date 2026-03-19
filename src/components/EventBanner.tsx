import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Users, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import EventRegistrationModal from './EventRegistrationModal';

interface Event {
  id: string;
  name: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  location: string;
  capacity: number | null;
  registration_deadline: string | null;
  is_registration_open: boolean;
  registration_count: number;
}

const EventBanner: React.FC = () => {
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchActiveEvent();
  }, []);

  const fetchActiveEvent = async () => {
    try {
      const { data, error } = await supabase.rpc('get_active_event');

      if (error) {
        console.error('Error fetching event:', error);
        return;
      }

      if (data && data.length > 0) {
        setEvent(data[0] as Event);
      }
    } catch (error) {
      console.error('Error fetching event:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegistrationSuccess = () => {
    // Refresh event data to update registration count
    fetchActiveEvent();
  };

  if (loading || !event) return null;

  // Check if registration deadline has passed
  if (event.registration_deadline) {
    const deadline = new Date(event.registration_deadline);
    if (deadline < new Date()) {
      return null; // Don't show banner if deadline passed
    }
  }

  // Check if event is full
  if (event.capacity && event.registration_count >= event.capacity) {
    return null; // Don't show banner if event is full
  }

  return (
    <>
      <div className="w-full mb-6 lg:mb-8">
        <div className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 rounded-2xl shadow-xl overflow-hidden relative">
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12" />
          
          <div className="relative p-6 lg:p-8">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              {/* Left side - Event Info */}
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-yellow-300" />
                  <span className="text-yellow-200 text-sm font-semibold uppercase tracking-wide">
                    Special Event
                  </span>
                </div>
                
                <h2 className="text-2xl lg:text-3xl font-bold text-white">
                  {event.name}
                </h2>
                
                {event.description && (
                  <p className="text-white/90 text-sm lg:text-base">
                    {event.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-4 text-white/90 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {new Date(event.event_date).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                      {event.event_time && ` at ${event.event_time}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    <span>{event.location}</span>
                  </div>
                  {event.capacity && (
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      <span>
                        {event.registration_count} / {event.capacity} registered
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right side - CTA Button */}
              <div className="flex-shrink-0">
                <Button
                  onClick={() => setIsModalOpen(true)}
                  size="lg"
                  className="bg-white text-orange-600 hover:bg-gray-100 font-bold text-lg px-8 py-6 shadow-lg hover:shadow-xl transition-all"
                >
                  Register for Free
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Registration Modal */}
      <EventRegistrationModal
        event={event}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleRegistrationSuccess}
      />
    </>
  );
};

export default EventBanner;





