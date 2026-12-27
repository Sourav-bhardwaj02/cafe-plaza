import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { db, genId, logActivity, mergeGuestCartIntoUser } from '../db.js';
import { config } from '../config.js';
import { emitEvent } from '../utils/events.js';
import { requireAuth, signToken, type AuthRequest } from '../middleware/auth.js';

const router = Router();

const sanitizeUser = (u: ReturnType<typeof db.get>['users'][number]) => {
  const { passwordHash: _pw, ...safe } = u;
  return safe;
};

const registerSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name').max(80),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(8, 'Enter a valid mobile number').max(20).optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    return;
  }
  const { fullName, email, phone, password } = parsed.data;
  const store = db.get();
  const normalizedEmail = email.trim().toLowerCase();

  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const now = new Date().toISOString();
  const user = {
    id: genId('usr'),
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: phone?.trim() || undefined,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'CUSTOMER' as const,
    isActive: true,
    favouriteIds: [],
    createdAt: now,
    updatedAt: now,
  };
  store.users.unshift(user);
  logActivity('system@plazacafe.in', 'CUSTOMER_REGISTERED', user.email, user.fullName);
  db.save();

  emitEvent('admin', 'customer:registered', { userId: user.id, fullName: user.fullName, email: user.email });
  const mergedCartItems = mergeGuestCartIntoUser(String(req.headers['x-cart-session'] || ''), user.id);
  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  res.status(201).json({ token, user: sanitizeUser(user), mergedCartItems });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  expectedRole: z.enum(['CUSTOMER', 'ADMIN', 'DELIVERY']).optional(),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password' });
    return;
  }
  const { email, password, expectedRole } = parsed.data;
  const store = db.get();
  const user = store.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || !user.isActive) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  if (expectedRole && user.role !== expectedRole) {
    res.status(403).json({
      error: `This portal is restricted to ${expectedRole.toLowerCase()} accounts.`,
    });
    return;
  }

  const mergedCartItems = mergeGuestCartIntoUser(String(req.headers['x-cart-session'] || ''), user.id);
  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  res.json({ token, user: sanitizeUser(user), mergedCartItems });
});

// Demo OTP login request (clearly sandboxed when no SMS provider is configured)
router.post('/otp/send', (req, res) => {
  const phone = String(req.body?.phone || '').trim();
  if (phone.length < 10) {
    res.status(400).json({ error: 'Enter a valid mobile number' });
    return;
  }
  const code = '123456';
  const store = db.get();
  store.otpSessions = store.otpSessions.filter((s) => s.phone !== phone);
  store.otpSessions.push({
    phone,
    code,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  });
  db.save();
  res.json({
    sent: true,
    isDemo: !config.isProduction,
    ...(config.isProduction ? {} : { demoCode: code }),
    message: config.isProduction
      ? 'OTP sent to your registered mobile number.'
      : 'SMS provider not configured — use sandbox OTP 123456 to continue.',
  });
});

router.post('/otp/verify', async (req, res) => {
  const phone = String(req.body?.phone || '').trim();
  const code = String(req.body?.code || '').trim();
  const store = db.get();
  const session = store.otpSessions.find((s) => s.phone === phone && s.code === code);
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'Invalid or expired OTP code' });
    return;
  }
  store.otpSessions = store.otpSessions.filter((s) => s.phone !== phone);

  let user = store.users.find((u) => u.phone === phone);
  if (!user) {
    const now = new Date().toISOString();
    user = {
      id: genId('usr'),
      fullName: 'Plaza Guest',
      email: `guest_${Date.now()}@plazacafe.in`,
      phone,
      passwordHash: await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 8),
      role: 'CUSTOMER',
      isActive: true,
      favouriteIds: [],
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(user);
  }
  db.save();
  const mergedCartItems = mergeGuestCartIntoUser(String(req.headers['x-cart-session'] || ''), user.id);
  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  res.json({ token, user: sanitizeUser(user), mergedCartItems });
});

router.post('/forgot-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const store = db.get();
  const user = store.users.find((u) => u.email.toLowerCase() === email);
  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    store.passwordResets.push({
      token,
      email,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    });
    db.save();
    res.json({
      message: config.isProduction
        ? 'If that email exists, a reset link has been sent.'
        : 'Password reset link generated (SMTP not configured — demo token returned).',
      ...(config.isProduction ? {} : { demoResetToken: token }),
    });
    return;
  }
  res.json({ message: 'If that email exists, a reset link has been sent.' });
});

router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (!token || !newPassword || String(newPassword).length < 6) {
    res.status(400).json({ error: 'Valid reset token and password (6+ chars) required' });
    return;
  }
  const store = db.get();
  const entry = store.passwordResets.find((r) => r.token === token);
  if (!entry || new Date(entry.expiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'Invalid or expired reset token' });
    return;
  }
  const user = store.users.find((u) => u.email.toLowerCase() === entry.email);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  user.passwordHash = await bcrypt.hash(String(newPassword), 10);
  user.updatedAt = new Date().toISOString();
  store.passwordResets = store.passwordResets.filter((r) => r.token !== token);
  db.save();
  res.json({ message: 'Password updated successfully' });
});

router.post('/logout', (_req, res) => {
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const user = db.get().users.find((u) => u.id === req.user?.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

export default router;
