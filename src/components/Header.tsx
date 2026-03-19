import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { User, LogOut, Settings, Home, Coffee, Utensils, Bell, Receipt, Store, Package, Heart, MapPin, ChevronDown, ShoppingCart, BarChart3, Sparkles, List, Shield, Settings2, Gift, Wallet } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useNotificationSubscriptions } from '@/hooks/useSubscriptionManager';
import { useLocation as useLocationContext } from '@/contexts/LocationContext';
import { useIsMobile } from '@/hooks/use-mobile';
import NotificationCenter from './NotificationCenter';
import { isOffCampusUser, getUserResidency } from '@/utils/residencyUtils';
import { LocationSelector } from './LocationSelector';
import { useCart } from '@/hooks/useCart';
import { toast } from 'sonner';
import InlineSearchBar from './InlineSearchBar';

// Available hostel blocks
const HOSTEL_BLOCKS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'B11', 'B12', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'];

// Logo URLs
const LOGO_SIGNED_IN = 'https://ik.imagekit.io/foodclub/LOGO/FC%20Logomark%20Print.png?updatedAt=1764422196613';
const LOGO_SIGNED_OUT = 'https://ik.imagekit.io/foodclub/LOGO/Untitled%20design%20(10).png?updatedAt=1764250769631';

interface HeaderProps {
  selectedBlock?: string;
  onBlockChange?: (block: string) => void;
  onEmptyCartClick?: () => void;
}

