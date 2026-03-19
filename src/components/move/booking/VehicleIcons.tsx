import React from 'react';

// Custom vehicle icon components matching Uber/Ola style
export const AutoIcon: React.FC<{ className?: string }> = ({ className = "w-12 h-12" }) => (
  <div className={`${className} flex items-center justify-center`}>
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Auto body - Green */}
      <rect x="8" y="20" width="32" height="16" rx="2" fill="#22C55E" />
      {/* Auto roof - Yellow */}
      <path d="M12 20 L20 12 L28 12 L36 20 Z" fill="#FBBF24" />
      {/* Auto wheels */}
      <circle cx="16" cy="36" r="4" fill="#1F2937" />
      <circle cx="32" cy="36" r="4" fill="#1F2937" />
      {/* Auto details */}
      <rect x="14" y="22" width="6" height="4" rx="1" fill="#FFFFFF" opacity="0.8" />
      <rect x="28" y="22" width="6" height="4" rx="1" fill="#FFFFFF" opacity="0.8" />
    </svg>
  </div>
);

export const SedanIcon: React.FC<{ className?: string }> = ({ className = "w-12 h-12" }) => (
  <div className={`${className} flex items-center justify-center`}>
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Car body - Light gray */}
      <rect x="6" y="18" width="36" height="18" rx="3" fill="#9CA3AF" />
      {/* Car roof */}
      <path d="M12 18 L18 10 L30 10 L36 18 Z" fill="#D1D5DB" />
      {/* Windows */}
      <rect x="14" y="12" width="8" height="6" rx="1" fill="#E5E7EB" />
      <rect x="26" y="12" width="8" height="6" rx="1" fill="#E5E7EB" />
      {/* Wheels */}
      <circle cx="16" cy="36" r="4" fill="#374151" />
      <circle cx="32" cy="36" r="4" fill="#374151" />
      {/* Wheel centers */}
      <circle cx="16" cy="36" r="2" fill="#6B7280" />
      <circle cx="32" cy="36" r="2" fill="#6B7280" />
      {/* Headlights */}
      <ellipse cx="42" cy="24" rx="2" ry="3" fill="#F3F4F6" />
    </svg>
  </div>
);

export const SUVIcon: React.FC<{ className?: string }> = ({ className = "w-12 h-12" }) => (
  <div className={`${className} flex items-center justify-center`}>
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* SUV body - Light gray, taller */}
      <rect x="6" y="16" width="36" height="20" rx="3" fill="#9CA3AF" />
      {/* SUV roof - taller */}
      <path d="M10 16 L16 8 L32 8 L38 16 Z" fill="#D1D5DB" />
      {/* Windows */}
      <rect x="12" y="10" width="10" height="6" rx="1" fill="#E5E7EB" />
      <rect x="26" y="10" width="10" height="6" rx="1" fill="#E5E7EB" />
      {/* Wheels - larger */}
      <circle cx="16" cy="36" r="5" fill="#374151" />
      <circle cx="32" cy="36" r="5" fill="#374151" />
      {/* Wheel centers */}
      <circle cx="16" cy="36" r="2.5" fill="#6B7280" />
      <circle cx="32" cy="36" r="2.5" fill="#6B7280" />
      {/* Headlights */}
      <ellipse cx="42" cy="24" rx="2.5" ry="4" fill="#F3F4F6" />
      {/* Roof rack detail */}
      <rect x="14" y="8" width="20" height="2" rx="1" fill="#6B7280" />
    </svg>
  </div>
);

export const MiniIcon: React.FC<{ className?: string }> = ({ className = "w-12 h-12" }) => (
  <div className={`${className} flex items-center justify-center`}>
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Mini car body - compact */}
      <rect x="8" y="20" width="32" height="14" rx="2" fill="#9CA3AF" />
      {/* Mini roof */}
      <path d="M12 20 L18 14 L30 14 L36 20 Z" fill="#D1D5DB" />
      {/* Windows */}
      <rect x="14" y="15" width="6" height="5" rx="1" fill="#E5E7EB" />
      <rect x="28" y="15" width="6" height="5" rx="1" fill="#E5E7EB" />
      {/* Wheels - smaller */}
      <circle cx="16" cy="34" r="3" fill="#374151" />
      <circle cx="32" cy="34" r="3" fill="#374151" />
      {/* Wheel centers */}
      <circle cx="16" cy="34" r="1.5" fill="#6B7280" />
      <circle cx="32" cy="34" r="1.5" fill="#6B7280" />
    </svg>
  </div>
);

export const BikeIcon: React.FC<{ className?: string }> = ({ className = "w-12 h-12" }) => (
  <div className={`${className} flex items-center justify-center`}>
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Bike frame */}
      <path d="M12 32 L20 20 L28 20 L36 32" stroke="#374151" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M20 20 L20 32" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" />
      {/* Wheels */}
      <circle cx="12" cy="32" r="8" stroke="#374151" strokeWidth="2.5" fill="none" />
      <circle cx="36" cy="32" r="8" stroke="#374151" strokeWidth="2.5" fill="none" />
      {/* Wheel spokes */}
      <line x1="12" y1="32" x2="12" y2="24" stroke="#6B7280" strokeWidth="1.5" />
      <line x1="12" y1="32" x2="12" y2="40" stroke="#6B7280" strokeWidth="1.5" />
      <line x1="36" y1="32" x2="36" y2="24" stroke="#6B7280" strokeWidth="1.5" />
      <line x1="36" y1="32" x2="36" y2="40" stroke="#6B7280" strokeWidth="1.5" />
      {/* Handlebar */}
      <path d="M20 20 L16 16" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M16 16 L12 16" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" />
      {/* Seat */}
      <ellipse cx="28" cy="20" rx="3" ry="2" fill="#374151" />
    </svg>
  </div>
);

