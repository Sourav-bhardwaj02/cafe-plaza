import bcrypt from 'bcryptjs';

export type RoleName = 'CUSTOMER' | 'ADMIN' | 'DELIVERY';

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductVariantRecord {
  id: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
}

export interface ProductAddonRecord {
  id: string;
  name: string;
  price: number;
}

export interface ProductRecord {
  id: string;
  categoryId: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string;
  isVeg: boolean;
  isAvailable: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isSignature: boolean;
  ingredients: string[];
  rating: number;
  reviewCount: number;
  prepTimeMins: number;
  variants: ProductVariantRecord[];
  addons: ProductAddonRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  discountPercent: number;
  maxDiscount: number;
  minOrderValue: number;
  expiresAt: string | null;
  isActive: boolean;
  usageCount: number;
}

export interface ReviewRecord {
  id: string;
  productId: string | null;
  userId: string | null;
  authorName: string;
  rating: number;
  comment: string;
  avatarUrl: string | null;
  isFeatured: boolean;
  createdAt: string;
}

export interface AddressRecord {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  houseNumber: string;
  street: string;
  landmark?: string;
  city: string;
  pincode: string;
  isDefault: boolean;
}

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  passwordHash: string;
  avatarUrl?: string;
  role: RoleName;
  isActive: boolean;
  favouriteIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryPersonnelRecord {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  vehicleType: string;
  vehicleNo: string;
  isAvailable: boolean;
}

export interface DeliveryLocationRecord {
  id: string;
  personnelId: string;
  orderId: string | null;
  lat: number;
  lng: number;
  heading?: number;
  recordedAt: string;
}

export interface SettingsRecord {
  id: string;
  cafeName: string;
  tagline: string;
  logoUrl: string | null;
  contactNumber: string;
  email: string;
  address: string;
  openingHours: string;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  minOrderAmount: number;
  taxPercent: number;
  codEnabled: boolean;
  razorpayEnabled: boolean;
  deliveryAvailable: boolean;
  pickupAvailable: boolean;
}

const now = new Date().toISOString();

