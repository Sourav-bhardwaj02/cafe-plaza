# PLAZA CAFE — Premium 3D Cafe Website & Online Ordering Platform

A full-stack cafe website and online ordering system featuring an interactive **Three.js / React Three Fiber** hero, bespoke editorial cafe photography, dynamic menu & product customisation, persistent cart, **Razorpay** server-side order creation & signature verification (with clearly marked Sandbox Demo Mode), **live order tracking**, protected **Admin Dashboard**, and **Delivery Personnel Dashboard**.

## Quick Start

### 1. Environment Variables
```bash
cp .env.example .env
```
Configure `DATABASE_URL`, `JWT_SECRET`, and (optionally) `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `GOOGLE_MAPS_API_KEY`.

> **Note:** When PostgreSQL is not configured/running locally, the Express API automatically persists all data to `server/data/plaza-store.json` so you can run and test the entire ordering journey out of the box. For production PostgreSQL, use the included Prisma schema (`prisma/schema.prisma`) and seed script (`prisma/seed.ts`).

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Run in Development
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — Frontend Vite App (http://localhost:5173)
npm --prefix client run dev
```

### 4. Production Build
```bash
npm run build
npm start
```

### 5. PostgreSQL Setup (Optional / Production)
```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

## Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `customer@plazacafe.in` | `Customer@Plaza2026` |
| Admin | `admin@plazacafe.in` | `Admin@Plaza2026` |
| Delivery | `delivery@plazacafe.in` | `Delivery@Plaza2026` |

## Coupon Codes
- `PLAZA20` — 20% off up to ₹200 (min ₹499)
- `BREWTIME` — 15% off up to ₹150 (min ₹349)
- `FEAST30` — 30% off up to ₹350 (min ₹999)

## Security & Payments
- Razorpay secret keys never leave the server.
- Order amounts, discounts, taxes, and delivery charges are always recomputed server-side.
- HMAC-SHA256 payment signature verification and webhook handling live in `server/src/routes/payments.ts`.
- Set `DEMO_PAYMENT_MODE="false"` in production.
