# FOOD PLAZA — REST API Documentation

Base URL: `http://localhost:5000/api`

## Health
- `GET /health` — Service status, payment mode, Google Maps configuration.

## Authentication (`/api/auth`)
- `POST /register` — Create customer account.
- `POST /login` — Email & password login (`expectedRole` optional for Admin/Delivery portals).
- `POST /otp/send` — Request OTP (demo OTP `123456` when SMS provider is not configured).
- `POST /otp/verify` — Verify OTP and issue JWT.
- `POST /forgot-password` — Request password reset token.
- `POST /reset-password` — Reset password using token.
- `POST /logout` — Log out current session.
- `GET /me` — Current authenticated user profile.

## Menu & Public Catalog (`/api/menu`)
- `GET /settings` — Cafe public settings (delivery charge, tax %, COD availability).
- `GET /categories` — Active categories sorted by display order.
- `GET /products` — Query params: `search`, `category`, `diet` (`veg`|`non-veg`), `sort` (`popular`|`price_asc`|`price_desc`|`rating`|`newest`), `bestSeller`, `availableOnly`.
- `GET /products/:slug` — Product detail with reviews.
- `GET /coupons` — Active, non-expired coupons.
- `GET /reviews` — Customer reviews (`?featured=true`).
- `POST /reviews` — Submit a review.

## Shopping Cart (`/api/cart`)
- `GET /` — Current cart & server-calculated totals (`?orderType=DELIVERY|PICKUP`).
- `POST /items` — Add customized product.
- `PATCH /items/:itemId` — Update quantity.
- `DELETE /items/:itemId` — Remove item.
- `POST /coupon` — Apply coupon code.
- `DELETE /clear` — Clear cart.

## Orders (`/api/orders`)
- `POST /` — Create order (validates min order, stock, COD flag, recomputes totals server-side).
- `GET /my` — Authenticated customer order history.
- `GET /:idOrNumber/track` — Public/customer order tracking with delivery partner & latest GPS ping.
- `POST /:id/reorder` — Copy order items back into cart.

## Payments (`/api/payments`)
- `GET /config` — Public Razorpay mode flags (never exposes secret keys).
- `POST /razorpay/create` — Creates Razorpay Order via Orders API (or sandbox order in demo mode).
- `POST /razorpay/verify` — Verifies HMAC-SHA256 signature server-side.
- `POST /razorpay/webhook` — Handles `payment.captured` webhook events.
- `POST /demo-confirm` — Sandbox-only confirmation endpoint (disabled in production).

## Customer Profile (`/api/profile`, Auth required)
- `PUT /` — Update name/phone/avatar.
- `GET /addresses`, `POST /addresses`, `PATCH /addresses/:id`, `DELETE /addresses/:id`.
- `GET /favourites`, `POST /favourites/:productId`.

## Admin Dashboard (`/api/admin`, Role: `ADMIN`)
- `GET /overview` — KPI stats, revenue trend, popular products, payment split.
- `GET /orders`, `PATCH /orders/:id/status`.
- `GET /products`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id`.
- `GET /coupons`, `POST /coupons`, `PATCH /coupons/:id`, `DELETE /coupons/:id`.
- `GET /customers`, `GET /delivery-staff`.
- `GET /settings`, `PUT /settings`.

## Delivery Personnel (`/api/delivery`, Role: `DELIVERY` | `ADMIN`)
- `GET /orders` — Assigned orders.
- `PATCH /orders/:id/status` — Update status (`OUT_FOR_DELIVERY` | `DELIVERED`).
- `POST /location` — Store live GPS coordinate ping.
