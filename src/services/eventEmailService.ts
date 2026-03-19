// Event Email Service
// Sends confirmation emails for event registrations

import { supabase } from '@/integrations/supabase/client';

interface RegistrationData {
  name: string;
  email: string;
  eventName: string;
  eventDate: string;
  eventTime: string | null;
  location: string;
}

export const sendEventRegistrationEmail = async (data: RegistrationData): Promise<boolean> => {
  try {
    // Call Supabase Edge Function for sending emails
    // You'll need to create an edge function for this
    const { data: result, error } = await supabase.functions.invoke('send-event-email', {
      body: {
        to: data.email,
        subject: `Registration Confirmed: ${data.eventName}`,
        template: 'event-registration',
        data: {
          name: data.name,
          eventName: data.eventName,
          eventDate: data.eventDate,
          eventTime: data.eventTime,
          location: data.location
        }
      }
    });

    if (error) {
      console.error('Error sending email:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in sendEventRegistrationEmail:', error);
    return false;
  }
};

// For now, we'll use a simple approach - log the email data
// You can integrate with your email service later (Resend, SendGrid, etc.)
export const logEventRegistrationEmail = (data: RegistrationData): void => {
  console.log('📧 Event Registration Email (to be sent):', {
    to: data.email,
    subject: `Registration Confirmed: ${data.eventName}`,
    body: `
Dear ${data.name},

Thank you for registering for ${data.eventName}!

Event Details:
- Date: ${new Date(data.eventDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
- Time: ${data.eventTime || 'TBA'}
- Location: ${data.location}

We look forward to seeing you there!

Best regards,
MUJ Food Club Team
    `
  });
};

