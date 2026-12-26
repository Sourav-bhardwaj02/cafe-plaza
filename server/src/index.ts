import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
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
const app = express();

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
    origin: [config.clientUrl, 'http://localhost:5173', 'http://localhost:4173'],
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'PLAZA CAFE API',
    database: config.databaseUrl ? 'PostgreSQL (Prisma schema ready) + local JSON store' : 'Persistent Local Store',
    razorpay: config.hasRazorpay ? 'LIVE' : 'DEMO_SANDBOX',
    googleMaps: config.hasGoogleMaps ? 'CONFIGURED' : 'STATUS_ONLY',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/reservations', reservationRoutes);

// Serve built client in production if present
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API Error]', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(config.port, '0.0.0.0', () => {
  console.log(`\n☕ PLAZA CAFE API running on http://localhost:${config.port} (LAN enabled)`);
  console.log(`   Payment mode : ${config.hasRazorpay ? 'Razorpay Live' : 'Sandbox Demo (set RAZORPAY_* for live)'}`);
  console.log(`   Google Maps  : ${config.hasGoogleMaps ? 'Configured' : 'Real-time order status tracking'}\n`);
});
