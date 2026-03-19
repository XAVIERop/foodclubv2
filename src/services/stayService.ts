import { supabase } from '@/integrations/supabase/client';
import type { Property, PropertyImage, PropertyType, PropertyEnquiry } from '@/types/stay';
import { uploadImageToImageKit } from '@/utils/imageUpload';

function transformProperty(row: any, images: PropertyImage[] = []): Property {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description || '',
    propertyType: row.property_type,
    priceMonthly: Number(row.price_monthly),
    priceDaily: row.price_daily ? Number(row.price_daily) : undefined,
    securityDeposit: row.security_deposit ? Number(row.security_deposit) : undefined,
    location: row.location,
    area: row.area,
    city: row.city,
    latitude: row.latitude ? Number(row.latitude) : undefined,
    longitude: row.longitude ? Number(row.longitude) : undefined,
    genderPreference: row.gender_preference,
    furnishing: row.furnishing,
    roomType: row.room_type,
    amenities: {
      ac: row.amenity_ac ?? false,
      wifi: row.amenity_wifi ?? false,
      laundry: row.amenity_laundry ?? false,
      food: row.amenity_food ?? false,
      parking: row.amenity_parking ?? false,
      gym: row.amenity_gym ?? false,
      security: row.amenity_security ?? false,
      powerBackup: row.amenity_power_backup ?? false,
    },
    isActive: row.is_active,
    isFeatured: row.is_featured,
    isVerified: row.is_verified,
    images,
    nearbyLandmarks: row.nearby_landmarks || [],
    houseRules: row.house_rules || [],
    contactPhone: row.contact_phone,
    contactWhatsapp: row.contact_whatsapp,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function transformImage(row: any): PropertyImage {
  return {
    id: row.id,
    propertyId: row.property_id,
    imageUrl: row.image_url,
    displayOrder: row.display_order,
  };
}

async function attachImages(properties: any[]): Promise<Property[]> {
  if (properties.length === 0) return [];

  const ids = properties.map((p) => p.id);
  const { data: imgRows } = await (supabase as any)
    .from('property_images')
    .select('*')
    .in('property_id', ids)
    .order('display_order', { ascending: true });

  const imageMap = new Map<string, PropertyImage[]>();
  for (const row of imgRows || []) {
    const img = transformImage(row);
    const existing = imageMap.get(img.propertyId) || [];
    existing.push(img);
    imageMap.set(img.propertyId, existing);
  }

  return properties.map((p) => transformProperty(p, imageMap.get(p.id) || []));
}

export async function getProperties(filters?: {
  type?: PropertyType;
  query?: string;
  gender?: string;
  maxPrice?: number;
}): Promise<Property[]> {
  let q = (supabase as any)
    .from('properties')
    .select('*')
    .eq('is_active', true)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters?.type) {
    q = q.eq('property_type', filters.type);
  }
  if (filters?.gender) {
    q = q.eq('gender_preference', filters.gender);
  }
  if (filters?.maxPrice) {
    q = q.lte('price_monthly', filters.maxPrice);
  }
  if (filters?.query) {
    q = q.or(
      `title.ilike.%${filters.query}%,location.ilike.%${filters.query}%,area.ilike.%${filters.query}%,city.ilike.%${filters.query}%`
    );
  }

  const { data, error } = await q;
  if (error) {
    console.error('Failed to fetch properties:', error);
    return [];
  }
  return attachImages(data || []);
}

export async function getFeaturedProperties(): Promise<Property[]> {
  const { data, error } = await (supabase as any)
    .from('properties')
    .select('*')
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(6);

  if (error) {
    console.error('Failed to fetch featured properties:', error);
    return [];
  }
  return attachImages(data || []);
}

export async function getPropertyById(id: string): Promise<Property | null> {
  const { data, error } = await (supabase as any)
    .from('properties')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return null;

  const { data: imgRows } = await (supabase as any)
    .from('property_images')
    .select('*')
    .eq('property_id', id)
    .order('display_order', { ascending: true });

  const images = (imgRows || []).map(transformImage);
  return transformProperty(data, images);
}

export async function submitEnquiry(enquiry: {
  propertyId: string;
  userId: string;
  message: string;
  phoneNumber: string;
}): Promise<{ success: boolean; error?: string }> {
  const { error } = await (supabase as any).from('property_enquiries').insert({
    property_id: enquiry.propertyId,
    user_id: enquiry.userId,
    message: enquiry.message,
    phone_number: enquiry.phoneNumber,
  });

  if (error) {
    console.error('Failed to submit enquiry:', error);
    return { success: false, error: error.message };
  }

  // Notify owner via WhatsApp (best-effort, don't block on failure)
  notifyOwnerOfEnquiry(enquiry.propertyId, enquiry.phoneNumber, enquiry.message, enquiry.userId).catch(() => {});

  return { success: true };
}

