export type UserRole = 'ADMIN' | 'SHOPKEEPER' | 'CUSTOMER';

export interface PartnerEnquiry {
  id: number;
  referenceId: string;
  restaurantName: string;
  contactName: string;
  mobile: string;
  email?: string | null;
  city?: string | null;
  state?: string | null;
  outletType?: string | null;
  estimatedTables?: string | null;
  message?: string | null;
  status: 'PENDING' | 'CONTACTED' | 'ONBOARDED' | 'REJECTED' | string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  mobile?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  avatar?: string | null;
  role: UserRole;
  shopId?: number | null;
  shopName?: string | null;
  shopSlug?: string | null;
  isActive?: boolean;
  wallet?: ShopkeeperWallet | null;
  isGoogleUser?: boolean;
}

export interface Shop {
  id: number;
  name: string;
  slug: string;
  subdomain: string;
  address?: string | null;
  state?: string | null;
  district?: string | null;
  phone?: string | null;
  qrUrl?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  description?: string | null;
  ambienceImages?: string[];
  hasDining?: boolean;
  tableCount?: number;
  hasTakeaway?: boolean;
  requireOnlinePayment?: boolean;
  isOrderingEnabled?: boolean;
  defaultPrepMinutes?: number;
  averageRating?: number;
  reviewCount?: number;
  shopkeepers?: { id: number; name: string; avatarUrl?: string | null }[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  razorpayKeyId?: string | null;
  isCustomGatewayEnabled?: boolean;
  gstEnabled?: boolean;
  cgstRate?: number;
  sgstRate?: number;
  gstNumber?: string | null;
  isQrActive?: boolean;
  qrClosedReason?: string | null;
  totalQrScans?: number;
  counterQrScans?: number;
  tableQrScans?: Record<string, number>;
  _count?: {
    products?: number;
    orders?: number;
    shopkeepers?: number;
    qrScans?: number;
  };
}

export interface ShopQrAnalytics {
  shop: {
    id: number;
    name: string;
    slug: string;
    hasDining?: boolean;
    tableCount?: number;
    qrUrl?: string | null;
  };
  summary: {
    totalScans: number;
    scansToday: number;
    scansWeek: number;
    scansMonth: number;
    counterScans: number;
    counterPercentage: number;
    diningScans: number;
  };
  tables: Array<{
    tableNumber: number;
    label: string;
    scans: number;
    percentage: number;
    lastScannedAt: string | null;
  }>;
  recentScans: Array<{
    id: number;
    tableNumber?: string | null;
    qrType: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    createdAt: string;
  }>;
}

export interface Category {
  id: number;
  shopId: number;
  name: string;
  description?: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface Product {
  id: number;
  shopId: number;
  categoryId: number;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusHistory {
  id: number;
  orderId: number;
  status: OrderStatus;
  note?: string | null;
  createdAt: string;
}

export interface Payment {
  id: number;
  orderId: number;
  shopId: number;
  customerId: number;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface OrderReview {
  id: number;
  orderId: number;
  shopId: number;
  customerId?: number | null;
  customerName?: string | null;
  rating: number;
  tags: string[];
  comment?: string | null;
  createdAt: string;
}

export interface Order {
  id: number;
  orderCode?: string;
  shopId: number;
  customerId?: number | null;
  customerName?: string | null;
  customerPhone?: string | null;
  tokenNumber?: string | null;
  tableNumber?: string | null;
  orderType?: 'DINE_IN' | 'TAKEAWAY' | string;
  paymentMethod?: 'ONLINE' | 'COUNTER' | string;
  estimatedPrepMinutes?: number;
  estimatedReadyAt?: string | null;
  review?: OrderReview | null;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discountAmount?: number;
  couponCode?: string | null;
  discountReason?: string | null;
  taxableAmount?: number | null;
  cgstRate?: number;
  sgstRate?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  tax?: number;
  discount?: number;
  totalAmount: number;
  total?: number;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
  payments?: Payment[];
  payment?: Payment | null;
  statusHistory?: OrderStatusHistory[];
  shop?: Shop;
  customer?: {
    id: number;
    name: string;
    email: string;
    mobile?: string | null;
  };
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface TableAvailabilityItem {
  tableNumber: number;
  label: string;
  seats: number;
  status: 'AVAILABLE' | 'BOOKED' | 'OCCUPIED';
  bookingStatus?: string | null;
}

export interface TableBooking {
  id: number;
  shopId: number;
  tableNumber: number;
  customerId?: number | null;
  customerName: string;
  customerPhone: string;
  guests: number;
  bookingDate: string;
  timeSlot: string;
  status: 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'CANCELLED' | string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShopSalesMetric {
  shopId: number;
  shopName: string;
  slug: string;
  subdomain: string;
  isActive: boolean;
  shopkeepers: { id: number; name: string; email: string; mobile?: string | null }[];
  productsCount: number;
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  todaySales: number;
  todayOrders: number;
  weekSales: number;
  weekOrders: number;
  monthSales: number;
  monthOrders: number;
}

export interface AdminStats {
  totalShops: number;
  activeShops: number;
  totalOrders: number;
  paidOrders?: number;
  pendingOrders?: number;
  totalRevenue: number;
  revenue?: number;
  totalCustomers: number;
  totalShopkeepers?: number;
  todaySales?: number;
  todayRevenue?: number;
  todayOrders?: number;
  weekSales?: number;
  weekRevenue?: number;
  weekOrders?: number;
  monthSales?: number;
  monthRevenue?: number;
  monthOrders?: number;
  shopSales?: ShopSalesMetric[];
}

export interface ShopkeeperStats {
  todayOrders: number;
  todayRevenue: number;
  todaySales?: number;
  todayDiscounts?: number;
  todayGrossSales?: number;
  weekOrders?: number;
  weekRevenue?: number;
  weekSales?: number;
  monthOrders?: number;
  monthRevenue?: number;
  monthSales?: number;
  totalOrders?: number;
  totalRevenue?: number;
  totalSales?: number;
  totalDiscounts?: number;
  currentToken: number;
  activeOrders: number;
}

export interface Coupon {
  id: number;
  shopId?: number | null;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number | null;
  isActive: boolean;
  usageCount?: number;
  isGlobal?: boolean;
  canDelete?: boolean;
  targetState?: string | null;
  targetDistrict?: string | null;
  applicableShopIds?: number[];
  applicableShops?: Array<{ id: number; name: string; slug: string; state?: string | null; district?: string | null }>;
  shop?: Shop | null;
  createdAt?: string;
}

export interface ShopRewardRule {
  id: number;
  shopId: number;
  milestoneCount: number;
  discountAmount: number;
  minOrderAmount: number;
  isActive: boolean;
  title?: string;
}

export interface DiscountCheckResult {
  subtotal: number;
  discountAmount: number;
  finalAmount: number;
  appliedCoupon?: {
    code: string;
    discountAmount: number;
    type: string;
    value: number;
  } | null;
  couponError?: string | null;
  milestone?: {
    active: boolean;
    todayCustomerNumber: number;
    targetMilestone: number;
    isEligible: boolean;
    discountAmount: number;
    minOrderAmount: number;
    title: string;
  } | null;
  reason?: string | null;
}

export interface WalletTransaction {
  id: number;
  walletId: number;
  type: 'CREDIT' | 'DEBIT' | 'REFUND' | 'ADJUSTMENT';
  amount: number;
  previousBalance: number;
  newBalance: number;
  reference: string;
  idempotencyKey?: string | null;
  adminId?: number | null;
  orderId?: number | null;
  notes?: string | null;
  createdAt: string;
  shopkeeper?: {
    id: number;
    name: string;
    email: string;
    shop?: { id: number; name: string; slug: string };
  };
}

export interface ShopkeeperWallet {
  id: number;
  shopkeeperId: number;
  balance: number;
  minWalletLimit: number;
  isQrEnabled: boolean;
  isBreached?: boolean;
  totalCredits: number;
  totalDebits: number;
  createdAt: string;
  updatedAt: string;
  transactions?: WalletTransaction[];
  lastTransaction?: WalletTransaction | null;
  recentTransactions?: WalletTransaction[];
  shopkeeper?: User & { shop?: Shop };
}

export interface PaymentGatewaySettings {
  id?: number;
  provider: string;
  keyId: string;
  keySecretMasked: string;
  webhookSecretMasked?: string;
  isKeySecretSet: boolean;
  isWebhookSecretSet?: boolean;
  environment: 'TEST' | 'LIVE';
  currency: string;
  isActive: boolean;
  updatedAt?: string;
}

export interface ShopGatewaySettings {
  keyId: string;
  keySecretMasked: string;
  isKeySecretSet: boolean;
  isCustomGatewayEnabled: boolean;
}

export interface ShopTaxSettings {
  gstEnabled: boolean;
  cgstRate: number;
  sgstRate: number;
  totalGstRate: number;
  gstNumber: string;
}

export interface WalletRechargeOrder {
  orderId: string;
  amount: number;
  amountInPaise: number;
  currency: string;
  keyId: string;
}

export interface FoodStoryData {
  customer: {
    name: string;
    profileImage?: string | null;
  };
  restaurant: {
    name: string;
    logo?: string | null;
    location?: string | null;
  };
  order: {
    id: number;
    orderNumber: string;
    tokenNumber: string;
    totalAmount: number;
    createdAt: string;
    items: Array<{
      name: string;
      image?: string | null;
      quantity: number;
      unitPrice?: number;
    }>;
  };
}



