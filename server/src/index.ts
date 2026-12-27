import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { subscribeSse } from './utils/events.js';
import { createRateLimiter, isAllowedDevLanOrigin } from './utils/validation.js';
import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import profileRoutes from './routes/profile.js';
import adminRoutes from './routes/admin.js';
import deliveryRoutes from './routes/delivery.js';
import reservationRoutes from './routes/reservations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com', 'https://www.openstreetmap.org'],
      },
    },
  }),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const vercelOrigins = [
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
        process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : '',
      ].filter(Boolean);
      if (
        origin === config.clientUrl ||
        vercelOrigins.includes(origin) ||
        (!config.isProduction && isAllowedDevLanOrigin(origin))
      ) {
        return callback(null, true);
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  }),
);

// Real-time Server-Sent Events stream for public catalog / settings / offers sync
app.get('/api/events', (_req, res) => {
  subscribeSse(res, 'public');
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'FOOD PLAZA API',
    database: config.databaseUrl ? 'PostgreSQL (Prisma schema ready) + atomic local JSON store' : 'Atomic Persistent Local Store',
    razorpay: config.hasRazorpay ? 'LIVE' : 'DEMO_SANDBOX',
    googleMaps: config.hasGoogleMaps ? 'CONFIGURED' : 'STATUS_ONLY',
    realtime: 'SSE',
  });
});

// Rate limiting on sensitive mutation surfaces
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: config.isProduction ? 40 : 200,
  message: 'Too many authentication attempts. Please try again in a few minutes.',
});
const orderLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: config.isProduction ? 20 : 120,
  message: 'Too many order requests. Please wait a moment.',
});
const reservationLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: config.isProduction ? 20 : 120,
  message: 'Too many booking requests. Please wait a moment.',
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderLimiter, orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/reservations', reservationLimiter, reservationRoutes);

// JSON 404 for unknown API endpoints
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve built client on persistent Node hosts (Vercel CDN serves client/dist directly)
if (process.env.VERCEL !== '1') {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API Error]', err);
  if ((err as { type?: string })?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON request body' });
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
});

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`\n☕ FOOD PLAZA API running on http://localhost:${config.port} (LAN enabled)`);
    console.log(`   Payment mode : ${config.hasRazorpay ? 'Razorpay Live' : 'Sandbox Demo (set RAZORPAY_* for live)'}`);
    console.log(`   Google Maps  : ${config.hasGoogleMaps ? 'Configured' : 'Real-time order status tracking'}`);
    console.log(`   Realtime Sync: Server-Sent Events (/api/events)\n`);
  });
}
