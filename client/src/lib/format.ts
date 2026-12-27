export const formatINR = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

export const formatDateTime = (iso?: string) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const ORDER_STEPS = [
  { key: 'ORDER_PLACED', label: 'Order Placed', desc: 'We have received your order' },
  { key: 'PAYMENT_CONFIRMED', label: 'Payment Confirmed', desc: 'Payment verified securely' },
  { key: 'ORDER_ACCEPTED', label: 'Order Accepted', desc: 'Confirmed by Food Plaza kitchen' },
  { key: 'PREPARING', label: 'Preparing Your Food', desc: 'Freshly brewed & crafted to order' },
  { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup', desc: 'Packed hot and quality checked' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'On the way to your doorstep' },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Enjoy your Food Plaza moment' },
] as const;

export const getStatusLabel = (status: string) => {
  const found = ORDER_STEPS.find((s) => s.key === status);
  return found ? found.label : status.replace(/_/g, ' ');
};

export const getStatusStepIndex = (status: string) => {
  const idx = ORDER_STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
};

export const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('') || 'PC';
