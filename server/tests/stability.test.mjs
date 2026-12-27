import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Isolate test store in temp dir BEFORE importing app/db
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'food-plaza-test-'));
const tmpStore = path.join(tmpDir, 'test-store.json');
process.env.PLAZA_STORE_PATH = tmpStore;
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_xyz';
process.env.NODE_ENV = 'test';

const { app } = await import('../dist/index.js');
const { isValidOrderTransition, sanitizeCsvCell, pickAllowed, isAllowedDevLanOrigin } = await import(
  '../dist/utils/validation.js'
);
const { calculateOrderTotals } = await import('../dist/utils/pricing.js');
const { verifyWebhookSignature } = await import('../dist/utils/razorpay.js');
const { db } = await import('../dist/db.js');

let server;
let baseUrl;
let adminToken;
let customerToken;
let createdProductId;
let createdOrderId;
let createdOrderNumber;
let createdReservationId;

async function req(method, urlPath, { body, token, headers = {} } = {}) {
  const h = {
    'Content-Type': 'application/json',
    ...headers,
  };
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: h,
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  // Seed admin login & fresh customer registration
  const adminRes = await req('POST', '/api/auth/login', {
    body: { email: 'admin@plazacafe.in', password: 'Admin@Plaza2026', expectedRole: 'ADMIN' },
  });
  assert.equal(adminRes.status, 200, `Admin login failed: ${JSON.stringify(adminRes.data)}`);
  adminToken = adminRes.data.token;

  const custRes = await req('POST', '/api/auth/register', {
    body: {
      fullName: 'Test Customer',
      email: 'qa.customer@example.com',
      phone: '9876500111',
      password: 'Password@123',
    },
  });
  assert.equal(custRes.status, 201, `Customer register failed: ${JSON.stringify(custRes.data)}`);
  customerToken = custRes.data.token;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

/* ==================== UNIT TESTS ==================== */

test('Unit: order status transition guard blocks illegal jumps', () => {
  assert.equal(isValidOrderTransition('ORDER_PLACED', 'ORDER_ACCEPTED'), true);
  assert.equal(isValidOrderTransition('ORDER_PLACED', 'ORDER_PLACED'), true);
  assert.equal(isValidOrderTransition('ORDER_ACCEPTED', 'PREPARING'), true);
  assert.equal(isValidOrderTransition('DELIVERED', 'ORDER_PLACED'), false);
  assert.equal(isValidOrderTransition('CANCELLED', 'DELIVERED'), false);
  assert.equal(isValidOrderTransition('ORDER_PLACED', 'DELIVERED'), false);
});

test('Unit: CSV formula injection sanitizer neutralizes dangerous prefixes', () => {
  assert.equal(sanitizeCsvCell('=CMD|"/c calc"!A0'), `"'=CMD|""/c calc""!A0"`);
  assert.equal(sanitizeCsvCell('+SUM(A1:A2)'), `"'+SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell('-500'), `"'-500"`);
  assert.equal(sanitizeCsvCell('@IMPORT()'), `"'@IMPORT()"`);
  assert.equal(sanitizeCsvCell('Food Plaza'), `"Food Plaza"`);
});

test('Unit: pickAllowed strips disallowed mass-assignment keys', () => {
  const out = pickAllowed({ name: 'Coffee', price: 250, role: 'ADMIN', isAdmin: true }, ['name', 'price']);
  assert.deepEqual(out, { name: 'Coffee', price: 250 });
});

test('Unit: LAN origin validator allows RFC-1918 and blocks external origins', () => {
  assert.equal(isAllowedDevLanOrigin('http://localhost:5173'), true);
  assert.equal(isAllowedDevLanOrigin('http://192.168.1.42:5173'), true);
  assert.equal(isAllowedDevLanOrigin('http://10.0.0.5:5173'), true);
  assert.equal(isAllowedDevLanOrigin('https://evil.example.com'), false);
});

test('Unit: server-side pricing calculates discounts, tax, and delivery threshold', () => {
  const firstProd = db.get().products.find((p) => p.isAvailable);
  assert.ok(firstProd);
  const res = calculateOrderTotals(
    [{ productId: firstProd.id, quantity: 2 }],
    'DELIVERY',
    'PLAZA20',
  );
  assert.ok(res.subtotal > 0);
  assert.equal(res.totalAmount, Math.max(0, res.subtotal - res.discount + res.tax + res.deliveryCharge));
  const pickup = calculateOrderTotals([{ productId: firstProd.id, quantity: 1 }], 'PICKUP', null);
  assert.equal(pickup.deliveryCharge, 0);
});

test('Unit: webhook HMAC signature verifies exact raw body', () => {
  const raw = '{"event":"payment.captured","payload":{}}';
  const sig = crypto.createHmac('sha256', 'test_webhook_secret_xyz').update(raw).digest('hex');
  assert.equal(verifyWebhookSignature(raw, sig), true);
  assert.equal(verifyWebhookSignature(raw + ' ', sig), false);
});

/* ==================== INTEGRATION TESTS ==================== */

test('Integration: /api/health reports SSE & ok status', async () => {
  const res = await req('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.status, 'ok');
  assert.equal(res.data.realtime, 'SSE');
});

test('Integration: RBAC blocks unauthenticated (401) and customer (403) from admin routes', async () => {
  const unauth = await req('GET', '/api/admin/products');
  assert.equal(unauth.status, 401);

  const cust = await req('GET', '/api/admin/products', { token: customerToken });
  assert.equal(cust.status, 403);
});

test('Integration: Scenario 1 — Admin creates product -> SSE emits -> customer retrieves it', async () => {
  const ac = new AbortController();
  const ssePromise = fetch(`${baseUrl}/api/events`, { signal: ac.signal });
  const sseRes = await ssePromise;
  const reader = sseRes.body.getReader();
  const decoder = new TextDecoder();

  let buffer = '';
  const waitForCatalogEvent = (async () => {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      if (buffer.includes('event: catalog:updated')) {
        return true;
      }
    }
    return false;
  })();

  // Give SSE subscription a moment to register
  await new Promise((r) => setTimeout(r, 80));

  const createRes = await req('POST', '/api/admin/products', {
    token: adminToken,
    body: {
      name: 'QA Signature Matcha Latte',
      price: 300,
      categoryId: db.get().categories[0].id,
      description: 'Ceremonial grade matcha whisked fresh.',
      isVeg: true,
    },
  });
  assert.equal(createRes.status, 201);
  createdProductId = createRes.data.product.id;

  const gotEvent = await Promise.race([
    waitForCatalogEvent,
    new Promise((r) => setTimeout(() => r(false), 1500)),
  ]);
  ac.abort();
  assert.equal(gotEvent, true, 'Expected SSE catalog:updated event');

  const menuRes = await req('GET', '/api/menu/products?search=Matcha%20Latte');
  assert.equal(menuRes.status, 200);
  assert.ok(menuRes.data.products.some((p) => p.id === createdProductId));
});

test('Integration: Scenario 2 — Admin price edit updates cart & blocks stale checkout (409)', async () => {
  const sid = 'qa_session_price_test';
  const addRes = await req('POST', '/api/cart/items', {
    headers: { 'x-cart-session': sid },
    body: { productId: createdProductId, quantity: 1 },
  });
  assert.equal(addRes.status, 200);
  const oldTotal = addRes.data.totals.totalAmount;

  // Admin edits price from 300 -> 420
  const patchRes = await req('PATCH', `/api/admin/products/${createdProductId}`, {
    token: adminToken,
    body: { price: 420 },
  });
  assert.equal(patchRes.status, 200);

  // Cart immediately reflects LIVE price and flags priceChanged
  const cartRes = await req('GET', '/api/cart?orderType=PICKUP', {
    headers: { 'x-cart-session': sid },
  });
  assert.equal(cartRes.status, 200);
  assert.equal(cartRes.data.hasPriceChanges, true);
  assert.equal(cartRes.data.cart.items[0].unitPrice, 420);
  assert.equal(cartRes.data.cart.items[0].lineTotal, 420);

  // Checkout with stale expectedTotal MUST fail with 409 PRICE_CHANGED
  const staleOrder = await req('POST', '/api/orders', {
    headers: { 'x-cart-session': sid, 'Idempotency-Key': 'stale_price_check_key' },
    body: {
      orderType: 'PICKUP',
      paymentMethod: 'COD',
      customerName: 'Test Customer',
      customerPhone: '9876500111',
      customerEmail: 'qa.customer@example.com',
      expectedTotal: oldTotal,
      items: [{ productId: createdProductId, quantity: 1 }],
    },
  });
  assert.equal(staleOrder.status, 409);
  assert.equal(staleOrder.data.code, 'PRICE_CHANGED');
});

test('Integration: Scenario 3 — Guest cart merges into account cart on login without duplication', async () => {
  const sid = 'qa_guest_merge_session';
  await req('POST', '/api/cart/items', {
    headers: { 'x-cart-session': sid },
    body: { productId: createdProductId, quantity: 2, specialInstructions: 'Extra hot' },
  });

  // Login from that device merges guest cart
  const loginRes = await req('POST', '/api/auth/login', {
    headers: { 'x-cart-session': sid },
    body: { email: 'qa.customer@example.com', password: 'Password@123' },
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.data.mergedCartItems, 1);

  // Re-login with same session ID MUST NOT double-merge
  const loginAgain = await req('POST', '/api/auth/login', {
    headers: { 'x-cart-session': sid },
    body: { email: 'qa.customer@example.com', password: 'Password@123' },
  });
  assert.equal(loginAgain.data.mergedCartItems, 0);

  // Verify account cart available from a totally different device (no x-cart-session)
  const remoteCart = await req('GET', '/api/cart?orderType=PICKUP', {
    token: customerToken,
    headers: { 'x-cart-session': 'laptop_new_device_session' },
  });
  assert.equal(remoteCart.status, 200);
  const found = remoteCart.data.cart.items.find((i) => i.productId === createdProductId);
  assert.ok(found);
  assert.equal(found.quantity, 2);
});

test('Integration: Scenario 4 — Idempotent order creation, status guard, PII masking & reorder', async () => {
  const payload = {
    orderType: 'PICKUP',
    paymentMethod: 'RAZORPAY',
    customerName: 'Test Customer',
    customerPhone: '9876500111',
    customerEmail: 'qa.customer@example.com',
    items: [{ productId: createdProductId, quantity: 1 }],
  };

  const first = await req('POST', '/api/orders', {
    token: customerToken,
    headers: { 'Idempotency-Key': 'idem_order_test_12345' },
    body: payload,
  });
  const duplicate = await req('POST', '/api/orders', {
    token: customerToken,
    headers: { 'Idempotency-Key': 'idem_order_test_12345' },
    body: payload,
  });
  assert.equal(first.status, 201);
  assert.equal(duplicate.status, 200);
  assert.equal(duplicate.data.idempotent, true);
  assert.equal(first.data.order.id, duplicate.data.order.id);
  createdOrderId = first.data.order.id;
  createdOrderNumber = first.data.order.orderNumber;

  // Illegal status jump rejected
  const badStatus = await req('PATCH', `/api/admin/orders/${createdOrderId}/status`, {
    token: adminToken,
    body: { status: 'DELIVERED' },
  });
  assert.equal(badStatus.status, 409);

  // Valid status transition succeeds
  const goodStatus = await req('PATCH', `/api/admin/orders/${createdOrderId}/status`, {
    token: adminToken,
    body: { status: 'ORDER_ACCEPTED' },
  });
  assert.equal(goodStatus.status, 200);
  assert.equal(goodStatus.data.order.status, 'ORDER_ACCEPTED');

  // Unauthenticated tracking masks PII; owner sees full details
  const guestTrack = await req('GET', `/api/orders/${createdOrderNumber}/track`);
  assert.equal(guestTrack.status, 200);
  assert.ok(guestTrack.data.order.customerPhone.includes('•'));
  assert.ok(guestTrack.data.order.customerEmail.includes('•'));

  const ownerTrack = await req('GET', `/api/orders/${createdOrderNumber}/track`, {
    token: customerToken,
  });
  assert.equal(ownerTrack.data.order.customerPhone, '9876500111');

  // Reorder preserves live price & works cleanly
  const reorderRes = await req('POST', `/api/orders/${createdOrderId}/reorder`, {
    token: customerToken,
  });
  assert.equal(reorderRes.status, 200);
  assert.equal(reorderRes.data.addedCount, 1);
});

test('Integration: Scenario 5 & 6 — Concurrent table booking allows exactly 1 & reprices pre-orders', async () => {
  const tableId = db.get().tables[0].id;
  const bookingPayload = {
    tableId,
    date: '2026-12-31',
    timeSlot: '19:30',
    guests: 2,
    customerName: 'Guest A',
    customerPhone: '9999900001',
    customerEmail: 'guesta@example.com',
    // Attempt to tamper pre-order price to ₹1
    preOrderItems: [{ productId: createdProductId, name: 'Fake', quantity: 1, price: 1 }],
  };

  const [r1, r2] = await Promise.all([
    req('POST', '/api/reservations', { body: bookingPayload }),
    req('POST', '/api/reservations', { body: { ...bookingPayload, customerName: 'Guest B' } }),
  ]);

  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [201, 409], `Expected [201, 409], got ${JSON.stringify(statuses)}`);

  const winner = r1.status === 201 ? r1.data.reservation : r2.data.reservation;
  createdReservationId = winner.id;
  // Verify pre-order price was re-priced from live catalog (420), NOT ₹1
  assert.equal(winner.preOrderItems[0].price, 420);
});

test('Integration: Scenario 7 — Unauthorized reservation cancellation returns 403', async () => {
  const badCancel = await req('PATCH', `/api/reservations/${createdReservationId}/cancel`, {
    body: {},
  });
  assert.equal(badCancel.status, 403);

  const okCancel = await req('PATCH', `/api/reservations/${createdReservationId}/cancel`, {
    body: { customerPhone: '9999900001' },
  });
  assert.equal(okCancel.status, 200);
  assert.equal(okCancel.data.reservation.status, 'CANCELLED');
});

test('Integration: Webhook rejects invalid signature & confirms order on exact raw body HMAC', async () => {
  const rzpInit = await req('POST', '/api/payments/razorpay/create', {
    body: { orderId: createdOrderId },
  });
  assert.equal(rzpInit.status, 200);
  const rzpOrderId = rzpInit.data.razorpayOrderId;

  const statusBefore = await req('GET', `/api/payments/order/${createdOrderId}/status`);
  assert.equal(statusBefore.data.paid, false);

  const rawBody = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_wh_test_1', order_id: rzpOrderId } } },
  });
  const badSig = await req('POST', '/api/payments/razorpay/webhook', {
    headers: { 'x-razorpay-signature': 'invalid_sig' },
    body: rawBody,
  });
  assert.equal(badSig.status, 400);

  const validSig = crypto
    .createHmac('sha256', 'test_webhook_secret_xyz')
    .update(rawBody)
    .digest('hex');
  const okHook = await req('POST', '/api/payments/razorpay/webhook', {
    headers: { 'x-razorpay-signature': validSig },
    body: rawBody,
  });
  assert.equal(okHook.status, 200);

  const statusAfter = await req('GET', `/api/payments/order/${createdOrderId}/status`);
  assert.equal(statusAfter.data.paid, true);
});

test('Integration: Deleting ordered product archives it safely instead of hard-deleting', async () => {
  const delRes = await req('DELETE', `/api/admin/products/${createdProductId}`, {
    token: adminToken,
  });
  assert.equal(delRes.status, 200);
  assert.equal(delRes.data.archived, true);

  const menuAfter = await req('GET', '/api/menu/products?search=Matcha%20Latte');
  assert.equal(menuAfter.data.products.some((p) => p.id === createdProductId), false);
});

test('Integration: Inventory rejects negative stock delta', async () => {
  const invId = db.get().inventory[0].id;
  const badInv = await req('PATCH', `/api/admin/inventory/${invId}`, {
    token: adminToken,
    body: { delta: -99999 },
  });
  assert.equal(badInv.status, 409);
});
