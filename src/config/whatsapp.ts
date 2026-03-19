// WhatsApp API Configuration - Aisensy
// SECURITY: API keys are stored server-side in Edge Functions
// This config is only for client-side validation and should NOT contain API keys
export const WHATSAPP_CONFIG = {
  // Aisensy WhatsApp Business API Configuration
  // SECURITY NOTE: API key is NOT stored here - it's in Edge Function environment variables
  AISENSY_API_KEY: undefined, // Removed for security - API key is in Edge Function only
  AISENSY_PHONE_NUMBER: import.meta.env.VITE_AISENSY_PHONE_NUMBER || '+919625851220',
  AISENSY_API_BASE_URL: import.meta.env.VITE_AISENSY_API_BASE_URL || 'https://backend.aisensy.com',
};

// Validate WhatsApp configuration
// SECURITY: API key validation removed - keys are server-side only
export const validateWhatsAppConfig = () => {
  const errors: string[] = [];
  
  // Note: AISENSY_API_KEY is not validated here as it's stored server-side in Edge Functions
  // This is a security best practice - API keys should never be in frontend code
  
  if (!WHATSAPP_CONFIG.AISENSY_PHONE_NUMBER) {
    errors.push('VITE_AISENSY_PHONE_NUMBER environment variable is not set');
  }
  
  if (errors.length > 0) {
    console.error('WhatsApp configuration errors:', errors);
    return false;
  }
  
  return true;
};

// Debug: Log environment variables on load
console.log('🔍 WhatsApp Config Debug (Aisensy):');
console.log('AISENSY_API_KEY:', WHATSAPP_CONFIG.AISENSY_API_KEY ? '✅ Set' : '❌ Missing');
console.log('AISENSY_PHONE_NUMBER:', WHATSAPP_CONFIG.AISENSY_PHONE_NUMBER || '❌ Missing');
console.log('AISENSY_API_BASE_URL:', WHATSAPP_CONFIG.AISENSY_API_BASE_URL || '❌ Missing');

// WhatsApp Business API (Meta) Configuration
export const META_WHATSAPP_CONFIG = {
  ACCESS_TOKEN: import.meta.env.VITE_META_WHATSAPP_ACCESS_TOKEN || '',
  PHONE_NUMBER_ID: import.meta.env.VITE_META_WHATSAPP_PHONE_NUMBER_ID || '',
  BUSINESS_ACCOUNT_ID: import.meta.env.VITE_META_WHATSAPP_BUSINESS_ACCOUNT_ID || '',
};
