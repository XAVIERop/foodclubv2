import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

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

interface EventRegistrationModalProps {
  event: Event | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const EventRegistrationModal: React.FC<EventRegistrationModalProps> = ({
  event,
  isOpen,
  onClose,
  onSuccess
}) => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    accommodation_type: 'hosteller' as 'hosteller' | 'day_scholar'
  });

  // Pre-fill form if user is logged in
  useEffect(() => {
    if (user && profile && isOpen) {
      setFormData(prev => ({
        ...prev,
        name: profile.full_name || prev.name,
        email: profile.email || prev.email,
        phone: profile.phone || prev.phone
      }));
    }
  }, [user, profile, isOpen]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setFormData({
        name: '',
        email: '',
        phone: '',
        accommodation_type: 'hosteller'
      });
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!event) return;

    // Validation
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter your name",
        variant: "destructive"
      });
      return;
    }

    if (!formData.email.trim() || !formData.email.includes('@')) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid email address",
        variant: "destructive"
      });
      return;
    }

    if (!formData.phone.trim() || formData.phone.length < 10) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid phone number",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Check if already registered
      const { data: existingRegistration } = await supabase
        .from('event_registrations')
        .select('id')
        .eq('event_id', event.id)
        .eq('email', formData.email.trim().toLowerCase())
        .single();

      if (existingRegistration) {
        toast({
          title: "Already Registered",
          description: "This email is already registered for this event",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      // Check capacity
      if (event.capacity && event.registration_count >= event.capacity) {
        toast({
          title: "Event Full",
          description: "Sorry, this event has reached its capacity",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      // Register
      const { data, error } = await supabase
        .from('event_registrations')
        .insert({
          event_id: event.id,
          user_id: user?.id || null,
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          accommodation_type: formData.accommodation_type,
          registration_status: 'registered'
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Send confirmation email
      try {
        const { sendEventRegistrationEmail, logEventRegistrationEmail } = await import('@/services/eventEmailService');
        const emailData = {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          eventName: event.name,
          eventDate: event.event_date,
          eventTime: event.event_time,
          location: event.location
        };
        
        // Try to send email, fallback to logging
        const emailSent = await sendEventRegistrationEmail(emailData);
        if (!emailSent) {
          logEventRegistrationEmail(emailData);
        }
      } catch (error) {
        console.error('Error sending confirmation email:', error);
        // Don't fail registration if email fails
      }

      toast({
        title: "Registration Successful! 🎉",
        description: `You've successfully registered for ${event.name}. We'll send you a confirmation email shortly.`,
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Registration error:', error);
      toast({
        title: "Registration Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !event) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Event Registration</h2>
            <p className="text-sm text-gray-600 mt-1">{event.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Event Details */}
          <div className="bg-orange-50 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Date:</span>
              <span className="text-sm text-gray-900">
                {new Date(event.event_date).toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
            </div>
            {event.event_time && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Time:</span>
                <span className="text-sm text-gray-900">{event.event_time}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Location:</span>
              <span className="text-sm text-gray-900">{event.location}</span>
            </div>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              type="text"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
              disabled={loading}
            />
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">Email Address *</Label>
            <Input
              id="email"
              type="email"
              placeholder="your.email@example.com"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              required
              disabled={loading || !!user}
            />
            {user && (
              <p className="text-xs text-gray-500">Using your account email</p>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="9876543210"
              value={formData.phone}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              required
              disabled={loading || !!user}
            />
            {user && (
              <p className="text-xs text-gray-500">Using your account phone</p>
            )}
          </div>

          {/* Accommodation Type */}
          <div className="space-y-3">
            <Label>Accommodation Type *</Label>
            <RadioGroup
              value={formData.accommodation_type}
              onValueChange={(value) => setFormData(prev => ({ ...prev, accommodation_type: value as 'hosteller' | 'day_scholar' }))}
              disabled={loading}
            >
              <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50">
                <RadioGroupItem value="hosteller" id="hosteller" />
                <Label htmlFor="hosteller" className="cursor-pointer flex-1">
                  Hosteller
                </Label>
              </div>
              <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50">
                <RadioGroupItem value="day_scholar" id="day_scholar" />
                <Label htmlFor="day_scholar" className="cursor-pointer flex-1">
                  Day Scholar
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Capacity Info */}
          {event.capacity && (
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <strong>{event.capacity - event.registration_count}</strong> spots remaining
              </p>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={loading}
          >
            {loading ? 'Registering...' : 'Register for Free'}
          </Button>

          <p className="text-xs text-center text-gray-500">
            By registering, you agree to receive event updates via email.
          </p>
        </form>
      </div>
    </div>
  );
};

export default EventRegistrationModal;