export const createSeedData = () => {
  const adminPasswordHash = bcrypt.hashSync('Admin@Plaza2026', 10);
  const deliveryPasswordHash = bcrypt.hashSync('Delivery@Plaza2026', 10);
  const customerPasswordHash = bcrypt.hashSync('Customer@Plaza2026', 10);

  const users: UserRecord[] = [
    {
      id: 'usr_admin_1',
      fullName: 'Aarav Mehta',
      email: 'admin@plazacafe.in',
      phone: '+91 98200 11111',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      isActive: true,
      favouriteIds: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr_del_1',
      fullName: 'Rohan Kulkarni',
      email: 'delivery@plazacafe.in',
      phone: '+91 98200 22222',
      passwordHash: deliveryPasswordHash,
      role: 'DELIVERY',
      isActive: true,
      favouriteIds: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr_cust_1',
      fullName: 'Ananya Sharma',
      email: 'customer@plazacafe.in',
      phone: '+91 98200 33333',
      passwordHash: customerPasswordHash,
      role: 'CUSTOMER',
      isActive: true,
      favouriteIds: ['prod_1', 'prod_5', 'prod_11'],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const deliveryPersonnel: DeliveryPersonnelRecord[] = [
    {
      id: 'dp_1',
      userId: 'usr_del_1',
      fullName: 'Rohan Kulkarni',
      phone: '+91 98200 22222',
      vehicleType: 'Electric Scooter',
      vehicleNo: 'MH-02-PZ-4041',
      isAvailable: true,
    },
  ];

  const addresses: AddressRecord[] = [
    {
      id: 'addr_1',
      userId: 'usr_cust_1',
      label: 'Home',
      fullName: 'Ananya Sharma',
      phone: '+91 98200 33333',
      houseNumber: '402, Sea Breeze Heights',
      street: 'Pali Hill, Bandra West',
      landmark: 'Near Pali Naka',
      city: 'Mumbai',
      pincode: '400050',
      isDefault: true,
    },
  ];

  const categories: CategoryRecord[] = [
    {
      id: 'cat_coffee',
      name: 'Coffee & Beverages',
      slug: 'coffee-beverages',
      description: 'Single-origin espresso pours, velvet lattes, and slow-steeped cold brews.',
      imageUrl: '/images/cat-coffee.jpg',
      displayOrder: 1,
      isActive: true,
    },
    {
      id: 'cat_burgers',
      name: 'Burgers',
      slug: 'burgers',
      description: 'Toasted brioche stacks crafted with house sauces and crisp toppings.',
      imageUrl: '/images/cat-burger.jpg',
      displayOrder: 2,
      isActive: true,
    },
    {
      id: 'cat_pizza',
      name: 'Pizza',
      slug: 'pizza',
      description: '48-hour fermented sourdough crusts blistered in our stone oven.',
      imageUrl: '/images/cat-pizza.jpg',
      displayOrder: 3,
      isActive: true,
    },
    {
      id: 'cat_sandwiches',
      name: 'Sandwiches',
      slug: 'sandwiches',
      description: 'Artisan sourdough melts and toasted herb club stacks.',
      imageUrl: '/images/cat-sandwich.jpg',
      displayOrder: 4,
      isActive: true,
    },
    {
      id: 'cat_pasta',
      name: 'Pasta',
      slug: 'pasta',
      description: 'Hand-rolled sauces, aged parmesan, and wild-foraged aromatics.',
      imageUrl: '/images/cat-pasta.jpg',
      displayOrder: 5,
      isActive: true,
    },
    {
      id: 'cat_desserts',
      name: 'Desserts',
      slug: 'desserts',
      description: 'Burnt Basque cheesecake, espresso tiramisu, and warm patisserie.',
      imageUrl: '/images/cat-dessert.jpg',
      displayOrder: 6,
      isActive: true,
    },
    {
      id: 'cat_shakes',
      name: 'Shakes',
      slug: 'shakes',
      description: 'Velvety thick shakes spun with house gelato and Belgian cocoa.',
      imageUrl: '/images/cat-shakes.jpg',
      displayOrder: 7,
      isActive: true,
    },
    {
      id: 'cat_snacks',
      name: 'Snacks',
      slug: 'snacks',
      description: 'Truffle fries, sourdough garlic bites, and crisp sharing plates.',
      imageUrl: '/images/cat-snacks.jpg',
      displayOrder: 8,
      isActive: true,
    },
  ];

  const coffeeVariants = [
    { id: 'v_reg', name: 'Regular (240ml)', priceDelta: 0, isDefault: true },
    { id: 'v_lg', name: 'Large (350ml)', priceDelta: 60, isDefault: false },
    { id: 'v_xl', name: 'Carafe Iced (450ml)', priceDelta: 110, isDefault: false },
  ];
  const coffeeAddons = [
    { id: 'a_oat', name: 'Oat Milk', price: 55 },
    { id: 'a_shot', name: 'Extra Espresso Shot', price: 70 },
    { id: 'a_caramel', name: 'Salted Caramel Drizzle', price: 45 },
    { id: 'a_vanilla', name: 'Madagascar Vanilla Syrup', price: 40 },
  ];
  const foodVariants = [
    { id: 'v_std', name: 'Classic', priceDelta: 0, isDefault: true },
    { id: 'v_combo', name: 'With Truffle Fries', priceDelta: 140, isDefault: false },
  ];
  const foodAddons = [
    { id: 'a_jalapeno', name: 'Charred Jalapeños', price: 35 },
    { id: 'a_avocado', name: 'Smashed Avocado', price: 90 },
    { id: 'a_dip', name: 'Truffle Aioli Dip', price: 50 },
  ];

  const products: ProductRecord[] = [
    {
      id: 'prod_1',
      categoryId: 'cat_coffee',
      categorySlug: 'coffee-beverages',
      name: 'Signature Caramel Espresso',
      slug: 'signature-caramel-espresso',
      description: 'Double-origin Chikmagalur espresso layered with house-burnt caramel and silky microfoam.',
      price: 295,
      imageUrl: '/images/cat-coffee.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: true,
      isNewArrival: false,
      isSignature: true,
      ingredients: ['Single-Origin Arabica', 'House Burnt Caramel', 'Velvet Milk', 'Demerara Dust'],
      rating: 4.9,
      reviewCount: 284,
      prepTimeMins: 8,
      variants: coffeeVariants,
      addons: coffeeAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_2',
      categoryId: 'cat_coffee',
      categorySlug: 'coffee-beverages',
      name: 'Kyoto Cold Brew Tonic',
      slug: 'kyoto-cold-brew-tonic',
      description: '18-hour slow-dripped single-origin cold brew poured over botanical tonic and orange peel.',
      price: 310,
      imageUrl: '/images/cat-coffee.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: true,
      isSignature: true,
      ingredients: ['18hr Cold Brew', 'Botanical Tonic Water', 'Charred Orange Zest', 'Crystal Ice'],
      rating: 4.8,
      reviewCount: 112,
      prepTimeMins: 6,
      variants: coffeeVariants,
      addons: coffeeAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_3',
      categoryId: 'cat_coffee',
      categorySlug: 'coffee-beverages',
      name: 'Hazelnut Velvet Cortado',
      slug: 'hazelnut-velvet-cortado',
      description: 'Equal parts bold ristretto and roasted Piedmont hazelnut milk, served warm.',
      price: 275,
      imageUrl: '/images/cat-coffee.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: false,
      isSignature: false,
      ingredients: ['Double Ristretto', 'Roasted Hazelnut', 'Steamed Milk'],
      rating: 4.7,
      reviewCount: 95,
      prepTimeMins: 7,
      variants: coffeeVariants,
      addons: coffeeAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_4',
      categoryId: 'cat_coffee',
      categorySlug: 'coffee-beverages',
      name: 'Iced Matcha Cloud',
      slug: 'iced-matcha-cloud',
      description: 'Ceremonial Uji matcha whisked to order, crowned with salted vanilla cold foam.',
      price: 340,
      imageUrl: '/images/cat-shakes.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: true,
      isSignature: false,
      ingredients: ['Ceremonial Uji Matcha', 'Oat Milk', 'Salted Vanilla Foam'],
      rating: 4.8,
      reviewCount: 141,
      prepTimeMins: 8,
      variants: coffeeVariants,
      addons: coffeeAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_5',
      categoryId: 'cat_burgers',
      categorySlug: 'burgers',
      name: 'Truffle Brioche Smash Burger',
      slug: 'truffle-brioche-smash-burger',
      description: 'Double seared herb patty, aged cheddar, caramelized shallots, and black truffle aioli on toasted brioche.',
      price: 425,
      imageUrl: '/images/cat-burger.jpg',
      isVeg: false,
      isAvailable: true,
      isBestSeller: true,
      isNewArrival: false,
      isSignature: true,
      ingredients: ['Toasted Brioche', 'Seared Patty', 'Aged Cheddar', 'Caramelized Onion', 'Truffle Aioli'],
      rating: 4.9,
      reviewCount: 219,
      prepTimeMins: 16,
      variants: foodVariants,
      addons: foodAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_6',
      categoryId: 'cat_burgers',
      categorySlug: 'burgers',
      name: 'Smoked Paneer Crispy Burger',
      slug: 'smoked-paneer-crispy-burger',
      description: 'Crisp spiced cottage cheese slab, pickled slaw, melted Monterey Jack, and roasted garlic mayo.',
      price: 365,
      imageUrl: '/images/cat-burger.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: true,
      isSignature: false,
      ingredients: ['Brioche Bun', 'Smoked Paneer', 'Pickled Slaw', 'Garlic Aioli'],
      rating: 4.7,
      reviewCount: 128,
      prepTimeMins: 15,
      variants: foodVariants,
      addons: foodAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_7',
      categoryId: 'cat_pizza',
      categorySlug: 'pizza',
      name: 'Burrata Sourdough Margherita',
      slug: 'burrata-sourdough-margherita',
      description: '48-hour fermented blistered sourdough crust, San Marzano tomatoes, creamy burrata, and sweet basil.',
      price: 545,
      imageUrl: '/images/cat-pizza.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: true,
      isNewArrival: false,
      isSignature: true,
      ingredients: ['Sourdough Crust', 'San Marzano Tomato', 'Fresh Burrata', 'Basil Oil', 'Sea Salt'],
      rating: 4.9,
      reviewCount: 306,
      prepTimeMins: 18,
      variants: [
        { id: 'v_10', name: '10" Artisan', priceDelta: 0, isDefault: true },
        { id: 'v_12', name: '12" Sharing', priceDelta: 160, isDefault: false },
      ],
      addons: foodAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_8',
      categoryId: 'cat_pizza',
      categorySlug: 'pizza',
      name: 'Charred Chicken Pesto Pizza',
      slug: 'charred-chicken-pesto-pizza',
      description: 'Wood-fired sourdough topped with basil pesto, flame-grilled chicken, confit garlic, and mozzarella.',
      price: 595,
      imageUrl: '/images/cat-pizza.jpg',
      isVeg: false,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: false,
      isSignature: false,
      ingredients: ['Sourdough Crust', 'Basil Pesto', 'Grilled Chicken', 'Confit Garlic', 'Mozzarella'],
      rating: 4.8,
      reviewCount: 154,
      prepTimeMins: 18,
      variants: [
        { id: 'v_10', name: '10" Artisan', priceDelta: 0, isDefault: true },
        { id: 'v_12', name: '12" Sharing', priceDelta: 180, isDefault: false },
      ],
      addons: foodAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_9',
      categoryId: 'cat_sandwiches',
      categorySlug: 'sandwiches',
      name: 'Avocado Pesto Sourdough Club',
      slug: 'avocado-pesto-sourdough-club',
      description: 'Thick-cut toasted sourdough stacked with smashed avocado, roasted peppers, pesto, and aged gruyère.',
      price: 385,
      imageUrl: '/images/cat-sandwich.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: true,
      isNewArrival: false,
      isSignature: false,
      ingredients: ['Toasted Sourdough', 'Smashed Avocado', 'House Pesto', 'Gruyère', 'Microgreens'],
      rating: 4.8,
      reviewCount: 173,
      prepTimeMins: 12,
      variants: foodVariants,
      addons: foodAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_10',
      categoryId: 'cat_sandwiches',
      categorySlug: 'sandwiches',
      name: 'Smoked Chicken Melt',
      slug: 'smoked-chicken-melt',
      description: 'Slow-smoked pulled chicken, caramelized onion jam, and melted provolone pressed golden.',
      price: 410,
      imageUrl: '/images/cat-sandwich.jpg',
      isVeg: false,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: true,
      isSignature: false,
      ingredients: ['Ciabatta', 'Smoked Chicken', 'Provolone', 'Onion Jam'],
      rating: 4.7,
      reviewCount: 89,
      prepTimeMins: 12,
      variants: foodVariants,
      addons: foodAddons,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_11',
      categoryId: 'cat_pasta',
      categorySlug: 'pasta',
      name: 'Truffle Wild Mushroom Tagliatelle',
      slug: 'truffle-wild-mushroom-tagliatelle',
      description: 'Silky ribbon pasta tossed in roasted porcini cream, black truffle oil, fresh thyme, and aged parmesan.',
      price: 495,
      imageUrl: '/images/cat-pasta.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: true,
      isNewArrival: false,
      isSignature: true,
      ingredients: ['Tagliatelle', 'Wild Mushrooms', 'Black Truffle Oil', 'Parmigiano', 'Thyme'],
      rating: 4.9,
      reviewCount: 247,
      prepTimeMins: 16,
      variants: [
        { id: 'v_reg', name: 'Regular Bowl', priceDelta: 0, isDefault: true },
        { id: 'v_grp', name: 'Chef Sharing Bowl', priceDelta: 220, isDefault: false },
      ],
      addons: [
        { id: 'a_chk', name: 'Add Herb Grilled Chicken', price: 110 },
        { id: 'a_bread', name: 'Sourdough Garlic Toast', price: 75 },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_12',
      categoryId: 'cat_desserts',
      categorySlug: 'desserts',
      name: 'Burnt Basque Espresso Cheesecake',
      slug: 'burnt-basque-espresso-cheesecake',
      description: 'Caramelized San Sebastián cheesecake with a custard center and warm espresso caramel glaze.',
      price: 395,
      imageUrl: '/images/cat-dessert.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: true,
      isNewArrival: false,
      isSignature: true,
      ingredients: ['Cream Cheese', 'Single-Origin Espresso', 'Burnt Caramel', 'Vanilla Bean'],
      rating: 5.0,
      reviewCount: 342,
      prepTimeMins: 5,
      variants: [
        { id: 'v_slice', name: 'Single Slice', priceDelta: 0, isDefault: true },
        { id: 'v_pair', name: 'Duo Box (2 Slices)', priceDelta: 340, isDefault: false },
      ],
      addons: [
        { id: 'a_gelato', name: 'Vanilla Bean Gelato Scoop', price: 95 },
        { id: 'a_shot2', name: 'Pour-Over Espresso Shot', price: 65 },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_13',
      categoryId: 'cat_shakes',
      categorySlug: 'shakes',
      name: 'Belgian Dark Chocolate Shake',
      slug: 'belgian-dark-chocolate-shake',
      description: '70% single-origin dark chocolate spun with house milk gelato and cacao nib crumble.',
      price: 325,
      imageUrl: '/images/cat-shakes.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: false,
      isSignature: false,
      ingredients: ['70% Belgian Chocolate', 'House Gelato', 'Espresso Pinch', 'Cacao Nibs'],
      rating: 4.8,
      reviewCount: 164,
      prepTimeMins: 7,
      variants: coffeeVariants.slice(0, 2),
      addons: [
        { id: 'a_whip', name: 'Vanilla Chantilly', price: 45 },
        { id: 'a_shot3', name: 'Espresso Spike', price: 65 },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_14',
      categoryId: 'cat_shakes',
      categorySlug: 'shakes',
      name: 'Biscoff Salted Caramel Shake',
      slug: 'biscoff-salted-caramel-shake',
      description: 'Caramelized speculoos cookie butter blended thick with sea-salt caramel and crisp crumbs.',
      price: 345,
      imageUrl: '/images/cat-shakes.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: true,
      isSignature: false,
      ingredients: ['Biscoff Butter', 'Salted Caramel', 'Vanilla Gelato', 'Cookie Crumble'],
      rating: 4.9,
      reviewCount: 198,
      prepTimeMins: 7,
      variants: coffeeVariants.slice(0, 2),
      addons: [{ id: 'a_whip', name: 'Vanilla Chantilly', price: 45 }],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_15',
      categoryId: 'cat_snacks',
      categorySlug: 'snacks',
      name: 'Truffle Parmesan Hand-Cut Fries',
      slug: 'truffle-parmesan-fries',
      description: 'Twice-cooked skin-on potato fries tossed in white truffle oil, aged parmesan, and rosemary sea salt.',
      price: 265,
      imageUrl: '/images/cat-snacks.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: false,
      isSignature: false,
      ingredients: ['Skin-On Potatoes', 'White Truffle Oil', 'Aged Parmesan', 'Rosemary Salt'],
      rating: 4.8,
      reviewCount: 210,
      prepTimeMins: 10,
      variants: [
        { id: 'v_reg', name: 'Regular', priceDelta: 0, isDefault: true },
        { id: 'v_lg', name: 'Sharing Basket', priceDelta: 110, isDefault: false },
      ],
      addons: [{ id: 'a_dip', name: 'Truffle Aioli Dip', price: 50 }],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_16',
      categoryId: 'cat_snacks',
      categorySlug: 'snacks',
      name: 'Garlic Herb Sourdough Bites',
      slug: 'garlic-herb-sourdough-bites',
      description: 'Warm oven-baked sourdough knots brushed with roasted garlic butter, parsley, and flaky salt.',
      price: 245,
      imageUrl: '/images/cat-snacks.jpg',
      isVeg: true,
      isAvailable: true,
      isBestSeller: false,
      isNewArrival: true,
      isSignature: false,
      ingredients: ['Sourdough Dough', 'Roasted Garlic Butter', 'Parsley', 'Sea Salt'],
      rating: 4.7,
      reviewCount: 102,
      prepTimeMins: 10,
      variants: [{ id: 'v_reg', name: 'Plate of 6', priceDelta: 0, isDefault: true }],
      addons: [{ id: 'a_dip', name: 'Marinara Dip', price: 45 }],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const coupons: CouponRecord[] = [
    {
      id: 'cpn_1',
      code: 'PLAZA20',
      title: '20% Off First Order',
      description: 'Enjoy 20% off up to ₹200 on orders above ₹499.',
      discountPercent: 20,
      maxDiscount: 200,
      minOrderValue: 499,
      expiresAt: '2027-12-31T23:59:59.000Z',
      isActive: true,
      usageCount: 412,
    },
    {
      id: 'cpn_2',
      code: 'BREWTIME',
      title: 'Morning Coffee Ritual',
      description: 'Flat 15% off up to ₹150 on orders above ₹349.',
      discountPercent: 15,
      maxDiscount: 150,
      minOrderValue: 349,
      expiresAt: '2027-12-31T23:59:59.000Z',
      isActive: true,
      usageCount: 187,
    },
    {
      id: 'cpn_3',
      code: 'FEAST30',
      title: 'Weekend Combo Treat',
      description: '30% off up to ₹350 on family orders above ₹999.',
      discountPercent: 30,
      maxDiscount: 350,
      minOrderValue: 999,
      expiresAt: '2027-12-31T23:59:59.000Z',
      isActive: true,
      usageCount: 94,
    },
  ];

  const reviews: ReviewRecord[] = [
    {
      id: 'rev_1',
      productId: 'prod_1',
      userId: 'usr_cust_1',
      authorName: 'Meera Nair',
      rating: 5,
      comment: 'The caramel espresso feels straight out of Kyoto. Packaging is spotless and it arrived steaming hot.',
      avatarUrl: null,
      isFeatured: true,
      createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    },
    {
      id: 'rev_2',
      productId: 'prod_7',
      userId: null,
      authorName: 'Kabir Verma',
      rating: 5,
      comment: 'Best sourdough burrata pizza in the neighbourhood. Blistered crust with fresh basil oil — unforgettable.',
      avatarUrl: null,
      isFeatured: true,
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
    {
      id: 'rev_3',
      productId: 'prod_12',
      userId: null,
      authorName: 'Ritika Desai',
      rating: 5,
      comment: 'That burnt Basque cheesecake with the espresso glaze is a religious experience. Ordered twice this week.',
      avatarUrl: null,
      isFeatured: true,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'rev_4',
      productId: 'prod_5',
      userId: null,
      authorName: 'Siddharth Rao',
      rating: 5,
      comment: 'Truffle smash burger + cold brew tonic is my unbeatable weekend ritual. Effortless ordering too.',
      avatarUrl: null,
      isFeatured: true,
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
  ];

  const settings: SettingsRecord = {
    id: 'default',
    cafeName: 'FOOD PLAZA',
    tagline: 'YOUR DAILY DOSE OF HAPPINESS',
    logoUrl: null,
    contactNumber: '+91 98765 43210',
    email: 'hello@plazacafe.in',
    address: '14 Linking Road, Bandra West, Mumbai, Maharashtra 400050',
    openingHours: 'Mon–Sun: 7:30 AM – 11:30 PM',
    deliveryCharge: 40,
    freeDeliveryAbove: 499,
    minOrderAmount: 149,
    taxPercent: 5,
    codEnabled: true,
    razorpayEnabled: true,
    deliveryAvailable: true,
    pickupAvailable: true,
  };

  // Seed 2 realistic historical orders so Admin & Analytics dashboards look rich on first boot
  const orders = [
    {
      id: 'ord_seed_1',
      orderNumber: 'PLZ-2026-1001',
      userId: 'usr_cust_1',
      orderType: 'DELIVERY' as const,
      status: 'DELIVERED' as const,
      paymentStatus: 'PAID' as const,
      paymentMethod: 'RAZORPAY',
      customerName: 'Ananya Sharma',
      customerPhone: '+91 98200 33333',
      customerEmail: 'customer@plazacafe.in',
      deliveryAddress: addresses[0],
      deliveryInstructions: 'Leave at reception desk',
      couponCode: 'PLAZA20',
      subtotal: 1085,
      discount: 200,
      tax: 44,
      deliveryCharge: 0,
      totalAmount: 929,
      estimatedDeliveryAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      assignedPersonnelId: 'dp_1',
      items: [
        {
          id: 'oi_1',
          productId: 'prod_1',
          productName: 'Signature Caramel Espresso',
          productImage: '/images/cat-coffee.jpg',
          quantity: 2,
          unitPrice: 295,
          totalPrice: 590,
          selectedVariant: 'Regular (240ml)',
          selectedAddons: [],
          extraCheese: false,
          spiceLevel: null,
          specialInstructions: 'Less sweet',
        },
        {
          id: 'oi_2',
          productId: 'prod_11',
          productName: 'Truffle Wild Mushroom Tagliatelle',
          productImage: '/images/cat-pasta.jpg',
          quantity: 1,
          unitPrice: 495,
          totalPrice: 495,
          selectedVariant: 'Regular Bowl',
          selectedAddons: [],
          extraCheese: false,
          spiceLevel: 'Mild',
          specialInstructions: '',
        },
      ],
      statusHistory: [
        { status: 'ORDER_PLACED', at: new Date(Date.now() - 86400000 * 2 - 2400000).toISOString(), note: 'Order placed by customer' },
        { status: 'PAYMENT_CONFIRMED', at: new Date(Date.now() - 86400000 * 2 - 2350000).toISOString(), note: 'Payment verified (Sandbox Demo)' },
        { status: 'ORDER_ACCEPTED', at: new Date(Date.now() - 86400000 * 2 - 2100000).toISOString(), note: 'Kitchen accepted your order' },
        { status: 'PREPARING', at: new Date(Date.now() - 86400000 * 2 - 1500000).toISOString(), note: 'Freshly preparing' },
        { status: 'READY_FOR_PICKUP', at: new Date(Date.now() - 86400000 * 2 - 900000).toISOString(), note: 'Packed and sealed' },
        { status: 'OUT_FOR_DELIVERY', at: new Date(Date.now() - 86400000 * 2 - 600000).toISOString(), note: 'Rohan Kulkarni is on the way' },
        { status: 'DELIVERED', at: new Date(Date.now() - 86400000 * 2).toISOString(), note: 'Delivered safely' },
      ],
      createdAt: new Date(Date.now() - 86400000 * 2 - 2400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'ord_seed_2',
      orderNumber: 'PLZ-2026-1002',
      userId: 'usr_cust_1',
      orderType: 'DELIVERY' as const,
      status: 'PREPARING' as const,
      paymentStatus: 'PAID' as const,
      paymentMethod: 'RAZORPAY',
      customerName: 'Ananya Sharma',
      customerPhone: '+91 98200 33333',
      customerEmail: 'customer@plazacafe.in',
      deliveryAddress: addresses[0],
      deliveryInstructions: 'Call on arrival',
      couponCode: null,
      subtotal: 940,
      discount: 0,
      tax: 47,
      deliveryCharge: 0,
      totalAmount: 987,
      estimatedDeliveryAt: new Date(Date.now() + 1800000).toISOString(),
      assignedPersonnelId: 'dp_1',
      items: [
        {
          id: 'oi_3',
          productId: 'prod_7',
          productName: 'Burrata Sourdough Margherita',
          productImage: '/images/cat-pizza.jpg',
          quantity: 1,
          unitPrice: 545,
          totalPrice: 545,
          selectedVariant: '10" Artisan',
          selectedAddons: [],
          extraCheese: false,
          spiceLevel: 'Mild',
          specialInstructions: 'Extra basil',
        },
        {
          id: 'oi_4',
          productId: 'prod_12',
          productName: 'Burnt Basque Espresso Cheesecake',
          productImage: '/images/cat-dessert.jpg',
          quantity: 1,
          unitPrice: 395,
          totalPrice: 395,
          selectedVariant: 'Single Slice',
          selectedAddons: [],
          extraCheese: false,
          spiceLevel: null,
          specialInstructions: '',
        },
      ],
      statusHistory: [
        { status: 'ORDER_PLACED', at: new Date(Date.now() - 900000).toISOString(), note: 'Order placed by customer' },
        { status: 'PAYMENT_CONFIRMED', at: new Date(Date.now() - 860000).toISOString(), note: 'Payment verified' },
        { status: 'ORDER_ACCEPTED', at: new Date(Date.now() - 600000).toISOString(), note: 'Accepted by Food Plaza kitchen' },
        { status: 'PREPARING', at: new Date(Date.now() - 300000).toISOString(), note: 'Your sourdough pizza is in the oven' },
      ],
      createdAt: new Date(Date.now() - 900000).toISOString(),
      updatedAt: new Date(Date.now() - 300000).toISOString(),
    },
  ];

  const payments = [
    {
      id: 'pay_seed_1',
      orderId: 'ord_seed_1',
      provider: 'RAZORPAY',
      razorpayOrderId: 'order_demo_1001',
      razorpayPaymentId: 'pay_demo_1001',
      razorpaySignature: 'verified_demo_sig',
      amount: 929,
      currency: 'INR',
      method: 'UPI',
      status: 'PAID' as const,
      isDemo: true,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'pay_seed_2',
      orderId: 'ord_seed_2',
      provider: 'RAZORPAY',
      razorpayOrderId: 'order_demo_1002',
      razorpayPaymentId: 'pay_demo_1002',
      razorpaySignature: 'verified_demo_sig',
      amount: 987,
      currency: 'INR',
      method: 'CARD',
      status: 'PAID' as const,
      isDemo: true,
      createdAt: new Date(Date.now() - 860000).toISOString(),
    },
  ];

  return {
    users,
    addresses,
    categories,
    products,
    coupons,
    reviews,
    deliveryPersonnel,
    deliveryLocations: [] as DeliveryLocationRecord[],
    settings,
    carts: [] as Array<{
      id: string;
      ownerKey: string;
      couponCode: string | null;
      items: Array<{
        id: string;
        productId: string;
        quantity: number;
        selectedVariant: string | null;
        selectedAddons: string[];
        extraCheese: boolean;
        spiceLevel: string | null;
        specialInstructions: string;
        unitPrice: number;
      }>;
      updatedAt: string;
    }>,
    orders,
    payments,
    notifications: [] as Array<{
      id: string;
      userId: string | null;
      channel: string;
      title: string;
      message: string;
      isRead: boolean;
      createdAt: string;
    }>,
    passwordResets: [] as Array<{ token: string; email: string; expiresAt: string }>,
    otpSessions: [] as Array<{ phone: string; code: string; expiresAt: string }>,
  };
};
