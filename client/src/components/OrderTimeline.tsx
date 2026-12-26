import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { ORDER_STEPS, formatDateTime, getStatusStepIndex } from '../lib/format';
import type { OrderStatusEvent } from '../types';

interface OrderTimelineProps {
  currentStatus: string;
  history: OrderStatusEvent[];
}

export const OrderTimeline: React.FC<OrderTimelineProps> = ({ currentStatus, history }) => {
  const activeIdx = getStatusStepIndex(currentStatus);

  return (
    <div className="space-y-4">
      {ORDER_STEPS.map((step, idx) => {
        const done = idx < activeIdx || currentStatus === 'DELIVERED';
        const active = idx === activeIdx && currentStatus !== 'DELIVERED';
        const event = history.find((h) => h.status === step.key);

        return (
          <div key={step.key} className="relative flex items-start gap-4">
            {idx < ORDER_STEPS.length - 1 && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-8px)] w-[2px] ${
                  idx < activeIdx ? 'bg-caramel' : 'bg-cream/10'
                }`}
              />
            )}

            <motion.div
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                done
                  ? 'border-caramel bg-caramel text-coffee'
                  : active
                    ? 'border-caramel bg-espresso text-caramel shadow-[0_0_20px_rgba(189,135,85,0.45)]'
                    : 'border-cream/20 bg-coffee text-mutedgrey'
              }`}
            >
              {done ? (
                <Check className="h-4 w-4 stroke-[2.8]" />
              ) : (
                <span className="text-[11px] font-bold">{idx + 1}</span>
              )}
            </motion.div>

            <div className="flex-1 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4
                  className={`font-serif text-xl ${
                    done || active ? 'text-warmwhite' : 'text-mutedgrey'
                  }`}
                >
                  {step.label}
                  {active && (
                    <span className="ml-2 inline-block h-2 w-2 animate-pulse rounded-full bg-caramel" />
                  )}
                </h4>
                {event && (
                  <span className="text-xs text-caramel/90">{formatDateTime(event.at)}</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-mutedgrey">{event?.note || step.desc}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
