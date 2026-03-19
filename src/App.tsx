import { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { trackPageView } from "@/utils/googleAnalytics";
import { AuthProvider } from "@/hooks/useAuth";
import { LocationProvider } from "@/contexts/LocationContext";
import { CartProvider } from "@/hooks/useCart";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { SecurityProvider, SecurityIndicator } from "@/components/SecurityProvider";
import PWAUpdateManager from "@/components/PWAUpdateManager";
import PWAInstallPrompt from "@/components/PWAInstallPrompt";
import PushNotificationPrompt from "@/components/PushNotificationPrompt";
import ProtectedRoute from "@/components/ProtectedRoute";
import BottomNavigation from "./components/BottomNavigation";
import ScrollToTop from "./components/ScrollToTop";
import MobileFloatingCart from "./components/MobileFloatingCart";
import LoadingSpinner from "./components/LoadingSpinner";
import ErrorBoundary from "./components/ErrorBoundary";
// SentryTestButton disabled - @sentry/react import patches React internals and breaks hooks in dev
// import { SentryTestButton } from "./components/SentryTestButton";
import { GlobalRatingPopup } from "./components/GlobalRatingPopup";
import { soundNotificationService } from "@/services/soundNotificationService";
import { isCirclEnabled } from "@/lib/appMode";
// import MobileErrorHandler from "./components/MobileErrorHandler";

// Performance Monitor and Dashboard disabled (duplicate usePerformanceMonitor exports cause hook conflict)
// const PerformanceMonitor = lazy(() => import("./components/PerformanceMonitor"));
// const PerformanceDashboard = lazy(() => import("./components/PerformanceDashboard"));

// Lazy load all pages for better performance
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const MenuModern = lazy(() => import("./pages/MenuModern"));
const Checkout = lazy(() => import("./pages/Checkout"));
const PaymentCallback = lazy(() => import("./pages/PaymentCallback"));
const OrderConfirmation = lazy(() => import("./pages/OrderConfirmation"));
const OrderTracking = lazy(() => import("./pages/OrderTracking"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const OrderAnalyticsPage = lazy(() => import("./pages/OrderAnalyticsPage"));
const Cafes = lazy(() => import("./pages/Cafes"));
const Grocery = lazy(() => import("./pages/Grocery"));
const GroceryCategory = lazy(() => import("./pages/GroceryCategory"));
const QRCodePage = lazy(() => import("./pages/QRCodePage"));
const Profile = lazy(() => import("./pages/Profile"));
const PointsHistory = lazy(() => import("./pages/PointsHistory"));
const ReferralTest = lazy(() => import("./pages/ReferralTest"));
const DatabaseTest = lazy(() => import("./pages/DatabaseTest"));
const AdminReferrals = lazy(() => import("./pages/AdminReferrals"));
const CafeDashboard = lazy(() => import("./pages/CafeDashboard"));
const CafeManagement = lazy(() => import("./pages/CafeManagement"));
const EnhancedCafeCardDemo = lazy(() => import("./components/EnhancedCafeCardDemo"));
const POSDashboard = lazy(() => import("./pages/POSDashboard"));
const KitchenDisplay = lazy(() => import("./pages/KitchenDisplay"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const SuperAdminDashboard = lazy(() => import("./pages/SuperAdminDashboard"));
const EventRegistrationsDashboard = lazy(() => import("./pages/EventRegistrationsDashboard"));
const RiderPortal = lazy(() => import("./pages/RiderPortal"));
const EnvCheck = lazy(() => import("./pages/EnvCheck"));
const NotFound = lazy(() => import("./pages/NotFound"));
const TableOrder = lazy(() => import("./pages/TableOrder"));
const TableOrderSelection = lazy(() => import("./pages/TableOrderSelection"));
const TableQRGenerator = lazy(() => import("./pages/TableQRGenerator"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const TestEmail = lazy(() => import("./pages/TestEmail"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const Support = lazy(() => import("./pages/Support"));
const OperationsDashboard = lazy(() => import("./pages/OperationsDashboard"));
const MenuOrganizer = lazy(() => import("./pages/MenuOrganizer"));
const CafeEarnings = lazy(() => import("./pages/CafeEarnings"));

// Circl & Stay
const CirclHome = lazy(() => import("./pages/CirclHome"));
const CirclHub = lazy(() => import("./pages/CirclHub"));
const StayHome = lazy(() => import("./pages/StayHome"));
const StayExplore = lazy(() => import("./pages/StayExplore"));
const StayPropertyDetail = lazy(() => import("./pages/StayPropertyDetail"));
const StaySaved = lazy(() => import("./pages/StaySaved"));
const StayOwnerDashboard = lazy(() => import("./pages/StayOwnerDashboard"));
const StayAddProperty = lazy(() => import("./pages/StayAddProperty"));
const StayBottomNavigation = lazy(() => import("./components/stay/StayBottomNavigation"));
const StayInbox = lazy(() => import("./pages/StayInbox"));
const StayProfile = lazy(() => import("./pages/StayProfile"));

// Move Module
const MoveLayout = lazy(() => import("./components/move/MoveLayout"));
const MoveSearch = lazy(() => import("./pages/MoveSearch"));
const MovePublish = lazy(() => import("./pages/MovePublish"));
const MoveYourRides = lazy(() => import("./pages/MoveYourRides"));
const MoveInbox = lazy(() => import("./pages/MoveInbox"));
const MoveProfile = lazy(() => import("./pages/MoveProfile"));
const MoveSearchResults = lazy(() => import("./pages/MoveSearchResults"));
const MoveRideDetail = lazy(() => import("./pages/MoveRideDetail"));
const MoveDashboard = lazy(() => import("./pages/MoveDashboard"));
const MoveRentals = lazy(() => import("./pages/MoveRentals"));
const MoveRideHistory = lazy(() => import("./pages/MoveRideHistory"));
const MoveDriverSignup = lazy(() => import("./pages/MoveDriverSignup"));
const MoveRentalSignup = lazy(() => import("./pages/MoveRentalSignup"));
const MoveAddVehicle = lazy(() => import("./pages/MoveAddVehicle"));
const MoveMyVehicles = lazy(() => import("./pages/MoveMyVehicles"));
const MoveRentalBookings = lazy(() => import("./pages/MoveRentalBookings"));
const MoveDriverDashboard = lazy(() => import("./components/move/dashboards/DriverDashboard"));
const MoveRentalOwnerDashboard = lazy(() => import("./components/move/dashboards/RentalOwnerDashboard"));

// Using optimized query client from lib/queryClient.ts

// Component to track page views
const PageViewTracker = () => {
  const location = useLocation();
  
  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location]);
  
  return null;
};

const App = () => {
  const circlEnabled = isCirclEnabled();
  // Listen for PLAY_ORDER_ALARM messages from the service worker
  // This triggers the loud alarm when a new-order push notification arrives
  // even if the user is on a different tab/page of the app
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const handleSWMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PLAY_ORDER_ALARM') {
        console.log('🔔 Service worker triggered alarm for new order push');
        soundNotificationService.playOrderReceivedSound();
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSWMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSWMessage);
    };
  }, []);
  
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <SecurityProvider>
              <LocationProvider>
                <CartProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                  <ScrollToTop>
                    <PageViewTracker />
                    <Suspense
                      fallback={
                        <div className="min-h-[50vh] px-4 py-10">
                          <LoadingSpinner size="lg" text="Loading page..." />
                          <div className="mx-auto mt-6 max-w-2xl rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                            <p className="font-semibold">Network advisory for affected users</p>
                            <p className="text-sky-700">
                              If loading takes too long, your network may be affected by a known ISP connectivity issue in India.
                            </p>
                            <p className="text-sky-700">
                              Workarounds: retry, switch Wi-Fi/mobile network, or use alternate DNS (1.1.1.1 / 8.8.8.8).
                            </p>
                          </div>
                        </div>
                      }
                    >
                      <Routes>
                      <Route path="/" element={<CirclHome />} />
                      <Route path="/food" element={<Index />} />
                      <Route path="/auth" element={<Auth />} />
                      <Route path="/menu/:cafeIdentifier" element={<MenuModern />} />
                      <Route path="/checkout" element={<Checkout />} />
                      <Route path="/payment/callback" element={<PaymentCallback />} />
                      <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
                      <Route path="/orders" element={<MyOrders />} />
                      <Route path="/order-analytics" element={<OrderAnalyticsPage />} />
                      <Route path="/cafes" element={<Cafes />} />
                      <Route path="/bannaschowki" element={<MenuModern />} />
                      <Route path="/grabit" element={<Grocery />} />
                      <Route path="/grabit/category/:categoryId" element={<GroceryCategory />} />
                      {/* <Route path="/rewards" element={<CafeRewards />} /> */} {/* Disabled for simplified version */}
                      <Route path="/qr-code" element={<QRCodePage />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/points" element={<PointsHistory />} />
                      <Route path="/referral-test" element={<ReferralTest />} />
                      <Route path="/database-test" element={<DatabaseTest />} />
                      <Route path="/admin/referrals" element={<AdminReferrals />} />

                      <Route path="/cafe-dashboard" element={<CafeDashboard />} />
                      <Route path="/cafe-earnings" element={<CafeEarnings />} />
                      <Route path="/cafe-management" element={<CafeManagement />} />
                      <Route path="/demo-enhanced-card" element={<EnhancedCafeCardDemo />} />
                      <Route path="/pos-dashboard" element={<POSDashboard />} />
                      <Route path="/kitchen-display" element={<KitchenDisplay />} />
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/super-admin" element={<SuperAdminDashboard />} />
                      <Route path="/admin/event-registrations" element={<EventRegistrationsDashboard />} />
                      <Route path="/rider-portal" element={<RiderPortal />} />
                      <Route path="/env-check" element={<EnvCheck />} />
                      <Route path="/test-email" element={<TestEmail />} />
                      
                      {/* Table QR Order Routes */}
                      <Route path="/table-order/:cafeSlug/:tableNumber" element={<TableOrder />} />
                      <Route path="/table-order/:cafeSlug" element={<TableOrderSelection />} />
                      <Route path="/table-qr-generator" element={<TableQRGenerator />} />
                      
                      {/* Legal Pages */}
                      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                      <Route path="/terms-of-service" element={<TermsOfService />} />
                      <Route path="/refund-policy" element={<RefundPolicy />} />
                      
                      {/* Support Pages */}
                      <Route path="/help" element={<HelpCenter />} />
                      <Route path="/support" element={<Support />} />
                      
                      {/* Operations Dashboard */}
                      <Route path="/operations" element={<OperationsDashboard />} />
                      
                      {/* Menu Organizer */}
                      <Route path="/admin/menu-organizer/:cafeId?" element={<MenuOrganizer />} />
                      
                      {/* Circl/Stay Module (feature-gated) */}
                      {circlEnabled && (
                        <>
                          <Route path="/circl" element={<CirclHub />} />
                          <Route path="/stay" element={<StayHome />} />
                          <Route path="/stay/explore" element={<StayExplore />} />
                          <Route path="/stay/property/:id" element={<StayPropertyDetail />} />
                          <Route path="/stay/saved" element={<StaySaved />} />
                          <Route path="/stay/inbox" element={<StayInbox />} />
                          <Route path="/stay/profile" element={<StayProfile />} />
                          <Route path="/stay/owner" element={<StayOwnerDashboard />} />
                          <Route path="/stay/owner/add" element={<StayAddProperty />} />
                          <Route path="/stay/owner/edit/:id" element={<StayAddProperty />} />
                        </>
                      )}

                      {/* Move Module — BlaBlaCar-style with bottom nav */}
                      <Route path="/move" element={<MoveLayout />}>
                        <Route index element={<MoveSearch />} />
                        <Route path="publish" element={<MovePublish />} />
                        <Route path="your-rides" element={<MoveYourRides />} />
                        <Route path="inbox" element={<MoveInbox />} />
                        <Route path="profile" element={<MoveProfile />} />
                      </Route>
                      {/* Move pages without bottom nav */}
                      <Route path="/move/results" element={<MoveSearchResults />} />
                      <Route path="/move/ride/:id" element={<MoveRideDetail />} />
                      <Route path="/move/dashboard" element={<MoveDashboard />} />
                      <Route path="/move/rentals" element={<MoveRentals />} />
                      <Route path="/move/ride-history" element={<MoveRideHistory />} />
                      <Route path="/move/driver-signup" element={<MoveDriverSignup />} />
                      <Route path="/move/rental-signup" element={<MoveRentalSignup />} />
                      <Route path="/move/driver-dashboard" element={<MoveDriverDashboard />} />
                      <Route path="/move/rental-dashboard" element={<MoveRentalOwnerDashboard />} />
                      <Route path="/move/add-vehicle" element={<MoveAddVehicle />} />
                      <Route path="/move/my-vehicles" element={<MoveMyVehicles />} />
                      <Route path="/move/rental-bookings" element={<MoveRentalBookings />} />
                      
                      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </ScrollToTop>
              
              {/* Bottom Navigation - Mobile Only */}
              <BottomNavigation />
              <StayBottomNavigation />
              
              {/* Performance Monitor - Disabled (causes hook conflict with duplicate usePerformanceMonitor exports) */}
              {/* {import.meta.env.DEV && (
                <Suspense fallback={null}>
                  <PerformanceMonitor />
                  <PerformanceDashboard />
                </Suspense>
              )} */}
              {/* Sentry Test Button disabled - causes hook conflict */}
              {/* <SecurityIndicator /> */}
              <PWAUpdateManager />
              {/* <PWAInstallPrompt /> */}
              <PushNotificationPrompt />
              <GlobalRatingPopup />
              <MobileFloatingCart />
            </BrowserRouter>
          </TooltipProvider>
        </CartProvider>
        </LocationProvider>
        </SecurityProvider>
        </AuthProvider>
        <SpeedInsights />
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