async function notifyOwnerOfEnquiry(propertyId: string, studentPhone: string, message: string, userId?: string) {
  try {
    const { data: property } = await (supabase as any)
      .from('properties')
      .select('title, contact_whatsapp, contact_phone')
      .eq('id', propertyId)
      .single();

    if (!property) return;

    const ownerPhone = property.contact_whatsapp || property.contact_phone;
    if (!ownerPhone) return;

    const supabaseUrl = (supabase as any).supabaseUrl || import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) return;

    let cleanNumber = ownerPhone.replace(/[^0-9]/g, '');
    if (cleanNumber.length === 10) cleanNumber = '91' + cleanNumber;

    const { data: { session } } = await (supabase as any).auth.getSession();
    const accessToken = session?.access_token;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      apikey: supabaseKey,
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    await fetch(`${supabaseUrl}/functions/v1/send-whatsapp`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        phoneNumber: cleanNumber,
        messageParts: [
          `New enquiry for "${property.title}"`,
          `From: ${studentPhone}`,
          message || 'Interested in this property',
          'Check your StayCircl dashboard for details',
        ],
        campaignName: 'stay_enquiry_notification',
        propertyId,
        userId,
      }),
    });

    console.log('Stay: Owner notification sent to', cleanNumber);
  } catch (err) {
    console.warn('Stay: Failed to notify owner', err);
  }
}

export async function toggleSavedProperty(
  userId: string,
  propertyId: string
): Promise<{ saved: boolean }> {
  const { data: existing } = await (supabase as any)
    .from('saved_properties')
    .select('id')
    .eq('user_id', userId)
    .eq('property_id', propertyId)
    .single();

  if (existing) {
    await (supabase as any).from('saved_properties').delete().eq('id', existing.id);
    return { saved: false };
  } else {
    await (supabase as any).from('saved_properties').insert({
      user_id: userId,
      property_id: propertyId,
    });
    return { saved: true };
  }
}

export async function getSavedPropertyIds(userId: string): Promise<string[]> {
  const { data } = await (supabase as any)
    .from('saved_properties')
    .select('property_id')
    .eq('user_id', userId);

  return (data || []).map((r: any) => r.property_id);
}

export async function getSavedProperties(userId: string): Promise<Property[]> {
  const ids = await getSavedPropertyIds(userId);
  if (ids.length === 0) return [];

  const { data } = await (supabase as any)
    .from('properties')
    .select('*')
    .in('id', ids)
    .eq('is_active', true);

  return attachImages(data || []);
}

// =============================================
// Owner Functions
// =============================================

export async function getOwnerProperties(ownerId: string): Promise<Property[]> {
  const { data, error } = await (supabase as any)
    .from('properties')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch owner properties:', error);
    return [];
  }
  return attachImages(data || []);
}

export async function createProperty(ownerId: string, property: {
  title: string;
  description: string;
  propertyType: PropertyType;
  priceMonthly: number;
  priceDaily?: number;
  securityDeposit?: number;
  location: string;
  area: string;
  city: string;
  genderPreference: string;
  furnishing: string;
  roomType: string;
  amenities: Record<string, boolean>;
  nearbyLandmarks: string[];
  houseRules: string[];
  contactPhone?: string;
  contactWhatsapp?: string;
}): Promise<{ success: boolean; propertyId?: string; error?: string }> {
  const { data, error } = await (supabase as any)
    .from('properties')
    .insert({
      owner_id: ownerId,
      title: property.title,
      description: property.description,
      property_type: property.propertyType,
      price_monthly: property.priceMonthly,
      price_daily: property.priceDaily || null,
      security_deposit: property.securityDeposit || 0,
      location: property.location,
      area: property.area,
      city: property.city,
      gender_preference: property.genderPreference,
      furnishing: property.furnishing,
      room_type: property.roomType,
      amenity_ac: property.amenities.ac || false,
      amenity_wifi: property.amenities.wifi || false,
      amenity_laundry: property.amenities.laundry || false,
      amenity_food: property.amenities.food || false,
      amenity_parking: property.amenities.parking || false,
      amenity_gym: property.amenities.gym || false,
      amenity_security: property.amenities.security || false,
      amenity_power_backup: property.amenities.powerBackup || false,
      nearby_landmarks: property.nearbyLandmarks,
      house_rules: property.houseRules,
      contact_phone: property.contactPhone || null,
      contact_whatsapp: property.contactWhatsapp || null,
    })
    .select('id')
    .single();

  if (error) {
    console.error('Failed to create property:', error);
    return { success: false, error: error.message };
  }
  return { success: true, propertyId: data.id };
}

