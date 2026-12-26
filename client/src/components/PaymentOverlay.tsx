import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Loader2, ShieldCheck, XCircle } from 'lucide-react';

export type PaymentAnimState =
  | 'IDLE'
  | 'INITIATING'
  | 'PROCESSING'
  | 'VERIFYING'
  | 'SUCCESS'
  | 'FAILED'
  | 'CANCELLED';

export const ConfettiBurst: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#BD8755', '#F5EBDD', '#FFF9F0', '#34d399', '#eab308'];
    const particles = Array.from({ length: 90 }).map(() => ({
      x: canvas.width / 2,
      y: canvas.height / 2 - 40,
      vx: (Math.random() - 0.5) * 14,
      vy: Math.random() * -12 - 4,
      size: Math.random() * 7 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 10,
      life: 1,
    }));

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.rot += p.vr;
        p.life -= 0.012;
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.life;
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      if (alive) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[110]"
      aria-hidden="true"
    />
  );
};

export const PaymentOverlay: React.FC<{ state: PaymentAnimState }> = ({ state }) => {
  if (state === 'IDLE') return null;

  const copy: Record<Exclude<PaymentAnimState, 'IDLE'>, { title: string; subtitle: string }> = {
    INITIATING: {
      title: 'Initiating Secure Payment',
      subtitle: 'Creating encrypted Razorpay order on Plaza Cafe servers...',
    },
    PROCESSING: {
      title: 'Processing Payment',
      subtitle: 'Waiting for payment gateway confirmation...',
    },
    VERIFYING: {
      title: 'Verifying Payment Signature',
      subtitle: 'Running server-side HMAC-SHA256 verification before confirming...',
    },
    SUCCESS: {
      title: 'Payment Verified!',
      subtitle: 'Preparing your animated digital receipt...',
    },
    FAILED: {
      title: 'Payment Failed',
      subtitle: 'No amount was captured. Redirecting to retry options...',
    },
    CANCELLED: {
      title: 'Payment Cancelled',
      subtitle: 'You can safely retry whenever you are ready.',
    },
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-coffee/90 p-6 backdrop-blur-md">
        {state === 'SUCCESS' && <ConfettiBurst />}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="w-full max-w-sm rounded-3xl border border-caramel/35 bg-[#1b120d] p-8 text-center shadow-2xl"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center">
            {state === 'SUCCESS' ? (
              <motion.div
                initial={{ rotateY: 180, scale: 0.5 }}
                animate={{ rotateY: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 16 }}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-2 ring-emerald-400 shadow-[0_0_40px_rgba(52,211,153,0.45)]"
              >
                <Check className="h-10 w-10 stroke-[3]" />
              </motion.div>
            ) : state === 'FAILED' || state === 'CANCELLED' ? (
              <motion.div
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 ring-2 ring-rose-400"
              >
                <XCircle className="h-10 w-10" />
              </motion.div>
            ) : (
              <div className="relative flex h-20 w-20 items-center justify-center">
                <Loader2 className="h-14 w-14 animate-spin text-caramel" />
                <ShieldCheck className="absolute h-6 w-6 text-warmwhite" />
              </div>
            )}
          </div>

          <h3 className="mt-5 font-serif text-3xl text-warmwhite">{copy[state].title}</h3>
          <p className="mt-2 text-xs text-mutedgrey">{copy[state].subtitle}</p>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
