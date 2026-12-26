import React from 'react';

export const LegalPage: React.FC<{ type: 'privacy' | 'terms' }> = ({ type }) => {
  const isPrivacy = type === 'privacy';
  return (
    <div className="min-h-screen bg-coffee px-4 pb-24 pt-28">
      <div className="mx-auto max-w-3xl rounded-3xl border border-cream/10 bg-[#1a110c] p-8 sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
          PLAZA CAFE Legal
        </p>
        <h1 className="mt-2 font-serif text-5xl text-warmwhite">
          {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
        </h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-mutedgrey">
          {isPrivacy ? (
            <>
              <p>
                PLAZA CAFE collects only the information needed to prepare, verify, and deliver your
                orders — including name, email, phone number, and delivery address.
              </p>
              <p>
                Payment processing is handled exclusively through Razorpay with server-side HMAC
                signature verification. We never store your card numbers, CVV, UPI PINs, or banking
                credentials on our servers.
              </p>
              <p>
                To request account or data deletion, contact{' '}
                <strong className="text-caramel">hello@plazacafe.in</strong>.
              </p>
            </>
          ) : (
            <>
              <p>
                Orders placed on PLAZA CAFE are confirmed only after server-side payment
                verification or Cash on Delivery acceptance. Estimated delivery windows may vary
                with weather and peak kitchen hours.
              </p>
              <p>
                Coupons and promotional offers are subject to minimum order thresholds, maximum
                discount caps, and expiry dates configured by management.
              </p>
              <p>
                For order disputes, cancellations, or eligible refunds, reach us at{' '}
                <strong className="text-caramel">+91 98765 43210</strong>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