export async function updateProperty(propertyId: string, updates: {
  title?: string;
  description?: string;
  propertyType?: PropertyType;
  priceMonthly?: number;
  priceDaily?: number | null;
  securityDeposit?: number;
  location?: string;
  area?: string;
  city?: string;
  genderPreference?: string;
  furnishing?: string;
  roomType?: string;
  amenities?: Record<string, boolean>;
  nearbyLandmarks?: string[];
  houseRules?: string[];
  contactPhone?: string;
  contactWhatsapp?: string;
  isActive?: boolean;
}): Promise<{ success: boolean; error?: string }> {
  const dbUpdates: any = {};
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.description !== undefined) dbUpdates.description = updates.description;
  if (updates.propertyType !== undefined) dbUpdates.property_type = updates.propertyType;
  if (updates.priceMonthly !== undefined) dbUpdates.price_monthly = updates.priceMonthly;
  if (updates.priceDaily !== undefined) dbUpdates.price_daily = updates.priceDaily;
  if (updates.securityDeposit !== undefined) dbUpdates.security_deposit = updates.securityDeposit;
  if (updates.location !== undefined) dbUpdates.location = updates.location;
  if (updates.area !== undefined) dbUpdates.area = updates.area;
  if (updates.city !== undefined) dbUpdates.city = updates.city;
  if (updates.genderPreference !== undefined) dbUpdates.gender_preference = updates.genderPreference;
  if (updates.furnishing !== undefined) dbUpdates.furnishing = updates.furnishing;
  if (updates.roomType !== undefined) dbUpdates.room_type = updates.roomType;
  if (updates.nearbyLandmarks !== undefined) dbUpdates.nearby_landmarks = updates.nearbyLandmarks;
  if (updates.houseRules !== undefined) dbUpdates.house_rules = updates.houseRules;
  if (updates.contactPhone !== undefined) dbUpdates.contact_phone = updates.contactPhone;
  if (updates.contactWhatsapp !== undefined) dbUpdates.contact_whatsapp = updates.contactWhatsapp;
  if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
  if (updates.amenities) {
    dbUpdates.amenity_ac = updates.amenities.ac || false;
    dbUpdates.amenity_wifi = updates.amenities.wifi || false;
    dbUpdates.amenity_laundry = updates.amenities.laundry || false;
    dbUpdates.amenity_food = updates.amenities.food || false;
    dbUpdates.amenity_parking = updates.amenities.parking || false;
    dbUpdates.amenity_gym = updates.amenities.gym || false;
    dbUpdates.amenity_security = updates.amenities.security || false;
    dbUpdates.amenity_power_backup = updates.amenities.powerBackup || false;
  }

  const { error } = await (supabase as any)
    .from('properties')
    .update(dbUpdates)
    .eq('id', propertyId);

  if (error) {
    console.error('Failed to update property:', error);
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function uploadPropertyImage(
  propertyId: string,
  file: File,
  displayOrder: number = 0
): Promise<{ success: boolean; image?: PropertyImage; error?: string }> {
  const result = await uploadImageToImageKit(file, `stay-${propertyId}-${Date.now()}`, '/stay-properties');
  if (!result.success || !result.url) {
    return { success: false, error: 'Image upload failed' };
  }

  const { data, error } = await (supabase as any)
    .from('property_images')
    .insert({
      property_id: propertyId,
      image_url: result.url,
      display_order: displayOrder,
    })
    .select('*')
    .single();

  if (error) {
    console.error('Failed to save image record:', error);
    return { success: false, error: error.message };
  }
  return { success: true, image: transformImage(data) };
}

export async function deletePropertyImage(imageId: string): Promise<{ success: boolean }> {
  const { error } = await (supabase as any)
    .from('property_images')
    .delete()
    .eq('id', imageId);

  return { success: !error };
}

export async function getPropertyEnquiries(ownerId: string): Promise<PropertyEnquiry[]> {
  const { data: properties } = await (supabase as any)
    .from('properties')
    .select('id')
    .eq('owner_id', ownerId);

  if (!properties || properties.length === 0) return [];

  const propIds = properties.map((p: any) => p.id);
  const { data, error } = await (supabase as any)
    .from('property_enquiries')
    .select('*, properties!inner(title)')
    .in('property_id', propIds)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch enquiries:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    id: row.id,
    propertyId: row.property_id,
    propertyTitle: row.properties?.title || 'Unknown',
    userId: row.user_id,
    message: row.message || '',
    phoneNumber: row.phone_number || '',
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: 'pending' | 'contacted' | 'closed'
): Promise<{ success: boolean }> {
  const { error } = await (supabase as any)
    .from('property_enquiries')
    .update({ status })
    .eq('id', enquiryId);

  return { success: !error };
}

// =============================================
// Admin Functions
// =============================================

export async function getAllPropertiesAdmin(): Promise<Property[]> {
  const { data, error } = await (supabase as any)
    .from('properties')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Admin: Failed to fetch all properties:', error);
    return [];
  }
  return attachImages(data || []);
}

export async function adminVerifyProperty(propertyId: string, verified: boolean): Promise<{ success: boolean }> {
  const { error } = await (supabase as any)
    .from('properties')
    .update({ is_verified: verified })
    .eq('id', propertyId);

  return { success: !error };
}

export async function adminFeatureProperty(propertyId: string, featured: boolean): Promise<{ success: boolean }> {
  const { error } = await (supabase as any)
    .from('properties')
    .update({ is_featured: featured })
    .eq('id', propertyId);

  return { success: !error };
}

export async function adminDeactivateProperty(propertyId: string, active: boolean): Promise<{ success: boolean }> {
  const { error } = await (supabase as any)
    .from('properties')
    .update({ is_active: active })
    .eq('id', propertyId);

  return { success: !error };
}