const Header = ({ selectedBlock: propSelectedBlock, onBlockChange: propOnBlockChange, onEmptyCartClick }: HeaderProps = {}) => {
  const { user, profile, signOut, loading } = useAuth();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [isCafeOwner, setIsCafeOwner] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [navbarVisible, setNavbarVisible] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { selectedBlock: contextSelectedBlock, setSelectedBlock: contextSetSelectedBlock } = useLocationContext();
  const cartContext = useCart();
  const { getItemCount } = cartContext;
  
  // Use props if provided, otherwise use context
  const selectedBlock = propSelectedBlock || contextSelectedBlock;
  const setSelectedBlock = propOnBlockChange || contextSetSelectedBlock;
  
  const cartItemCount = getItemCount();

  // Check if we're on the home page (hero section)
  const isHomePage = location.pathname === '/';
  
  // Check if we're on a cafe page (for fixed navbar styling)
  // Exclude auth, checkout, and other non-cafe pages
  const excludedPaths = ['/', '/cafes', '/auth', '/checkout', '/grabit', '/profile', '/orders'];
  const isCafePage = location.pathname.includes('/bannaschowki') || 
                     location.pathname.includes('/table-order') ||
                     (location.pathname.startsWith('/menu/') && !excludedPaths.includes(location.pathname));

  // Prevent body scroll when dropdown is open
  useEffect(() => {
    if (isProfileDropdownOpen) {
      // Save current scroll position
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      
      return () => {
        // Restore scroll position
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [isProfileDropdownOpen]);

  // Check if user is a cafe owner or super admin
  useEffect(() => {
    if (!user) {
      setIsCafeOwner(false);
      setIsSuperAdmin(false);
      return;
    }

    const checkUserRoles = async () => {
      try {
        // First check if profile from useAuth has user_type
        if (profile?.user_type) {
          if (profile.user_type === 'cafe_owner') {
            setIsCafeOwner(true);
          }
          if (profile.user_type === 'super_admin') {
            setIsSuperAdmin(true);
          }
          // If we have user_type from profile, we can return early
          if (profile.user_type === 'cafe_owner' || profile.user_type === 'super_admin') {
            return;
          }
        }

        // If profile doesn't have user_type, fetch from database
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('user_type')
          .eq('id', user.id)
          .single();

        if (!profileError && profileData) {
          if (profileData.user_type === 'cafe_owner') {
            setIsCafeOwner(true);
          }
          if (profileData.user_type === 'super_admin') {
            setIsSuperAdmin(true);
          }
          if (profileData.user_type === 'cafe_owner' || profileData.user_type === 'super_admin') {
            return;
          }
        }

        // If not cafe_owner in profiles, check cafe_staff table
        const { data: staffData, error: staffError } = await supabase
          .from('cafe_staff')
          .select('role')
          .eq('user_id', user.id)
          .in('role', ['owner', 'manager'])
          .eq('is_active', true)
          .maybeSingle();

        if (!staffError && staffData) {
          setIsCafeOwner(true);
        } else {
          setIsCafeOwner(false);
        }
      } catch (error) {
        console.error('Error checking user roles:', error);
        setIsCafeOwner(false);
        setIsSuperAdmin(false);
      }
    };

    checkUserRoles();
  }, [user, profile]);

  const handleAuthAction = () => {
    if (user) {
      signOut();
    } else {
      navigate('/auth');
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  // Fetch unread notifications count
  useEffect(() => {
    if (!user) return;

    const fetchUnreadCount = async () => {
      try {
        const { count, error } = await supabase
          .from('order_notifications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false);

        if (!error && count !== null) {
          setUnreadNotifications(count);
        } else if (error) {
          console.warn('Failed to fetch notifications count:', error.message);
          // Don't crash the app, just set to 0
          setUnreadNotifications(0);
        }
      } catch (error) {
        console.error('Error fetching unread notifications:', error);
        // Don't crash the app, just set to 0
        setUnreadNotifications(0);
      }
    };

    fetchUnreadCount();
  }, [user]);

  // Set up real-time subscription for notifications using centralized manager
  useNotificationSubscriptions(
    user?.id || null,
    null, // No cafeId for user notifications
    (newNotification) => {
      console.log('Header: New notification received via centralized subscription:', newNotification);
      setUnreadNotifications(prev => prev + 1);
    }
  );

  // Scroll-based hide/show for mobile navbar
  useEffect(() => {
    if (!isMobile || isCafePage) return; // Don't apply scroll effect on cafe pages

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Show navbar when scrolling up or at the top
      if (currentScrollY < lastScrollY || currentScrollY < 10) {
        setNavbarVisible(true);
      } 
      // Hide navbar when scrolling down (but not at the very top)
      else if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setNavbarVisible(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY, isMobile, isCafePage]);

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/circl", label: "Circl", icon: Sparkles },
  ];

  // Hide navbar on mobile for cafe pages (but NOT for table-order pages)
  if (isMobile && isCafePage && !location.pathname.includes('/table-order')) {
    return null;
  }

  return (
    <header className={`w-full fixed top-0 left-0 right-0 z-[100] text-gray-900 bg-white border-b border-gray-200 ${
      isMobile 
        ? `transform transition-transform duration-300 ${navbarVisible ? 'translate-y-0' : '-translate-y-full'}` // Mobile with scroll hide/show
        : 'z-50 text-foreground' // Desktop
    } m-0 ${isMobile ? 'overflow-hidden' : ''}`}>
      <div className={`${isMobile ? 'w-full' : 'w-full max-w-[1400px] mx-auto px-6 sm:px-8 lg:px-12'} ${isMobile ? 'pb-0' : 'py-0'}`}>
        {/* Navbar container - Fixed solid navbar for all pages */}
        {!isMobile ? (
          <div className="bg-white">
            <div className="flex h-16 items-center justify-between px-6 gap-4">
              {/* Left Section - Logo (always visible on desktop) */}
              <div className="flex items-center">
            <Link 
              to="/" 
              className="flex items-center space-x-1 hover:scale-105 transition-transform cursor-pointer"
            >
              <img 
                src={user ? LOGO_SIGNED_IN : LOGO_SIGNED_OUT} 
                alt="Food Club Logo" 
                className={isMobile 
                  ? "h-8 w-auto object-contain" 
                  : user 
                    ? "h-10 w-auto object-contain" 
                    : "h-7 w-auto object-contain"}
              />
            </Link>
              </div>

              {/* Center Section - Inline Search Bar */}
              <InlineSearchBar 
                selectedBlock={selectedBlock} 
                onBlockChange={setSelectedBlock}
              />

              {/* Right Section - User Actions */}
              <div className="flex items-center space-x-2 sm:space-x-4">
            {loading ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-xs text-muted-foreground">Loading...</span>
              </div>
            ) : user && profile ? (
              <>
                {/* Notifications */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="relative hidden sm:inline-flex w-10 h-10 text-foreground hover:text-foreground bg-gray-50 hover:bg-gray-100 rounded-lg p-0 transition-all duration-200 border-0"
                  onClick={() => setIsNotificationOpen(true)}
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifications > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500 text-white font-semibold">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </Badge>
                  )}
                </Button>

                {/* Favorites Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="relative hidden sm:inline-flex w-10 h-10 text-foreground hover:text-foreground bg-gray-50 hover:bg-gray-100 rounded-lg p-0 transition-all duration-200 border-0"
                  onClick={() => navigate('/cafes?favorites=true')}
                >
                  <Heart className="w-5 h-5" />
                </Button>

                {/* Cart Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (cartItemCount > 0) {
                      // Get cafe from cart context
                      const cartCafe = cartContext?.cafe;
                      
                      // Build checkout URL
                      let checkoutUrl = '/checkout';
                      if (cartCafe?.id) {
                        checkoutUrl = `/checkout?cafe=${cartCafe.id}`;
                      }
                      
                      navigate(checkoutUrl);
                    } else {
                      // Trigger the empty cart banner if callback is provided
                      if (onEmptyCartClick) {
                        onEmptyCartClick();
                      } else {
                        // Fallback to toast if no callback (for other pages)
                        toast.info('Your cart is empty', {
                          description: 'Add items to your cart to checkout',
                        });
                      }
                    }
                  }}
                  className="relative hidden sm:inline-flex w-10 h-10 text-gray-700 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-lg p-0 transition-all duration-200 border-0"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {cartItemCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-orange-500 text-white border-2 border-white shadow-md font-bold">
                      {cartItemCount > 9 ? '9+' : cartItemCount}
                    </Badge>
                  )}
                </Button>

                {/* Profile Dropdown */}
                <DropdownMenu open={isProfileDropdownOpen} onOpenChange={setIsProfileDropdownOpen}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-10 w-10 rounded-full text-foreground hover:text-foreground hover:bg-white/60 backdrop-blur-sm p-2 transition-all duration-200 hover:scale-110 active:scale-95 border border-transparent hover:border-gray-200/50">
                      <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                        <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
                        <AvatarFallback className="bg-orange-100 text-orange-700 font-semibold">{profile?.full_name?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56 z-[200]" align="end" onEscapeKeyDown={() => setIsProfileDropdownOpen(false)}>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{profile?.full_name}</p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {profile?.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => {
                      setIsProfileDropdownOpen(false);
                      navigate('/profile');
                    }}>
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                      setIsProfileDropdownOpen(false);
                      navigate('/orders');
                    }}>
                      <Package className="mr-2 h-4 w-4" />
                      <span>My Orders</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                      setIsProfileDropdownOpen(false);
                      navigate('/points');
                    }}>
                      <Gift className="mr-2 h-4 w-4" />
                      <span>Loyalty Points</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                      setIsProfileDropdownOpen(false);
                      navigate('/cafes?favorites=true');
                    }}>
                      <Heart className="mr-2 h-4 w-4" />
                      <span>My Favorites</span>
                    </DropdownMenuItem>
                    {user?.email === 'pulkit.229302047@muj.manipal.edu' && (
                      <DropdownMenuItem onClick={() => {
                        setIsProfileDropdownOpen(false);
                        navigate('/admin/referrals');
                      }}>
                        <BarChart3 className="mr-2 h-4 w-4" />
                        <span>Referral Dashboard</span>
                      </DropdownMenuItem>
                    )}
                    {(isSuperAdmin || profile?.user_type === 'super_admin' || user?.email === 'pulkit.229302047@muj.manipal.edu') && (
                      <>
                        <DropdownMenuItem onClick={() => {
                          setIsProfileDropdownOpen(false);
                          navigate('/super-admin');
                        }}>
                          <Shield className="mr-2 h-4 w-4" />
                          <span>Super Admin</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setIsProfileDropdownOpen(false);
                          navigate('/operations');
                        }}>
                          <Settings2 className="mr-2 h-4 w-4" />
                          <span>Operations</span>
                        </DropdownMenuItem>
                      </>
                    )}
                    {isCafeOwner && (
                      <>
                        <DropdownMenuItem onClick={() => {
                          setIsProfileDropdownOpen(false);
                          navigate('/cafe-dashboard');
                        }}>
                          <Store className="mr-2 h-4 w-4" />
                          <span>Cafe Dashboard</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setIsProfileDropdownOpen(false);
                          navigate('/pos-dashboard');
                        }}>
                          <Receipt className="mr-2 h-4 w-4" />
                          <span>POS Dashboard</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setIsProfileDropdownOpen(false);
                          navigate('/admin/menu-organizer');
                        }}>
                          <List className="mr-2 h-4 w-4" />
                          <span>Menu Organizer</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setIsProfileDropdownOpen(false);
                          navigate('/cafe-earnings');
                        }}>
                          <Wallet className="mr-2 h-4 w-4" />
                          <span>Earnings</span>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => {
                      setIsProfileDropdownOpen(false);
                      signOut();
                    }}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                {/* Profile Icon Button - Navigate to Auth */}
                <Button 
                  variant="ghost" 
                  onClick={() => navigate('/auth')}
                  className="relative h-10 w-10 rounded-full text-foreground hover:text-foreground hover:bg-orange-50/80 backdrop-blur-sm p-2 transition-all duration-300 hover:scale-110 active:scale-95 border-2 border-gray-200/50 hover:border-orange-300/60 shadow-sm hover:shadow-md group"
                >
                  <Avatar className="h-10 w-10 border-2 border-white shadow-sm group-hover:border-orange-200 transition-colors duration-300">
                    <AvatarFallback className="bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 group-hover:from-orange-100 group-hover:to-orange-200 group-hover:text-orange-700 transition-all duration-300">
                      <User className="h-5 w-5 group-hover:scale-110 transition-transform duration-300" />
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </>
            )}

              </div>
            </div>
          </div>
        ) : (
          /* Mobile navbar - Fixed solid navbar */
          <div className="bg-white">
            <div className="flex h-16 items-center justify-between px-5">
              {/* Left Section - Logo */}
              <div className="flex items-center">
                <Link 
                  to="/" 
                  className="flex items-center space-x-1 hover:scale-105 transition-transform cursor-pointer"
                >
                  <img
                    src={LOGO_SIGNED_IN}
                    alt="Food Club Logo"
                    className="h-8 w-auto object-contain"
                  />
                </Link>
              </div>

              {/* Right Section - Profile Icon Only (Mobile) */}
              <div className="flex items-center">
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  </div>
                ) : user && profile ? (
                  <DropdownMenu open={isProfileDropdownOpen} onOpenChange={setIsProfileDropdownOpen}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="relative h-10 w-10 rounded-full text-foreground hover:text-foreground hover:bg-orange-100 p-2 transition-all duration-200 hover:scale-110 active:scale-95">
                        <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                          <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
                          <AvatarFallback className="bg-orange-100 text-orange-700 font-semibold">
                            {profile?.full_name?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 z-[200]" align="end" onEscapeKeyDown={() => setIsProfileDropdownOpen(false)}>
                      <DropdownMenuLabel className="font-normal">
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-medium leading-none">{profile?.full_name}</p>
                          <p className="text-xs leading-none text-muted-foreground">
                            {profile?.email}
                          </p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => {
                        setIsProfileDropdownOpen(false);
                        navigate('/profile');
                      }}>
                        <User className="mr-2 h-4 w-4" />
                        <span>Profile</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        setIsProfileDropdownOpen(false);
                        navigate('/orders');
                      }}>
                        <Package className="mr-2 h-4 w-4" />
                        <span>My Orders</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        setIsProfileDropdownOpen(false);
                        navigate('/points');
                      }}>
                        <Gift className="mr-2 h-4 w-4" />
                        <span>Loyalty Points</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        setIsProfileDropdownOpen(false);
                        navigate('/cafes?favorites=true');
                      }}>
                        <Heart className="mr-2 h-4 w-4" />
                        <span>My Favorites</span>
                      </DropdownMenuItem>
                      {user?.email === 'pulkit.229302047@muj.manipal.edu' && (
                        <DropdownMenuItem onClick={() => {
                          setIsProfileDropdownOpen(false);
                          navigate('/admin/referrals');
                        }}>
                          <BarChart3 className="mr-2 h-4 w-4" />
                          <span>Referral Dashboard</span>
                        </DropdownMenuItem>
                      )}
                      {(isSuperAdmin || profile?.user_type === 'super_admin' || user?.email === 'pulkit.229302047@muj.manipal.edu') && (
                        <>
                          <DropdownMenuItem onClick={() => {
                            setIsProfileDropdownOpen(false);
                            navigate('/super-admin');
                          }}>
                            <Shield className="mr-2 h-4 w-4" />
                            <span>Super Admin</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setIsProfileDropdownOpen(false);
                            navigate('/operations');
                          }}>
                            <Settings2 className="mr-2 h-4 w-4" />
                            <span>Operations</span>
                          </DropdownMenuItem>
                        </>
                      )}
                      {isCafeOwner && (
                        <>
                          <DropdownMenuItem onClick={() => {
                            setIsProfileDropdownOpen(false);
                            navigate('/cafe-dashboard');
                          }}>
                            <Store className="mr-2 h-4 w-4" />
                            <span>Cafe Dashboard</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setIsProfileDropdownOpen(false);
                            navigate('/pos-dashboard');
                          }}>
                            <Receipt className="mr-2 h-4 w-4" />
                            <span>POS Dashboard</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setIsProfileDropdownOpen(false);
                            navigate('/cafe-earnings');
                          }}>
                            <Wallet className="mr-2 h-4 w-4" />
                            <span>Earnings</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setIsProfileDropdownOpen(false);
                            navigate('/admin/menu-organizer');
                          }}>
                            <List className="mr-2 h-4 w-4" />
                            <span>Menu Organizer</span>
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => {
                        setIsProfileDropdownOpen(false);
                        signOut();
                      }}>
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Log out</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button 
                    variant="ghost" 
                    onClick={handleAuthAction}
                    className="relative h-10 w-10 rounded-full text-foreground hover:text-foreground hover:bg-orange-50/80 backdrop-blur-sm p-2 transition-all duration-300 hover:scale-110 active:scale-95 border-2 border-gray-200/50 hover:border-orange-300/60 shadow-sm hover:shadow-md group"
                  >
                    <Avatar className="h-10 w-10 border-2 border-white shadow-sm group-hover:border-orange-200 transition-colors duration-300">
                      <AvatarFallback className="bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 group-hover:from-orange-100 group-hover:to-orange-200 group-hover:text-orange-700 transition-all duration-300">
                        <User className="h-5 w-5 group-hover:scale-110 transition-transform duration-300" />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Notification Center */}
      <NotificationCenter
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        userType="user"
      />
    </header>
  );
};

export default Header;
