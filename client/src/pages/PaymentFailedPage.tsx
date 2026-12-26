import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export const PaymentFailedPage: React.FC = () => {
  const location = useLocation();
  const state = location.state as { reason?: string; orderNumber?: string } | null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-coffee px-4 pb-20 pt-28">
      <div className="w-full max-w-md rounded-3xl border border-rose-500/35 bg-[#1b120d] p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/40">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.28em] text-rose-400">
          Payment Incomplete
        </p>
        <h1 className="mt-2 font-serif text-4xl text-warmwhite">Payment Could Not Be Verified</h1>
        <p className="mt-3 text-sm text-mutedgrey">
          {state?.reason ||
            'Your payment was cancelled or declined. No amount was captured. You can safely retry checkout.'}
        </p>
        {state?.orderNumber && (
          <p className="mt-3 font-mono text-xs text-caramel">Ref: {state.orderNumber}</p>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/checkout" className="btn-primary flex-1">
            <RotateCcw className="h-4 w-4" /> Retry Payment
          </Link>
          <Link to="/cart" className="btn-outline flex-1">
            Review Cart
          </Link>
        </div>
      </div>
    </div>
  );
};
