import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Heart, Building2, MessageCircle, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function StayBottomNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => {
    // If the path is exact match or we are on explore page matching the root Stay path
    if (path === '/stay') {
      return location.pathname === '/stay' || location.pathname === '/stay/explore';
    }
    return location.pathname.startsWith(path);
  };

  if (!location.pathname.startsWith('/stay')) {
    return null;
  }

  return (
    <div 
      className="fixed bottom-0 left-0 right-0 z-[9999] md:hidden bg-white border-t border-gray-100 pb-safe"
    >
      <div className="flex items-center justify-around h-16 px-2 text-[10px] font-medium text-gray-500">
        
        {/* Explore Tab */}
        <button
          onClick={() => navigate('/stay')}
          className={`flex flex-col items-center justify-center w-16 gap-1.5 transition-colors ${
            isActive('/stay') && !isActive('/stay/saved') && !isActive('/stay/owner') 
              ? 'text-[#FF385C]' 
              : 'hover:text-gray-900'
          }`}
        >
          <Search className={`w-[26px] h-[26px] ${
            isActive('/stay') && !isActive('/stay/saved') && !isActive('/stay/owner') 
              ? 'stroke-[2.5px]' 
              : 'stroke-[1.5px]'
          }`} />
          <span>Explore</span>
        </button>

        {/* Wishlists Tab */}
        <button
          onClick={() => navigate(user ? '/stay/saved' : '/auth')}
          className={`flex flex-col items-center justify-center w-16 gap-1.5 transition-colors ${
            isActive('/stay/saved') ? 'text-[#FF385C]' : 'hover:text-gray-900'
          }`}
        >
          <Heart className={`w-[26px] h-[26px] ${
            isActive('/stay/saved') ? 'stroke-[2.5px] fill-current' : 'stroke-[1.5px]'
          }`} />
          <span>Wishlists</span>
        </button>

        {/* My Properties (Owner) Tab */}
        <button
          onClick={() => navigate(user ? '/stay/owner' : '/auth')}
          className={`flex flex-col items-center justify-center w-16 gap-1.5 transition-colors ${
            isActive('/stay/owner') ? 'text-[#FF385C]' : 'hover:text-gray-900'
          }`}
        >
          <Building2 className={`w-[26px] h-[26px] ${
            isActive('/stay/owner') ? 'stroke-[2.5px]' : 'stroke-[1.5px]'
          }`} />
          <span>Properties</span>
        </button>

        {/* Inbox/Messages Tab */}
        <button
          onClick={() => navigate(user ? '/stay/inbox' : '/auth')}
          className={`flex flex-col items-center justify-center w-16 gap-1.5 transition-colors ${
            isActive('/stay/inbox') ? 'text-[#FF385C]' : 'hover:text-gray-900'
          }`}
        >
          <MessageCircle className={`w-[26px] h-[26px] ${
            isActive('/stay/inbox') ? 'stroke-[2.5px] fill-current' : 'stroke-[1.5px]'
          }`} />
          <span>Inbox</span>
        </button>

        {/* Profile Tab */}
        <button
          onClick={() => navigate('/stay/profile')}
          className={`flex flex-col items-center justify-center w-16 gap-1.5 transition-colors ${
            isActive('/stay/profile') ? 'text-[#FF385C]' : 'hover:text-gray-900'
          }`}
        >
          <User className={`w-[26px] h-[26px] ${
            isActive('/stay/profile') ? 'stroke-[2.5px]' : 'stroke-[1.5px]'
          }`} />
          <span>Profile</span>
        </button>

      </div>
    </div>
  );
}
