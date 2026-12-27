import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * ReactBits / 21st.dev-inspired SpotlightCard:
 * Smooth cursor-tracking radial caramel spotlight glow on hover.
 */
export const SpotlightCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={ref}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: active ? 1 : 0,
          background: `radial-gradient(320px circle at ${pos.x}px ${pos.y}px, rgba(var(--accent-caramel), 0.22), transparent 65%)`,
        }}
      />
      <div className="relative z-[1] h-full">{children}</div>
    </div>
  );
};

/**
 * ReactBits-inspired ShinyText shimmer sweep.
 */
export const ShinyText: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  return (
    <span
      className={`inline-block bg-clip-text text-transparent ${className}`}
      style={{
        backgroundImage:
          'linear-gradient(110deg, rgb(var(--accent-caramel)) 20%, rgb(var(--fg-warmwhite)) 48%, rgb(var(--accent-caramel)) 78%)',
        backgroundSize: '220% 100%',
        animation: 'plazaShine 3.6s linear infinite',
      }}
    >
      {children}
    </span>
  );
};

/**
 * MotionSites-inspired smooth editorial blur-in heading reveal.
 */
export const BlurReveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
    whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    viewport={{ once: true, amount: 0.2 }}
    transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

/**
 * Seamless infinite editorial marquee ticker strip.
 */
export const MarqueeStrip: React.FC<{ items: string[] }> = ({ items }) => {
  const repeated = [...items, ...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-cream/10 bg-espresso/70 py-3.5">
      <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
        {repeated.map((label, idx) => (
          <span key={idx} className="inline-flex items-center gap-10">
            <span>{label}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-caramel/60" />
          </span>
        ))}
      </div>
    </div>
  );
};
