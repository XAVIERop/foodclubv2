import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, PlusCircle, Car, MessageSquare, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { isCirclEnabled } from '@/lib/appMode';

const tabs = [
  { icon: Search, label: 'Search', path: '/move' },
  { icon: PlusCircle, label: 'Publish', path: '/move/publish' },
  { icon: Car, label: 'Your rides', path: '/move/your-rides' },
  { icon: MessageSquare, label: 'Inbox', path: '/move/inbox' },
  { icon: User, label: 'Profile', path: '/move/profile' },
];

export default function MoveLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const circlEnabled = isCirclEnabled();

  const isActive = (path: string) => {
    if (path === '/move') return location.pathname === '/move';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-white md:bg-gray-50 flex flex-col">
      {/* Desktop Header */}
      <header className="hidden md:block sticky top-0 z-50 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/move" className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#0f53fa]" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
            </svg>
            <span className="text-xl font-bold text-gray-900">Circl Move</span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link to="/move" className={cn("text-sm font-medium transition-colors", isActive('/move') && !isActive('/move/publish') && !isActive('/move/your-rides') ? 'text-[#0f53fa]' : 'text-gray-600 hover:text-gray-900')}>
              Search
            </Link>
            <button
              onClick={() => navigate('/move/publish')}
              className="border border-[#0f53fa] text-[#0f53fa] px-4 py-2 rounded-full text-sm font-medium hover:bg-[#0f53fa]/5 transition-colors"
            >
              Offer a ride
            </button>
            {user ? (
              <Link to="/move/profile" className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
                  {(profile?.full_name || user.email || '?')[0].toUpperCase()}
                </div>
              </Link>
            ) : (
              <Link to="/auth" className="text-sm font-medium text-gray-600 hover:text-gray-900">Sign in</Link>
            )}
          </nav>
        </div>
      </header>

      {/* Page Content */}
      <div className="flex-1 md:pb-0 pb-20">
        <Outlet />
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
          {tabs.map((tab) => {
            const active = isActive(tab.path);
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 flex-1 py-2 transition-colors',
                  active ? 'text-[#0f53fa]' : 'text-gray-400'
                )}
              >
                <tab.icon className={cn('h-5 w-5', active && 'stroke-[2.5]')} />
                <span className="text-[10px] font-medium">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop Footer */}
      <footer className="hidden md:block bg-gray-50 border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-3 gap-8 text-sm">
            <div>
              <h4 className="font-bold text-gray-900 mb-3">Go anywhere with Circl Move</h4>
              <div className="space-y-2 text-gray-500">
                <p>Popular rides near MUJ</p>
                <p>Campus carpool destinations</p>
              </div>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-3">Travel with carpool</h4>
              <div className="space-y-2 text-gray-500">
                <p>MUJ → Jaipur Station</p>
                <p>MUJ → Jaipur Airport</p>
                <p>MUJ → Ajmer</p>
              </div>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-3">Find out more</h4>
              <div className="space-y-2 text-gray-500">
                <Link to="/help" className="block hover:text-gray-700">Help Centre</Link>
                <Link to={circlEnabled ? "/circl" : "/"} className="block hover:text-gray-700">
                  {circlEnabled ? "Back to Circl" : "Back to Food Club"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
