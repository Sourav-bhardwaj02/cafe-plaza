import { Router } from 'express';
import { db, genId } from '../db.js';
import { optionalAuth, type AuthRequest } from '../middleware/auth.js';
import { resolveProductCustomizations } from '../utils/pricing.js';
import { emitEvent } from '../utils/events.js';

const router = Router();

const enrichProduct = (p: ReturnType<typeof db.get>['products'][number]) => ({
  ...p,
  customizationGroups: resolveProductCustomizations(p),
});

router.get('/settings', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.json({ settings: db.get().settings });
});

router.get('/site-content', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  const store = db.get();
  res.json({ content: store.siteContent, settings: store.settings });
});

router.get('/categories', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  const categories = [...db.get().categories]
    .filter((c) => c.isActive && !(c as { archivedAt?: string | null }).archivedAt)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  res.json({ categories });
});

router.get('/coupons', (_req, res) => {
  const now = Date.now();
  const coupons = db.get().coupons.filter(
    (c) => c.isActive && (!c.expiresAt || new Date(c.expiresAt).getTime() > now),
  );
  res.json({ coupons });
});

router.get('/reviews', (req, res) => {
  const featured = req.query.featured === 'true';
  let reviews = [...db.get().reviews];
  if (featured) reviews = reviews.filter((r) => r.isFeatured);
  reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ reviews });
});

router.post('/reviews', optionalAuth, (req: AuthRequest, res) => {
  const { productId, rating, comment, authorName } = req.body || {};
  const numRating = Number(rating);
  if (!comment || String(comment).trim().length < 5 || !(numRating >= 1 && numRating <= 5)) {
    res.status(400).json({ error: 'Please provide a rating (1–5) and a short review' });
    return;
  }
  const store = db.get();
  const user = req.user ? store.users.find((u) => u.id === req.user?.userId) : undefined;
  const review = {
    id: genId('rev'),
    productId: productId || null,
    userId: user?.id || null,
    authorName: (user?.fullName || authorName || 'Guest').slice(0, 60),
    rating: Math.round(numRating),
    comment: String(comment).trim().slice(0, 400),
    avatarUrl: user?.avatarUrl || null,
    isFeatured: false,
    createdAt: new Date().toISOString(),
  };
  store.reviews.unshift(review);

  if (productId) {
    const product = store.products.find((p) => p.id === productId);
    if (product) {
      const prodReviews = store.reviews.filter((r) => r.productId === productId);
      const avg = prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length;
      product.rating = Math.round(avg * 10) / 10;
      product.reviewCount += 1;
    }
  }
  db.save();
  emitEvent('public', 'catalog:updated', { resource: 'reviews', productId: productId || null });
  res.status(201).json({ review });
});

router.get('/products', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  const {
    search = '',
    category = '',
    diet = '',
    sort = 'popular',
    bestSeller,
    availableOnly,
    signature,
  } = req.query as Record<string, string | undefined>;

  let list = [...db.get().products].filter(
    (p) => !(p as { archivedAt?: string | null }).archivedAt,
  );

  if (category && category !== 'all') {
    list = list.filter((p) => p.categorySlug === category || p.categoryId === category);
  }
  if (diet === 'veg') {
    list = list.filter((p) => p.isVeg);
  } else if (diet === 'non-veg') {
    list = list.filter((p) => !p.isVeg);
  }
  if (bestSeller === 'true') {
    list = list.filter((p) => p.isBestSeller);
  }
  if (signature === 'true') {
    list = list.filter((p) => p.isSignature);
  }
  if (availableOnly === 'true') {
    list = list.filter((p) => p.isAvailable);
  }
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.ingredients.some((i) => i.toLowerCase().includes(q)) ||
        p.categorySlug.toLowerCase().includes(q),
    );
  }

  switch (sort) {
    case 'price_asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      list.sort((a, b) => b.rating - a.rating);
      break;
    case 'newest':
      list.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
      break;
    default:
      list.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.reviewCount - a.reviewCount);
  }

  res.json({ products: list.map(enrichProduct) });
});

router.get('/products/:slug', (req, res) => {
  const store = db.get();
  const product = store.products.find(
    (p) => p.slug === req.params.slug || p.id === req.params.slug,
  );
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const reviews = store.reviews.filter((r) => r.productId === product.id);
  res.json({ product: enrichProduct(product), reviews });
});

export default router;
