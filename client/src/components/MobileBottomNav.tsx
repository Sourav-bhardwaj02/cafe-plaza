import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, CalendarDays, Home, ShoppingBag, User } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';

export const MobileBottomNav: React.FC = () => {
  const { pathname } = useLocation();
  const items = useCartStore((s) => s.items);
  const user = useAuthStore((s) => s.user);
  const count = items.reduce((s, i) => s + i.quantity, 0);

  if (pathname.startsWith('/admin')) return null;

  const links = [
    { to: '/', label: 'Home', icon: Home, match: pathname === '/' },
    { to: '/menu', label: 'Menu', icon: BookOpen, match: pathname.startsWith('/menu') || pathname.startsWith('/product') },
    { to: '/bookings', label: 'Bookings', icon: CalendarDays, match: pathname.startsWith('/book') },
    { to: '/cart', label: 'Cart', icon: ShoppingBag, match: pathname === '/cart', badge: count },
    {
      to: user ? '/profile' : '/auth',
      label: 'Profile',
      icon: User,
      match: pathname.startsWith('/profile') || pathname.startsWith('/auth') || pathname.startsWith('/orders'),
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      style={{
        transform: 'translate3d(0,0,0)',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
        WebkitBackdropFilter: 'blur(22px)',
        backdropFilter: 'blur(22px)',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
      className="fixed inset-x-3 bottom-2.5 z-[60] rounded-2xl border border-caramel/25 bg-espresso/80 px-1.5 pt-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.65)] will-change-transform md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        {links.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition ${
              item.match ? 'text-caramel' : 'text-cream/70 active:text-cream'
            }`}
          >
            {item.match && (
              <span
                aria-hidden="true"
                className="absolute -top-1.5 h-0.5 w-6 rounded-full bg-caramel"
              />
            )}
            <div className="relative">
              <item.icon className="h-5 w-5" />
              {item.badge && item.badge > 0 ? (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-caramel px-1 text-[9px] font-bold text-coffee">
                  {item.badge}
                </span>
              ) : null}
            </div>
            <span>{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
};
