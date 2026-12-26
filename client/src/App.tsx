import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { BookingsPage } from './pages/BookingsPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { PaymentSuccessPage } from './pages/PaymentSuccessPage';
import { PaymentFailedPage } from './pages/PaymentFailedPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { LegalPage } from './pages/LegalPage';
import { useAuthStore } from './store/useAuthStore';
import { useCartStore } from './store/useCartStore';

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
  const location = useLocation();
  const isAdminPanel = location.pathname.startsWith('/admin');

  useEffect(() => {
    initAuth().then(() => fetchCart());
  }, [initAuth, fetchCart]);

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
      <main className={`flex-1 ${isAdminPanel ? '' : 'pb-16 md:pb-0'}`}>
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
      </main>
      {!isAdminPanel && <Footer />}
      {!isAdminPanel && <CartDrawer />}
      {!isAdminPanel && <MobileBottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
