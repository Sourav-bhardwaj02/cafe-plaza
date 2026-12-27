import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { WifiOff } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomePage } from './pages/HomePage';
import { useAuthStore } from './store/useAuthStore';
import { useCartStore } from './store/useCartStore';
import { subscribeCatalogUpdates, useSiteStore } from './lib/realtime';

// Route-level code splitting so customers don't download Admin/Recharts/Delivery bundles on first load
const MenuPage = lazy(() => import('./pages/MenuPage').then((m) => ({ default: m.MenuPage })));
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })),
);
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const BookingsPage = lazy(() =>
  import('./pages/BookingsPage').then((m) => ({ default: m.BookingsPage })),
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })),
);
const PaymentSuccessPage = lazy(() =>
  import('./pages/PaymentSuccessPage').then((m) => ({ default: m.PaymentSuccessPage })),
);
const PaymentFailedPage = lazy(() =>
  import('./pages/PaymentFailedPage').then((m) => ({ default: m.PaymentFailedPage })),
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage })),
);
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const DeliveryPage = lazy(() =>
  import('./pages/DeliveryPage').then((m) => ({ default: m.DeliveryPage })),
);
const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-coffee pt-24">
      <div className="flex flex-col items-center gap-3">
        <span className="h-9 w-9 animate-spin rounded-full border-2 border-caramel/25 border-t-caramel" />
        <p className="text-xs uppercase tracking-[0.24em] text-mutedgrey">Loading…</p>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell() {
  const initAuth = useAuthStore((s) => s.init);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const fetchSiteData = useSiteStore((s) => s.fetchSiteData);
  const location = useLocation();
  const isAdminPanel = location.pathname.startsWith('/admin');
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    initAuth().then(() => fetchCart());
    fetchSiteData();

    const onAuthChanged = () => {
      fetchCart();
    };
    const onOnline = () => {
      setOnline(true);
      fetchCart();
      fetchSiteData();
    };
    const onOffline = () => setOnline(false);

    window.addEventListener('plaza:auth-changed', onAuthChanged);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const unsubscribe = subscribeCatalogUpdates((payload) => {
      if (payload.resource === 'settings' || payload.resource === 'content') {
        fetchSiteData();
      }
      // Always revalidate cart prices & availability when catalog mutates
      if (
        !payload.resource ||
        ['products', 'customizations', 'coupons', 'settings'].includes(payload.resource)
      ) {
        fetchCart();
      }
    });

    return () => {
      window.removeEventListener('plaza:auth-changed', onAuthChanged);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      unsubscribe();
    };
  }, [initAuth, fetchCart, fetchSiteData]);

  useEffect(() => {
    if (isAdminPanel) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [isAdminPanel]);

  return (
    <div className="flex min-h-screen flex-col bg-coffee text-cream">
      <ScrollToTop />
      {!isAdminPanel && <Navbar />}
      {!online && (
        <div
          role="status"
          className="fixed inset-x-0 top-16 z-[70] flex items-center justify-center gap-2 bg-amber-600 px-4 py-1.5 text-center text-xs font-medium text-white shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          You are offline. Changes will sync once your connection returns.
        </div>
      )}
      <main className={`flex-1 ${isAdminPanel ? '' : 'pb-16 md:pb-0'}`}>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* PANEL 1: CUSTOMER APPLICATION */}
            <Route path="/" element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/book" element={<BookingsPage />} />
            <Route path="/product/:id" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/payment/success" element={<PaymentSuccessPage />} />
            <Route path="/payment-success/:orderNumber" element={<PaymentSuccessPage />} />
            <Route path="/payment/failed" element={<PaymentFailedPage />} />
            <Route path="/track" element={<TrackOrderPage />} />
            <Route path="/track/:orderNumber" element={<TrackOrderPage />} />
            <Route path="/track-order/:orderNumber" element={<TrackOrderPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/orders" element={<ProfilePage />} />
            <Route path="/favorites" element={<ProfilePage />} />

            {/* PANEL 2: ADMIN MANAGEMENT APPLICATION */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/*" element={<AdminPage />} />

            {/* DELIVERY PERSONNEL PORTAL */}
            <Route path="/delivery" element={<DeliveryPage />} />

            {/* LEGAL */}
            <Route path="/privacy" element={<LegalPage type="privacy" />} />
            <Route path="/terms" element={<LegalPage type="terms" />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </main>
      {!isAdminPanel && <Footer />}
      {!isAdminPanel && <CartDrawer />}
      {!isAdminPanel && <MobileBottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppShell />
    </BrowserRouter>
  );
}
