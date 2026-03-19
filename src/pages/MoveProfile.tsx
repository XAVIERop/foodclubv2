import { useAuth } from '@/hooks/useAuth';
import { useMoveRole } from '@/hooks/useMoveRole';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Star, Shield, Car, Bike, Clock, Settings, HelpCircle, LogOut, FileText, Truck } from 'lucide-react';

export default function MoveProfile() {
  const { user, profile, signOut } = useAuth();
  const { roles } = useMoveRole();
  const navigate = useNavigate();

  const isDriver = roles.includes('driver');
  const isRentalOwner = roles.includes('rental_owner');

  if (!user) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Sign in to access your profile</p>
          <button onClick={() => navigate('/auth')} className="bg-[#0f53fa] text-white px-6 py-3 rounded-xl font-medium">
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const name = profile?.full_name || user.email?.split('@')[0] || 'User';
  const initial = name[0]?.toUpperCase();

  const menuSections = [
    {
      items: [
        ...(isDriver ? [{ icon: Truck, label: 'Driver Dashboard', action: () => navigate('/move/driver-dashboard') }] : []),
        ...(isRentalOwner ? [{ icon: Bike, label: 'Rental Shop Dashboard', action: () => navigate('/move/rental-dashboard') }] : []),
        { icon: Star, label: 'Ratings', action: () => {} },
        { icon: Clock, label: 'Ride History', action: () => navigate('/move/ride-history') },
      ],
    },
    {
      items: [
        ...(!isDriver ? [{ icon: Car, label: 'Become a Driver', action: () => navigate('/move/driver-signup') }] : []),
        ...(!isRentalOwner ? [{ icon: Bike, label: 'List Your Vehicles', action: () => navigate('/move/rental-signup') }] : []),
      ],
    },
    {
      items: [
        { icon: Settings, label: 'Account Settings', action: () => navigate('/profile') },
        { icon: HelpCircle, label: 'Help', action: () => navigate('/help') },
        { icon: FileText, label: 'Terms and Conditions', action: () => navigate('/terms-of-service') },
      ],
    },
  ].filter((s) => s.items.length > 0);

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* ========== DESKTOP ========== */}
      <div className="hidden md:block">
        <div className="max-w-2xl mx-auto py-10 px-6">
          {/* Profile Header */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-3xl font-bold">
                {initial}
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900">{name}</h1>
                <p className="text-gray-500 text-sm">Newcomer</p>
              </div>
              <button className="text-[#0f53fa] text-sm font-medium hover:underline">Edit profile</button>
            </div>

            <div className="mt-5 pt-5 border-t border-gray-200">
              <h3 className="text-gray-900 font-medium text-sm mb-3">Verify your profile</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Shield className="h-4 w-4 text-[#0f53fa]" />
                  <span className="text-[#0f53fa] text-sm">Confirm email {user.email}</span>
                </div>
                {profile?.phone && (
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                      <svg viewBox="0 0 24 24" className="h-3 w-3 text-white" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-gray-500 text-sm">{profile.phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Menu */}
          <div className="space-y-4">
            {menuSections.map((section, si) => (
              <div key={si} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                {section.items.map((item, ii) => (
                  <button
                    key={ii}
                    onClick={item.action}
                    className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors text-left border-b border-gray-100 last:border-0"
                  >
                    <item.icon className="h-5 w-5 text-gray-400" />
                    <span className="text-gray-900 text-sm flex-1">{item.label}</span>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </button>
                ))}
              </div>
            ))}
          </div>

          <button
            onClick={async () => {
              await signOut();
              navigate('/move');
            }}
            className="mt-4 text-left px-1 py-3.5 text-red-500 text-sm font-medium hover:text-red-600 transition-colors"
          >
            Log out
          </button>
        </div>
      </div>

      {/* ========== MOBILE ========== */}
      <div className="md:hidden min-h-[100dvh] bg-gray-50 pb-24">
        <div className="px-5 pt-12 pb-6 bg-white shadow-sm rounded-b-3xl relative z-10 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-900 text-2xl font-bold shadow-sm">
              {initial}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{name}</h1>
              <p className="text-gray-500 font-medium text-sm">Newcomer</p>
            </div>
            <ChevronRight className="h-5 w-5 text-gray-400 ml-auto" />
          </div>

          <div className="mt-6 bg-gray-50 border border-gray-100 rounded-2xl p-4">
            <h3 className="text-gray-900 font-bold text-sm mb-3">Verify your profile</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-gray-900" />
                <span className="text-gray-600 font-medium text-sm">Confirm email <span className="text-gray-900 block mt-0.5 text-xs">{user.email}</span></span>
              </div>
              {profile?.phone && (
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="h-3 w-3 text-white" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-gray-900 font-medium text-sm">{profile.phone}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 space-y-4 pt-2">
          {menuSections.map((section, si) => (
            <div key={si} className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-hidden">
              {section.items.map((item, ii) => (
                <button
                  key={ii}
                  onClick={item.action}
                  className="w-full flex items-center gap-3 px-4 py-4 hover:bg-gray-50 active:bg-gray-100 transition-colors text-left border-b border-gray-50 last:border-0"
                >
                  <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center">
                    <item.icon className="h-4 w-4 text-gray-700" />
                  </div>
                  <span className="text-gray-900 font-bold text-sm flex-1">{item.label}</span>
                  <ChevronRight className="h-5 w-5 text-gray-300" />
                </button>
              ))}
            </div>
          ))}

          <button
            onClick={async () => {
              await signOut();
              navigate('/move');
            }}
            className="w-full text-center bg-white border border-red-100 shadow-sm rounded-2xl px-4 py-4 text-red-600 text-sm font-bold hover:bg-red-50 active:scale-[0.98] transition-all mt-4"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
