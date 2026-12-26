import { Router } from 'express';
import { z } from 'zod';
import { db, genId } from '../db.js';
import { optionalAuth, requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();

const TIME_SLOTS = [
  '09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '21:00',
];

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const isOverlapping = (slotA: string, durA: number, slotB: string, durB: number) => {
  const aStart = toMinutes(slotA);
  const aEnd = aStart + durA;
  const bStart = toMinutes(slotB);
  const bEnd = bStart + durB;
  return aStart < bEnd && bStart < aEnd;
};

router.get('/slots', (_req, res) => {
  res.json({ slots: TIME_SLOTS });
});

router.get('/availability', (req, res) => {
  const date = String(req.query.date || '').trim();
  const timeSlot = String(req.query.time || '').trim();
  const guests = Math.max(1, Number(req.query.guests || 2));

  if (!date || !timeSlot) {
    res.status(400).json({ error: 'Date and time slot are required' });
    return;
  }

  const store = db.get();
  const activeReservations = store.reservations.filter(
    (r) => r.date === date && r.status !== 'CANCELLED' && r.status !== 'COMPLETED',
  );

  const tables = store.tables
    .filter((t) => t.isActive)
    .map((table) => {
      const fitsGuests = table.capacity >= guests;
      const isBooked = activeReservations.some(
        (r) => r.tableId === table.id && isOverlapping(timeSlot, 90, r.timeSlot, r.durationMins || 90),
      );
      return {
        ...table,
        available: fitsGuests && !isBooked,
        reason: !fitsGuests
          ? `Max ${table.capacity} guests`
          : isBooked
            ? 'Already reserved'
            : 'Available',
      };
    });

  res.json({ date, timeSlot, guests, tables, slots: TIME_SLOTS });
});

const createReservationSchema = z.object({
  tableId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().min(4),
  guests: z.number().int().min(1).max(12),
  customerName: z.string().min(2),
  customerPhone: z.string().min(8),
  customerEmail: z.string().email(),
  specialRequests: z.string().max(300).optional(),
  preOrderItems: z
    .array(
      z.object({
        productId: z.string(),
        name: z.string(),
        quantity: z.number().int().positive(),
        price: z.number().nonnegative(),
      }),
    )
    .optional(),
});

router.post('/', optionalAuth, (req: AuthRequest, res) => {
  const parsed = createReservationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking details' });
    return;
  }

  const input = parsed.data;
  const store = db.get();
  const table = store.tables.find((t) => t.id === input.tableId && t.isActive);
  if (!table) {
    res.status(404).json({ error: 'Selected table not found' });
    return;
  }
  if (input.guests > table.capacity) {
    res.status(400).json({
      error: `${table.name} seats up to ${table.capacity} guests.`,
    });
    return;
  }

  // Atomic double-booking protection
  const conflict = store.reservations.find(
    (r) =>
      r.tableId === table.id &&
      r.date === input.date &&
      r.status !== 'CANCELLED' &&
      r.status !== 'COMPLETED' &&
      isOverlapping(input.timeSlot, 90, r.timeSlot, r.durationMins || 90),
  );
  if (conflict) {
    res.status(409).json({
      error: `${table.name} was just booked for ${input.timeSlot}. Please pick another table or time.`,
    });
    return;
  }

  const now = new Date().toISOString();
  const bookingCode = `RES-${new Date().getFullYear()}-${1001 + store.reservations.length}`;
  const reservation = {
    id: genId('res'),
    bookingCode,
    tableId: table.id,
    tableNumber: table.tableNumber,
    tableName: table.name,
    userId: req.user?.userId || null,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    date: input.date,
    timeSlot: input.timeSlot,
    durationMins: 90,
    guests: input.guests,
    specialRequests: input.specialRequests?.trim() || '',
    preOrderItems: input.preOrderItems || [],
    status: 'CONFIRMED' as const,
    createdAt: now,
    updatedAt: now,
  };

  store.reservations.unshift(reservation);
  db.save();
  res.status(201).json({ reservation });
});

router.get('/my', requireAuth, (req: AuthRequest, res) => {
  const list = db
    .get()
    .reservations.filter((r) => r.userId === req.user?.userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ reservations: list });
});

router.patch('/:id/cancel', optionalAuth, (req: AuthRequest, res) => {
  const store = db.get();
  const reservation = store.reservations.find(
    (r) => r.id === req.params.id || r.bookingCode === req.params.id,
  );
  if (!reservation) {
    res.status(404).json({ error: 'Reservation not found' });
    return;
  }
  if (
    req.user &&
    req.user.role !== 'ADMIN' &&
    reservation.userId &&
    reservation.userId !== req.user.userId
  ) {
    res.status(403).json({ error: 'Not authorized to cancel this booking' });
    return;
  }
  reservation.status = 'CANCELLED';
  reservation.updatedAt = new Date().toISOString();
  db.save();
  res.json({ reservation });
});

export default router;
