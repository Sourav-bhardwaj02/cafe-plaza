import { PrismaClient } from '@prisma/client';
import { createSeedData } from '../server/src/data/seedData.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding PLAZA CAFE PostgreSQL database...');
  const seed = createSeedData();

  for (const roleName of ['CUSTOMER', 'ADMIN', 'DELIVERY'] as const) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: `${roleName} role` },
    });
  }

  for (const u of seed.users) {
    const role = await prisma.role.findUniqueOrThrow({ where: { name: u.role } });
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        passwordHash: u.passwordHash,
        roleId: role.id,
        favouriteIds: u.favouriteIds,
      },
    });
  }

  for (const c of seed.categories) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { imageUrl: c.imageUrl, displayOrder: c.displayOrder },
      create: {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl,
        displayOrder: c.displayOrder,
        isActive: c.isActive,
      },
    });
  }

  for (const p of seed.products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: { price: p.price, imageUrl: p.imageUrl, isAvailable: p.isAvailable },
      create: {
        id: p.id,
        categoryId: p.categoryId,
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        imageUrl: p.imageUrl,
        isVeg: p.isVeg,
        isAvailable: p.isAvailable,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        isSignature: p.isSignature,
        ingredients: p.ingredients,
        rating: p.rating,
        reviewCount: p.reviewCount,
        prepTimeMins: p.prepTimeMins,
        variants: {
          create: p.variants.map((v) => ({
            name: v.name,
            priceDelta: v.priceDelta,
            isDefault: v.isDefault,
          })),
        },
        addons: {
          create: p.addons.map((a) => ({
            name: a.name,
            price: a.price,
          })),
        },
      },
    });
  }

  for (const cp of seed.coupons) {
    await prisma.coupon.upsert({
      where: { code: cp.code },
      update: {},
      create: {
        code: cp.code,
        title: cp.title,
        description: cp.description,
        discountPercent: cp.discountPercent,
        maxDiscount: cp.maxDiscount,
        minOrderValue: cp.minOrderValue,
        expiresAt: cp.expiresAt ? new Date(cp.expiresAt) : null,
        isActive: cp.isActive,
      },
    });
  }

  await prisma.restaurantSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      cafeName: seed.settings.cafeName,
      tagline: seed.settings.tagline,
      contactNumber: seed.settings.contactNumber,
      email: seed.settings.email,
      address: seed.settings.address,
      openingHours: seed.settings.openingHours,
      deliveryCharge: seed.settings.deliveryCharge,
      freeDeliveryAbove: seed.settings.freeDeliveryAbove,
      minOrderAmount: seed.settings.minOrderAmount,
      taxPercent: seed.settings.taxPercent,
    },
  });

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
