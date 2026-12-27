export type RoleName = 'CUSTOMER' | 'ADMIN' | 'DELIVERY';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  role: RoleName;
  favouriteIds: string[];
  createdAt?: string;
}

export interface Address {
  id: string;
  userId?: string;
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

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
}

export interface ProductAddon {
  id: string;
  name: string;
  price: number;
}

export interface CustomizationOption {
  id: string;
  name: string;
  price: number;
  isDefault?: boolean;
  isAvailable?: boolean;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  description?: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  isActive: boolean;
  options: CustomizationOption[];
}

export interface SelectedCustomization {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  price: number;
}

export interface Product {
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
  isFeatured?: boolean;
  customizationEnabled?: boolean;
  customizationGroupIds?: string[];
  customizationGroups?: CustomizationGroup[];
  ingredients: string[];
  rating: number;
  reviewCount: number;
  prepTimeMins: number;
  variants: ProductVariant[];
  addons: ProductAddon[];
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  isVeg: boolean;
  quantity: number;
  unitPrice: number;
  previousUnitPrice?: number | null;
  priceChanged?: boolean;
  unavailable?: boolean;
  unavailableReason?: string | null;
  lineTotal: number;
  selectedVariant: string | null;
  selectedAddons: string[];
  selectedCustomizations?: SelectedCustomization[];
  extraCheese: boolean;
  spiceLevel: string | null;
  specialInstructions: string;
}

export interface CartTotals {
  subtotal: number;
  discount: number;
  tax: number;
  deliveryCharge: number;
  totalAmount: number;
  appliedCoupon: string | null;
  couponError: string | null;
}

export interface Coupon {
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

export interface Review {
  id: string;
  productId: string | null;
  authorName: string;
  rating: number;
  comment: string;
  isFeatured: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  selectedVariant: string | null;
  selectedAddons: string[];
  selectedCustomizations?: SelectedCustomization[];
  extraCheese: boolean;
  spiceLevel: string | null;
  specialInstructions: string;
}

export interface OrderStatusEvent {
  status: string;
  at: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  orderType: 'DELIVERY' | 'PICKUP';
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: {
    houseNumber: string;
    street: string;
    landmark?: string;
    city?: string;
    pincode: string;
  } | null;
  deliveryInstructions?: string;
  couponCode?: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  deliveryCharge: number;
  totalAmount: number;
  estimatedDeliveryAt: string;
  assignedPersonnelId: string | null;
  items: OrderItem[];
  statusHistory: OrderStatusEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  cafeName: string;
  tagline: string;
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
