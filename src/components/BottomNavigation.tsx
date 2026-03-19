import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Store, Apple, Sparkles } from 'lucide-react';
import { isCirclEnabled } from '@/lib/appMode';

const BottomNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const circlEnabled = isCirclEnabled();

  const isActive = (path: string) => {
    return location.pathname.startsWith(path);
  };

  const isCheckoutPage = location.pathname.includes('/checkout');
  const isAuthPage = location.pathname.includes('/auth');
  const isMovePage = location.pathname.startsWith('/move');
  const isStayPage = location.pathname.startsWith('/stay');
  const isCirclHome = location.pathname === '/';
  
  if (isCheckoutPage || isAuthPage || isMovePage || isStayPage || isCirclHome) {
    return null;
  }

  const isKissanActive = location.pathname.includes('/menu/kissanfresh');

  return (
    <div 
      className="fixed bottom-0 left-0 right-0 z-[9999] md:hidden flex justify-center pb-4" 
      style={{ 
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
      }}
    >
      <div className="bg-white rounded-full shadow-lg px-8 py-4 flex items-center justify-around gap-8">
        {/* Home Tab */}
        <button
          onClick={() => navigate('/food')}
          className="flex flex-col items-center gap-1 transition-colors duration-200"
        >
          <Home className={`w-6 h-6 ${isActive('/food') ? 'text-green-600' : 'text-gray-400'}`} />
        </button>

        {/* Cafes Tab */}
        <button
          onClick={() => navigate('/cafes')}
          className="flex flex-col items-center gap-1 transition-colors duration-200"
        >
          <Store className={`w-6 h-6 ${isActive('/cafes') ? 'text-green-600' : 'text-gray-400'}`} />
        </button>

        {/* Kissan Fresh Tab */}
        <button
          onClick={() => navigate('/menu/kissanfresh')}
          className="flex flex-col items-center gap-1 transition-colors duration-200"
        >
          <Apple className={`w-6 h-6 ${isKissanActive ? 'text-green-600' : 'text-gray-400'}`} />
        </button>

        {/* Circl Tab (feature-gated) */}
        {circlEnabled && (
          <button
            onClick={() => navigate('/circl')}
            className="flex flex-col items-center gap-1 transition-colors duration-200"
          >
            <Sparkles className={`w-6 h-6 ${isActive('/circl') ? 'text-green-600' : 'text-gray-400'}`} />
          </button>
        )}

      </div>
    </div>
  );
};

export default BottomNavigation;
