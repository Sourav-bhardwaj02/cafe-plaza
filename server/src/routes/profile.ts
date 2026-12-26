import { Router } from 'express';
import { db, genId } from '../db.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.put('/', (req: AuthRequest, res) => {
  const store = db.get();
  const user = store.users.find((u) => u.id === req.user?.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const { fullName, phone, avatarUrl } = req.body || {};
  if (fullName) user.fullName = String(fullName).trim().slice(0, 80);
  if (phone !== undefined) user.phone = String(phone).trim().slice(0, 20);
  if (avatarUrl !== undefined) user.avatarUrl = String(avatarUrl).trim();
  user.updatedAt = new Date().toISOString();
  db.save();
  const { passwordHash: _pw, ...safe } = user;
  res.json({ user: safe });
});

router.get('/addresses', (req: AuthRequest, res) => {
  const addresses = db.get().addresses.filter((a) => a.userId === req.user?.userId);
  res.json({ addresses });
});

router.post('/addresses', (req: AuthRequest, res) => {
  const store = db.get();
  const { label = 'Home', fullName, phone, houseNumber, street, landmark, city = 'Mumbai', pincode, isDefault } =
    req.body || {};
  if (!fullName || !phone || !houseNumber || !street || !pincode) {
    res.status(400).json({ error: 'Please complete all required address fields' });
    return;
  }
  if (isDefault) {
    store.addresses
      .filter((a) => a.userId === req.user?.userId)
      .forEach((a) => {
        a.isDefault = false;
      });
  }
  const address = {
    id: genId('addr'),
    userId: req.user!.userId,
    label,
    fullName,
    phone,
    houseNumber,
    street,
    landmark: landmark || '',
    city,
    pincode,
    isDefault: Boolean(isDefault),
  };
  store.addresses.push(address);
  db.save();
  res.status(201).json({ address });
});

router.patch('/addresses/:id', (req: AuthRequest, res) => {
  const store = db.get();
  const addr = store.addresses.find(
    (a) => a.id === req.params.id && a.userId === req.user?.userId,
  );
  if (!addr) {
    res.status(404).json({ error: 'Address not found' });
    return;
  }
  if (req.body?.isDefault) {
    store.addresses
      .filter((a) => a.userId === req.user?.userId)
      .forEach((a) => {
        a.isDefault = false;
      });
  }
  Object.assign(addr, {
    label: req.body?.label ?? addr.label,
    fullName: req.body?.fullName ?? addr.fullName,
    phone: req.body?.phone ?? addr.phone,
    houseNumber: req.body?.houseNumber ?? addr.houseNumber,
    street: req.body?.street ?? addr.street,
    landmark: req.body?.landmark ?? addr.landmark,
    city: req.body?.city ?? addr.city,
    pincode: req.body?.pincode ?? addr.pincode,
    isDefault: req.body?.isDefault ?? addr.isDefault,
  });
  db.save();
  res.json({ address: addr });
});

router.delete('/addresses/:id', (req: AuthRequest, res) => {
  const store = db.get();
  store.addresses = store.addresses.filter(
    (a) => !(a.id === req.params.id && a.userId === req.user?.userId),
  );
  db.save();
  res.json({ ok: true });
});

router.get('/favourites', (req: AuthRequest, res) => {
  const store = db.get();
  const user = store.users.find((u) => u.id === req.user?.userId);
  const products = store.products.filter((p) => user?.favouriteIds.includes(p.id));
  res.json({ favourites: products, favouriteIds: user?.favouriteIds || [] });
});

router.post('/favourites/:productId', (req: AuthRequest, res) => {
  const store = db.get();
  const user = store.users.find((u) => u.id === req.user?.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const pid = String(req.params.productId);
  if (user.favouriteIds.includes(pid)) {
    user.favouriteIds = user.favouriteIds.filter((id) => id !== pid);
  } else {
    user.favouriteIds.push(pid);
  }
  db.save();
  res.json({ favouriteIds: user.favouriteIds });
});

export default router;
