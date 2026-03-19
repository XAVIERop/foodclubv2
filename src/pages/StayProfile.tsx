import { Link } from 'react-router-dom';
import { UserCircle, Settings, HelpCircle, LogOut, CreditCard, Home, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function StayProfile() {
  const { user, profile, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Failed to sign out', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-0 font-bnb tracking-[Trim]">
      <div className="bg-white">
        <div className="container max-w-2xl px-4 py-8">
          <h1 className="text-3xl font-bold mb-8">Profile</h1>

          <div className="flex items-center gap-4 mb-8">
            {profile?.avatar_url ? (
              <img 
                src={profile.avatar_url} 
                alt="Profile" 
                className="w-16 h-16 rounded-full object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-gray-500">
                <UserCircle className="w-10 h-10" />
              </div>
            )}
            
            <div className="flex flex-col">
              {user ? (
                <>
                  <span className="text-xl font-semibold">
                    {profile?.full_name || 'Stay Guest'}
                  </span>
                  <span className="text-sm text-gray-500">Show profile</span>
                </>
              ) : (
                <>
                  <span className="text-xl font-semibold">Sign in to Circl Stay</span>
                  <Link to="/auth" className="text-sm font-semibold underline text-gray-900 mt-1">
                    Sign in or sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container max-w-2xl px-4 py-6">
        {user && (
          <>
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4 text-gray-900">Account Settings</h2>
              
              <div className="space-y-4">
                <Link to="/profile" className="flex items-center justify-between pb-4 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    <UserCircle className="w-6 h-6 text-gray-600" />
                    <span className="text-[15px] text-gray-900">Personal information</span>
                  </div>
                  <span className="text-gray-400">›</span>
                </Link>

                <div className="flex items-center justify-between pb-4 border-b border-gray-200 opacity-60">
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-6 h-6 text-gray-600" />
                    <span className="text-[15px] text-gray-900">Payments & payouts (Coming Soon)</span>
                  </div>
                  <span className="text-gray-400">›</span>
                </div>

                <div className="flex items-center justify-between pb-4 border-b border-gray-200 opacity-60">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-6 h-6 text-gray-600" />
                    <span className="text-[15px] text-gray-900">Login & security</span>
                  </div>
                  <span className="text-gray-400">›</span>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4 text-gray-900">Hosting</h2>
              
              <div className="space-y-4">
                <Link to="/stay/owner" className="flex items-center justify-between pb-4 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    <Home className="w-6 h-6 text-gray-600" />
                    <span className="text-[15px] text-gray-900">Manage your properties</span>
                  </div>
                  <span className="text-gray-400">›</span>
                </Link>
                <Link to="/stay/owner/add" className="flex items-center justify-between pb-4 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    <Home className="w-6 h-6 text-gray-600" />
                    <span className="text-[15px] text-gray-900">List your space</span>
                  </div>
                  <span className="text-gray-400">›</span>
                </Link>
              </div>
            </section>
          </>
        )}

        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Support</h2>
          <div className="space-y-4">
            <Link to="/help" className="flex items-center justify-between pb-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <HelpCircle className="w-6 h-6 text-gray-600" />
                <span className="text-[15px] text-gray-900">Visit the Help Centre</span>
              </div>
              <span className="text-gray-400">›</span>
            </Link>
          </div>
        </section>

        {user && (
          <button 
            onClick={handleSignOut}
            className="w-full text-left flex items-center gap-3 py-4 text-gray-900 border-t border-gray-200"
          >
            <LogOut className="w-6 h-6 text-gray-600" />
            <span className="text-[15px] font-medium">Log out</span>
          </button>
        )}
      </div>
    </div>
  );
}
