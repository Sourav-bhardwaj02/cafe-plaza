import type { Request, Response, NextFunction } from 'express';

/**
 * Valid order status transitions preventing illegal state jumps (e.g. DELIVERED -> ORDER_PLACED).
 * Same-status transitions are allowed as idempotent updates.
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<string, string[]> = {
  ORDER_PLACED: ['PAYMENT_CONFIRMED', 'ORDER_ACCEPTED', 'PREPARING', 'CANCELLED', 'REJECTED'],
  PAYMENT_CONFIRMED: ['ORDER_ACCEPTED', 'PREPARING', 'CANCELLED', 'REJECTED'],
  ORDER_ACCEPTED: ['PREPARING', 'READY_FOR_PICKUP', 'CANCELLED', 'REJECTED'],
  PREPARING: ['READY_FOR_PICKUP', 'CANCELLED'],
  READY_FOR_PICKUP: ['OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
  REJECTED: [],
};

export function isValidOrderTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return true;
  const allowed = ALLOWED_ORDER_TRANSITIONS[fromStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}

/**
 * Neutralizes Excel/Google Sheets CSV formula injection (=, +, -, @, tab, CR).
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmedStart = str.replace(/^\s+/, '');
  const safe = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Picks only allowed keys from an untrusted request body (prevents mass assignment).
 */
export function pickAllowed<T extends Record<string, unknown>>(
  source: Record<string, unknown> | undefined | null,
  keys: ReadonlyArray<keyof T>,
): Partial<T> {
  const out: Partial<T> = {};
  if (!source || typeof source !== 'object') return out;
  for (const k of keys) {
    if (source[k as string] !== undefined) {
      out[k] = source[k as string] as T[keyof T];
    }
  }
  return out;
}

/**
 * Lightweight in-memory sliding-window rate limiter (zero external deps).
 */
export function createRateLimiter(opts: {
  windowMs: number;
  max: number;
  message?: string;
  keyFn?: (req: Request) => string;
}) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  const gc = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of buckets.entries()) {
      if (v.resetAt <= now) buckets.delete(k);
    }
  }, Math.max(30000, opts.windowMs));
  if (typeof gc.unref === 'function') gc.unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = opts.keyFn ? opts.keyFn(req) : `${req.ip || 'unknown'}:${req.baseUrl}`;
    const now = Date.now();
    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + opts.windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;

    res.setHeader('X-RateLimit-Limit', String(opts.max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, opts.max - entry.count)));

    if (entry.count > opts.max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: opts.message || 'Too many requests. Please slow down and try again shortly.',
      });
      return;
    }
    next();
  };
}

/**
 * Checks whether an Origin header is a safe localhost or private RFC-1918 LAN origin (dev/LAN testing).
 */
export function isAllowedDevLanOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    const host = u.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    return false;
  } catch {
    return false;
  }
}

export function maskPhone(phone?: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function maskAddress(addr: {
  houseNumber?: string;
  street?: string;
  city?: string;
  pincode?: string;
} | null) {
  if (!addr) return null;
  return {
    city: addr.city || 'Mumbai',
    pincode: addr.pincode || '',
    street: addr.street ? `${addr.street.slice(0, 12)}…` : '',
  };
}
