export type PropertyType = 'hostel' | 'pg' | 'flat' | 'airbnb' | 'hotel';
export type GenderPreference = 'boys' | 'girls' | 'co-ed';
export type Furnishing = 'furnished' | 'semi' | 'unfurnished';
export type RoomType = 'single' | 'double' | 'shared';

export interface Amenities {
  ac: boolean;
  wifi: boolean;
  laundry: boolean;
  food: boolean;
  parking: boolean;
  gym: boolean;
  security: boolean;
  powerBackup: boolean;
}

export interface PropertyImage {
  id: string;
  propertyId: string;
  imageUrl: string;
  displayOrder: number;
}

export interface Property {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  propertyType: PropertyType;
  priceMonthly: number;
  priceDaily?: number;
  securityDeposit?: number;
  location: string;
  area: string;
  city: string;
  latitude?: number;
  longitude?: number;
  genderPreference: GenderPreference;
  furnishing: Furnishing;
  roomType: RoomType;
  amenities: Amenities;
  isActive: boolean;
  isFeatured: boolean;
  isVerified: boolean;
  images: PropertyImage[];
  nearbyLandmarks: string[];
  houseRules: string[];
  contactPhone?: string;
  contactWhatsapp?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyEnquiry {
  id: string;
  propertyId: string;
  userId: string;
  message: string;
  phoneNumber: string;
  status: 'pending' | 'contacted' | 'closed';
  createdAt: string;
}

export interface SavedProperty {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: string;
}

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  hostel: 'Hostel',
  pg: 'PG',
  flat: 'Flat',
  airbnb: 'Short Stay',
  hotel: 'Hotel',
};

export const GENDER_LABELS: Record<GenderPreference, string> = {
  boys: 'Boys Only',
  girls: 'Girls Only',
  'co-ed': 'Co-ed',
};

export const FURNISHING_LABELS: Record<Furnishing, string> = {
  furnished: 'Fully Furnished',
  semi: 'Semi Furnished',
  unfurnished: 'Unfurnished',
};

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  single: 'Single Room',
  double: 'Double Sharing',
  shared: 'Triple Sharing',
};
