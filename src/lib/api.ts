import {
  User,
  Shop,
  Category,
  Product,
  Order,
  AdminStats,
  ShopkeeperStats,
  OrderStatus,
  Coupon,
  ShopkeeperWallet,
  WalletTransaction,
  PaymentGatewaySettings,
  ShopGatewaySettings,
  ShopTaxSettings,
  WalletRechargeOrder,
  FoodStoryData,
  ShopQrAnalytics,
  TableBooking,
  TableAvailabilityItem,
} from '../types';

function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    // Use same-origin Next.js /api rewrite on hotelkada.com to eliminate CORS preflight
    // and Safari cross-origin Load failed errors, cutting latency across all devices.
    if (host === 'hotelkada.com' || host.endsWith('.hotelkada.com')) {
      return '';
    }
    if (host !== 'localhost' && host !== '127.0.0.1') {
      const envUrl = process.env.NEXT_PUBLIC_API_URL;
      if (envUrl && !envUrl.includes('scanpayeat-backend.vercel.app')) {
        return envUrl;
      }
      return '';
    }
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
}

const API_BASE_URL = getApiBaseUrl();

interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// Token helper for SSR/client safety
function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('hotelkada_token') || localStorage.getItem('scanpayeat_token');
}

export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const baseUrl = getApiBaseUrl();
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${path}`;

  const controller = !options.signal ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include', // Support cross-origin cookies
      signal: options.signal || controller?.signal,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw new Error(err?.message || 'Network connection failed. Please try again.');
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const json: ApiResponse<T> = await response.json().catch(() => ({
    success: false,
    message: 'Failed to parse JSON response',
  }));

  if (!response.ok || !json.success) {
    const errorMsg = json.message || json.error || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  return (json.data as T) ?? (json as any);
}

// ================= AUTH API =================
export const authApi = {
  async register(data: { name: string; email?: string; mobile?: string; avatarUrl?: string; password: string }) {
    return apiFetch<{ user: User; accessToken: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async login(data: { email: string; password: string; role?: string }) {
    return apiFetch<{ user: User; accessToken: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async googleLogin(data: { credential?: string; code?: string; redirectUri?: string; role?: string }) {
    return apiFetch<{ user: User; accessToken: string }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getMe() {
    return apiFetch<{ user: User }>('/api/auth/me');
  },

  async logout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      // Ignore network failures on logout
    }
  },

  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${getApiBaseUrl()}/api/auth/upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    const json = await response.json().catch(() => ({ success: false, message: 'Upload failed' }));
    if (!response.ok || !json.success) {
      throw new Error(json.message || 'Image upload to cloud storage failed');
    }

    return (json.data as { imageUrl: string }).imageUrl;
  },
};

// ================= PUBLIC / CUSTOMER SCAN API =================
export const publicApi = {
  async searchCatalog(q: string) {
    const query = encodeURIComponent(q.trim());
    return apiFetch<{
      shops: Shop[];
      dishes: Array<{
        id: number;
        name: string;
        price: number;
        imageUrl?: string | null;
        description?: string | null;
        shop: {
          id: number;
          name: string;
          slug: string;
          district?: string | null;
          defaultPrepMinutes?: number;
          hasDining?: boolean;
          tableCount?: number;
          hasTakeaway?: boolean;
        };
      }>;
    }>(`/api/public/search?q=${query}`);
  },

  async listShops(filters?: { search?: string; district?: string; state?: string; hasDining?: boolean }) {
    const qs = new URLSearchParams();
    if (filters?.search) qs.set('search', filters.search);
    if (filters?.district) qs.set('district', filters.district);
    if (filters?.state) qs.set('state', filters.state);
    if (filters?.hasDining !== undefined) qs.set('hasDining', String(filters.hasDining));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ shops: Shop[] }>(`/api/public/shops${query}`);
  },

  async getShopBySlug(slug: string) {
    return apiFetch<{ shop: Shop }>(`/api/public/shops/${slug}`);
  },

  async getShopMenu(slug: string, branchId?: number | null) {
    const qs = branchId ? `?branchId=${branchId}` : '';
    return apiFetch<{
      shop: Shop;
      branches?: any[];
      activeBranch?: any;
      packingSettings?: any;
      bookingSettings?: any;
      tables?: TableAvailabilityItem[];
      offers?: any[];
      categories: Category[];
      products: Product[];
    }>(`/api/public/shops/${slug}/menu${qs}`);
  },

  async recordQrScan(slug: string, data?: { tableNumber?: string | null; qrType?: string; token?: string | null }) {
    return apiFetch<{ recorded: boolean; scanId?: number; totalScans?: number }>(
      `/api/public/shops/${slug}/scan`,
      {
        method: 'POST',
        body: JSON.stringify(data || {}),
      }
    ).catch(() => ({ recorded: false }));
  },

  async getShopCoupons(slug: string) {
    return apiFetch<{ coupons: Coupon[] }>(`/api/public/shops/${slug}/coupons`);
  },

  async getTableAvailability(slug: string, date?: string, timeSlot?: string, branchId?: number | null) {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (timeSlot) qs.set('timeSlot', timeSlot);
    if (branchId) qs.set('branchId', String(branchId));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{
      shop: { id: number; name: string; slug: string; hasDining: boolean; tableCount: number };
      branch?: { id: number; name: string };
      bookingSettings?: { minBookingAmount: number; refundPolicy: string; refundCutoffHours: number };
      bookingDate: string;
      timeSlot: string | null;
      tables: TableAvailabilityItem[];
    }>(`/api/public/shops/${slug}/table-bookings${query}`);
  },

  async bookDiningTable(
    slug: string,
    data: {
      tableNumber: number;
      branchId?: number;
      customerName: string;
      customerPhone: string;
      guests: number;
      bookingDate: string;
      timeSlot: string;
      notes?: string;
    }
  ) {
    return apiFetch<{
      requiresPayment?: boolean;
      booking: TableBooking;
      razorpayOrderId?: string;
      key?: string;
      amount?: number;
      currency?: string;
      shop: { id: number; name: string; slug: string };
      branch?: { id: number; name: string };
    }>(`/api/public/shops/${slug}/table-bookings`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async verifyTableBooking(
    slug: string,
    data: {
      bookingId: number;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }
  ) {
    return apiFetch<{ booking: TableBooking }>(`/api/public/shops/${slug}/table-bookings/verify`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async failTableBooking(slug: string, bookingId: number) {
    return apiFetch<{ booking: TableBooking }>(`/api/public/shops/${slug}/table-bookings/${bookingId}/fail`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  async cancelTableBooking(slug: string, bookingId: number, data?: { customerPhone?: string; reason?: string }) {
    return apiFetch<{ booking: TableBooking }>(`/api/public/shops/${slug}/table-bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
  },

  async submitPartnerEnquiry(data: {
    restaurantName: string;
    contactName: string;
    mobile: string;
    email?: string;
    city?: string;
    state?: string;
    outletType?: string;
    estimatedTables?: string;
    message?: string;
  }) {
    return apiFetch<{ received: boolean; referenceId: string; supportEmail: string }>(
      '/api/public/partner-enquiry',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  async checkDiscounts(params: {
    shopId?: number;
    shopSlug?: string;
    branchId?: number | null;
    orderType?: 'DINE_IN' | 'TAKEAWAY';
    subtotal: number;
    couponCode?: string;
    customerPhone?: string;
  }) {
    const qs = new URLSearchParams();
    if (params.shopId) qs.set('shopId', String(params.shopId));
    if (params.shopSlug) qs.set('shopSlug', params.shopSlug);
    if (params.branchId) qs.set('branchId', String(params.branchId));
    if (params.orderType) qs.set('orderType', params.orderType);
    qs.set('subtotal', String(params.subtotal));
    if (params.couponCode) qs.set('couponCode', params.couponCode);
    if (params.customerPhone) qs.set('customerPhone', params.customerPhone);
    return apiFetch<any>(`/api/public/discount-check?${qs.toString()}`);
  },

  async checkout(data: {
    shopId: number;
    branchId?: number;
    tableNumber?: string;
    orderType?: 'DINE_IN' | 'TAKEAWAY';
    paymentMethod?: 'ONLINE' | 'COUNTER';
    customerName?: string;
    customerPhone?: string;
    items: { productId: number; quantity: number; selectedOptionIds?: number[]; notes?: string }[];
    notes?: string;
    couponCode?: string;
  }) {
    return apiFetch<{
      payRequired?: boolean;
      orderId?: number;
      orderCode?: string;
      tokenNumber?: string;
      orderType?: 'DINE_IN' | 'TAKEAWAY';
      tableNumber?: string | null;
      paymentMethod?: 'ONLINE' | 'COUNTER';
      order?: Order;
      razorpayOrder?: {
        id: string;
        amount: number;
        currency: string;
      };
      razorpayOrderId?: string;
      amountInPaise?: number;
      currency?: string;
      keyId?: string;
      razorpayKeyId?: string;
      subtotal?: number;
      totalAmount?: number;
      total?: number;
      discountAmount?: number;
      couponCode?: string;
      discountReason?: string;
      shop?: {
        id: number;
        name: string;
        slug: string;
      };
    }>('/api/orders/checkout', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async verifyPayment(data: {
    orderId: number;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) {
    return apiFetch<{
      order: Order;
      tokenNumber: string;
      paymentStatus: string;
    }>('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async payBill(orderIdOrCode: string | number) {
    return apiFetch<{
      orderId: number;
      orderCode: string;
      totalAmount: number;
      razorpayOrderId: string;
      razorpayKeyId: string;
      currency: string;
    }>(`/api/orders/${orderIdOrCode}/pay-bill`, {
      method: 'POST',
    });
  },

  async submitReview(
    orderIdOrCode: string | number,
    data: { rating: number; tags?: string[]; comment?: string }
  ) {
    return apiFetch<{ review: any }>(`/api/orders/${orderIdOrCode}/review`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getOrder(orderId: number) {
    return apiFetch<{ order: Order }>(`/api/orders/${orderId}`);
  },

  async getOrderStoryData(orderId: number | string) {
    return apiFetch<FoodStoryData>(`/api/orders/${orderId}/story-data`);
  },

  async getMyOrders() {
    return apiFetch<{ orders: Order[] }>('/api/me/orders');
  },
};

// ================= SHOPKEEPER API =================
export const shopkeeperApi = {
  async createManualOrder(data: {
    branchId?: number;
    orderType: 'DINE_IN' | 'TAKEAWAY';
    tableNumber?: string;
    paymentMethod: 'CASH' | 'UPI' | 'CARD' | 'COUNTER';
    paymentStatus: 'PAID' | 'PENDING';
    markCompleted?: boolean;
    applyPackingCharge?: boolean;
    discountType?: 'FIXED' | 'PERCENT';
    discountValue?: number;
    customerName?: string;
    customerPhone?: string;
    notes?: string;
    items: Array<{
      productId: number;
      quantity: number;
      selectedOptionIds?: number[];
      notes?: string;
    }>;
  }) {
    return apiFetch<{ order: Order }>('/api/shop/orders/manual', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getCategories() {
    return apiFetch<{ categories: Category[] }>('/api/shop/categories');
  },

  async createCategory(data: { name: string; description?: string; sortOrder?: number }) {
    return apiFetch<{ category: Category }>('/api/shop/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCategory(id: number, data: { name?: string; description?: string; sortOrder?: number }) {
    return apiFetch<{ category: Category }>(`/api/shop/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteCategory(id: number) {
    return apiFetch(`/api/shop/categories/${id}`, {
      method: 'DELETE',
    });
  },

  async getProducts() {
    return apiFetch<{ products: Product[] }>('/api/shop/products');
  },

  async createProduct(data: {
    categoryId: number;
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
    isAvailable?: boolean;
  }) {
    return apiFetch<{ product: Product }>('/api/shop/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateProduct(id: number, data: Partial<Product>) {
    return apiFetch<{ product: Product }>(`/api/shop/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async toggleProductAvailability(id: number, isAvailable: boolean) {
    return apiFetch<{ product: Product }>(`/api/shop/products/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable }),
    });
  },

  async deleteProduct(id: number) {
    return apiFetch(`/api/shop/products/${id}`, {
      method: 'DELETE',
    });
  },

  async getOrders(status?: string) {
    const query = status ? `?status=${status}` : '';
    return apiFetch<{ orders: Order[] }>(`/api/shop/orders${query}`);
  },

  async updateOrderStatus(
    orderId: number,
    status: OrderStatus,
    note?: string,
    estimatedPrepMinutes?: number
  ) {
    return apiFetch<{ order: Order }>(`/api/shop/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes: note, estimatedPrepMinutes }),
    });
  },

  async getStats() {
    return apiFetch<{ stats: ShopkeeperStats }>('/api/shop/stats');
  },

  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);

    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${getApiBaseUrl()}/api/shop/upload`, {
      method: 'POST',
      headers,
      body: formData,
      credentials: 'include',
    });

    const json = await response.json().catch(() => ({ success: false, message: 'Upload failed' }));
    if (!response.ok || !json.success) {
      throw new Error(json.message || 'Image upload to Cloudinary failed');
    }

    return (json.data as { imageUrl: string }).imageUrl;
  },

  async getRewardRule() {
    return apiFetch<{ rule: any }>('/api/shop/reward-rules');
  },

  async updateRewardRule(data: {
    milestoneCount?: number;
    discountAmount?: number;
    minOrderAmount?: number;
    isActive?: boolean;
    title?: string;
  }) {
    return apiFetch<{ rule: any }>('/api/shop/reward-rules', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getCoupons() {
    return apiFetch<{ coupons: any[] }>('/api/shop/coupons');
  },

  async createCoupon(data: {
    code: string;
    branchId?: number | null;
    discountType?: string;
    discountValue: number;
    minOrderAmount?: number;
    maxDiscount?: number;
    startsAt?: string | null;
    expiresAt?: string | null;
    totalUsageLimit?: number | null;
    perCustomerLimit?: number | null;
    isActive?: boolean;
  }) {
    return apiFetch<{ coupon: any }>('/api/shop/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCoupon(id: number, data: Partial<{ isActive: boolean; discountValue: number; minOrderAmount: number; maxDiscount: number | null; expiresAt: string | null; totalUsageLimit: number | null; perCustomerLimit: number | null }>) {
    return apiFetch<{ coupon: any }>(`/api/shop/coupons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteCoupon(id: number) {
    return apiFetch(`/api/shop/coupons/${id}`, {
      method: 'DELETE',
    });
  },

  // --- Branch Management ---
  async getBranches() {
    return apiFetch<{ branches: any[]; commonSettings: any }>('/api/shop/branches');
  },

  async createBranch(data: { name: string; address?: string; phone?: string; hours?: string; hasDining?: boolean; tableCount?: number; hasTakeaway?: boolean; cloneMenuFromBranchId?: number }) {
    return apiFetch<{ branch: any }>('/api/shop/branches', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateBranch(id: number, data: any) {
    return apiFetch<{ branch: any }>(`/api/shop/branches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async updateCommonSettings(data: any) {
    return apiFetch<{ commonSettings: any }>('/api/shop/common-settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // --- Packing & Booking Settings ---
  async getPackingSettings(branchId?: number) {
    return apiFetch<{ settings: any }>(`/api/shop/packing-settings${branchId ? `?branchId=${branchId}` : ''}`);
  },

  async updatePackingSettings(data: { branchId?: number; enabled: boolean; mode: 'FIXED' | 'ITEM_WISE'; amount: number; qtyRule?: 'PER_ORDER' | 'PER_UNIT' | 'PER_LINE' }) {
    return apiFetch<{ settings: any }>('/api/shop/packing-settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getBookingSettings(branchId?: number) {
    return apiFetch<{ settings: any }>(`/api/shop/booking-settings${branchId ? `?branchId=${branchId}` : ''}`);
  },

  async updateBookingSettings(data: { branchId?: number; minBookingAmount: number; refundPolicy?: 'FULL' | 'PARTIAL' | 'NONE'; refundCutoffHours?: number }) {
    return apiFetch<{ settings: any }>('/api/shop/booking-settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // --- Table Photo Management ---
  async getTables(branchId?: number) {
    return apiFetch<{ branchId: number; tables: any[] }>(`/api/shop/tables${branchId ? `?branchId=${branchId}` : ''}`);
  },

  async updateTable(tableId: number, data: { label?: string; seats?: number; isActive?: boolean }) {
    return apiFetch<{ table: any }>(`/api/shop/tables/${tableId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async uploadTablePhoto(tableId: number, file: File) {
    const formData = new FormData();
    formData.append('photo', file);
    const token = typeof window !== 'undefined' ? (localStorage.getItem('hotelkada_token') || localStorage.getItem('scanpayeat_token')) : null;
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/api/shop/tables/${tableId}/photo`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      credentials: 'include',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'Failed to upload table photo');
    return json.data as { table: any };
  },

  async deleteTablePhoto(tableId: number) {
    return apiFetch<{ table: any }>(`/api/shop/tables/${tableId}/photo`, {
      method: 'DELETE',
    });
  },

  // --- Customization Groups ---
  async getCustomizations(branchId?: number) {
    return apiFetch<{ groups: any[] }>(`/api/shop/customizations${branchId ? `?branchId=${branchId}` : ''}`);
  },

  async createCustomizationGroup(data: any) {
    return apiFetch<{ group: any }>('/api/shop/customizations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCustomizationGroup(id: number, data: any) {
    return apiFetch<{ group: any }>(`/api/shop/customizations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteCustomizationGroup(id: number) {
    return apiFetch(`/api/shop/customizations/${id}`, { method: 'DELETE' });
  },

  async toggleCustomizationOption(optionId: number, isAvailable: boolean) {
    return apiFetch<{ option: any }>(`/api/shop/customizations/options/${optionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable }),
    });
  },

  // --- Offers ---
  async getOffers(branchId?: number) {
    return apiFetch<{ offers: any[] }>(`/api/shop/offers${branchId ? `?branchId=${branchId}` : ''}`);
  },

  async createOffer(data: any) {
    return apiFetch<{ offer: any }>('/api/shop/offers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateOffer(id: number, data: any) {
    return apiFetch<{ offer: any }>(`/api/shop/offers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteOffer(id: number) {
    return apiFetch(`/api/shop/offers/${id}`, { method: 'DELETE' });
  },

  async getProfile() {
    return apiFetch<{ shop: Shop; shopkeeper: any }>('/api/shop/profile');
  },

  async getQrAnalytics() {
    return apiFetch<ShopQrAnalytics>('/api/shop/qr-analytics');
  },

  async updateProfile(data: {
    name?: string;
    address?: string;
    state?: string;
    district?: string;
    phone?: string;
    logoUrl?: string;
    bannerUrl?: string;
    description?: string;
    ambienceImages?: string[];
    keeperName?: string;
    keeperMobile?: string;
    keeperAvatarUrl?: string;
    hasDining?: boolean;
    tableCount?: number;
    hasTakeaway?: boolean;
    requireOnlinePayment?: boolean;
    isOrderingEnabled?: boolean;
  }) {
    return apiFetch<{ shop: Shop }>('/api/shop/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async updateOrderingStatus(isOrderingEnabled: boolean) {
    return apiFetch<{ isOrderingEnabled: boolean }>('/api/shop/ordering-status', {
      method: 'PATCH',
      body: JSON.stringify({ isOrderingEnabled }),
    });
  },

  async updatePaymentMode(requireOnlinePayment: boolean) {
    return apiFetch<{ requireOnlinePayment: boolean }>('/api/shop/payment-mode', {
      method: 'PATCH',
      body: JSON.stringify({ requireOnlinePayment }),
    });
  },

  async updateTakeawayStatus(hasTakeaway: boolean) {
    return apiFetch<{ hasTakeaway: boolean }>('/api/shop/takeaway-status', {
      method: 'PATCH',
      body: JSON.stringify({ hasTakeaway }),
    });
  },

  async markOrderPaid(orderId: number) {
    return apiFetch<{ order: Order }>(`/api/shop/orders/${orderId}/mark-paid`, {
      method: 'PATCH',
    });
  },

  async getTableBookings(date?: string) {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return apiFetch<{ bookings: TableBooking[] }>(`/api/shop/table-bookings${query}`);
  },

  async updateTableBookingStatus(id: number, status: 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'CANCELLED') {
    return apiFetch<{ booking: TableBooking }>(`/api/shop/table-bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async addTable() {
    return apiFetch<{ hasDining: boolean; tableCount: number; addedTable: number }>('/api/shop/tables/add', {
      method: 'POST',
    });
  },

  async updateTables(data: { tableCount: number; hasDining?: boolean }) {
    return apiFetch<{ hasDining: boolean; tableCount: number }>('/api/shop/tables', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async getWallet() {
    return apiFetch<{ wallet: ShopkeeperWallet; transactions: WalletTransaction[] }>('/api/shop/wallet');
  },

  async rechargeWalletCreateOrder(amount: number) {
    return apiFetch<WalletRechargeOrder>('/api/shop/wallet/recharge/create-order', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },

  async rechargeWalletVerify(data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    amount: number;
  }) {
    return apiFetch<{
      wallet: ShopkeeperWallet;
      transaction: WalletTransaction;
      alreadyCredited: boolean;
    }>('/api/shop/wallet/recharge/verify', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getGatewaySettings() {
    return apiFetch<ShopGatewaySettings>('/api/shop/gateway-settings');
  },

  async updateGatewaySettings(data: {
    keyId?: string;
    keySecret?: string;
    isCustomGatewayEnabled?: boolean;
  }) {
    return apiFetch<ShopGatewaySettings>('/api/shop/gateway-settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async testGatewayConnection(data?: { keyId?: string; keySecret?: string }) {
    return apiFetch<{ success: boolean; message: string }>('/api/shop/gateway-settings/test', {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
  },

  async getTaxSettings() {
    return apiFetch<ShopTaxSettings>('/api/shop/tax-settings');
  },

  async updateTaxSettings(data: {
    gstEnabled?: boolean;
    cgstRate?: number;
    sgstRate?: number;
    gstNumber?: string;
  }) {
    return apiFetch<ShopTaxSettings>('/api/shop/tax-settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// ================= CUSTOMER API =================
export const customerApi = {
  async getTableBookings() {
    return apiFetch<{ bookings: TableBooking[] }>('/api/customer/table-bookings');
  },

  async cancelTableBooking(bookingId: number) {
    return apiFetch<{ booking: TableBooking }>(`/api/customer/table-bookings/${bookingId}/cancel`, {
      method: 'PATCH',
    });
  },

  async getProfile() {
    try {
      return await apiFetch<{ customer: any }>('/api/customer/profile');
    } catch (err: any) {
      if (err?.message?.includes('404') || err?.status === 404) {
        return await apiFetch<{ customer: any }>('/api/me/profile');
      }
      throw err;
    }
  },

  async updateProfile(data: { name?: string; mobile?: string; avatarUrl?: string }) {
    try {
      return await apiFetch<{ customer: any }>('/api/customer/profile', {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    } catch (err: any) {
      if (err?.message?.includes('404') || err?.status === 404) {
        return await apiFetch<{ customer: any }>('/api/me/profile', {
          method: 'PATCH',
          body: JSON.stringify(data),
        });
      }
      throw err;
    }
  },

  async uploadAvatar(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}/api/customer/upload`;
    let response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
      credentials: 'include',
    });

    if (response.status === 404) {
      // Automatic fallback if edge cache has not yet refreshed /api/customer/upload
      response = await fetch(`${baseUrl}/api/auth/upload`, {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'include',
      });
    }

    const json = await response.json().catch(() => ({ success: false, message: 'Upload failed' }));
    if (!response.ok || !json.success) {
      throw new Error(json.message || 'Avatar upload failed');
    }
    return (json.data as { imageUrl: string }).imageUrl;
  },
};

// ================= ADMIN API =================
export const adminApi = {
  async getDashboard() {
    return apiFetch<{ stats: AdminStats }>('/api/admin/dashboard');
  },

  async getShops() {
    return apiFetch<{ shops: Shop[] }>('/api/admin/shops');
  },

  async getShopQrAnalytics(shopId: number) {
    return apiFetch<ShopQrAnalytics>(`/api/admin/shops/${shopId}/qr-analytics`);
  },

  async createShop(data: {
    name: string;
    slug: string;
    subdomain: string;
    address?: string;
    state?: string;
    district?: string;
    phone?: string;
    hasDining?: boolean;
    tableCount?: number;
    hasTakeaway?: boolean;
    requireOnlinePayment?: boolean;
    isOrderingEnabled?: boolean;
  }) {
    return apiFetch<{ shop: Shop }>('/api/admin/shops', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateShop(
    shopId: number,
    data: {
      name?: string;
      slug?: string;
      subdomain?: string;
      address?: string;
      state?: string;
      district?: string;
      phone?: string;
      hasDining?: boolean;
      tableCount?: number;
      hasTakeaway?: boolean;
      requireOnlinePayment?: boolean;
      isOrderingEnabled?: boolean;
      isActive?: boolean;
    }
  ) {
    return apiFetch<{ shop: Shop }>(`/api/admin/shops/${shopId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteShop(shopId: number) {
    return apiFetch(`/api/admin/shops/${shopId}`, {
      method: 'DELETE',
    });
  },

  async updateShopStatus(shopId: number, isActive: boolean) {
    return apiFetch<{ shop: Shop }>(`/api/admin/shops/${shopId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  async getShopkeepers() {
    return apiFetch<{ shopkeepers: (User & { shop: Shop })[] }>('/api/admin/shopkeepers');
  },

  async createShopkeeper(data: {
    name: string;
    email: string;
    mobile?: string;
    shopId: number;
    password: string;
  }) {
    return apiFetch<{ shopkeeper: User }>('/api/admin/shopkeepers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateShopkeeper(
    shopkeeperId: number,
    data: {
      name?: string;
      email?: string;
      mobile?: string;
      password?: string;
      shopId?: number;
      isActive?: boolean;
    }
  ) {
    return apiFetch<{ shopkeeper: User }>(`/api/admin/shopkeepers/${shopkeeperId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteShopkeeper(shopkeeperId: number) {
    return apiFetch(`/api/admin/shopkeepers/${shopkeeperId}`, {
      method: 'DELETE',
    });
  },

  async updateShopkeeperStatus(shopkeeperId: number, isActive: boolean) {
    return apiFetch<{ shopkeeper: User }>(`/api/admin/shopkeepers/${shopkeeperId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  async getOrders() {
    return apiFetch<{ orders: Order[] }>('/api/admin/orders');
  },

  async getTransactions() {
    return apiFetch<{ transactions: any[] }>('/api/admin/transactions');
  },

  async getCoupons(params?: { shopId?: number; search?: string }) {
    const qs = new URLSearchParams();
    if (params?.shopId) qs.set('shopId', String(params.shopId));
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ coupons: (Coupon & { isGlobal: boolean; shop?: Shop | null })[] }>(
      `/api/admin/coupons${query}`
    );
  },

  async createCoupon(data: {
    code: string;
    discountType?: string;
    discountValue: number;
    minOrderAmount?: number;
    maxDiscount?: number;
    shopId?: number | null;
    targetState?: string | null;
    targetDistrict?: string | null;
    applicableShopIds?: number[];
    isActive?: boolean;
  }) {
    return apiFetch<{ coupon: Coupon }>('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async deleteCoupon(id: number) {
    return apiFetch(`/api/admin/coupons/${id}`, {
      method: 'DELETE',
    });
  },

  async toggleCoupon(id: number, isActive: boolean) {
    return apiFetch<{ coupon: Coupon }>(`/api/admin/coupons/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  // --- Payment Gateway Settings ---
  async getPaymentGatewaySettings() {
    return apiFetch<{ settings: PaymentGatewaySettings }>('/api/admin/payment-gateway');
  },

  async updatePaymentGatewaySettings(data: {
    keyId: string;
    keySecret?: string;
    webhookSecret?: string;
    environment: 'TEST' | 'LIVE';
    currency: string;
    platformFeeType?: 'PERCENT' | 'FIXED';
    platformFeeValue?: number;
    isActive: boolean;
  }) {
    return apiFetch<{ settings: PaymentGatewaySettings }>('/api/admin/payment-gateway', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async testPaymentGatewayConnection(data: {
    keyId?: string;
    keySecret?: string;
    environment?: 'TEST' | 'LIVE';
  }) {
    return apiFetch<{ success: boolean; message: string; error?: string }>(
      '/api/admin/payment-gateway/test-connection',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  // --- Shopkeeper Wallets ---
  async getWallets(params?: {
    search?: string;
    lowBalanceOnly?: boolean;
    qrEnabledOnly?: boolean;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.lowBalanceOnly) qs.set('lowBalanceOnly', 'true');
    if (params?.qrEnabledOnly !== undefined) qs.set('qrEnabledOnly', String(params.qrEnabledOnly));
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      wallets: ShopkeeperWallet[];
    }>(`/api/admin/wallets${query}`);
  },

  async getWallet(shopkeeperId: number) {
    return apiFetch<{ wallet: ShopkeeperWallet }>(`/api/admin/wallets/${shopkeeperId}`);
  },

  async creditWallet(
    shopkeeperId: number,
    data: { amount: number; reference?: string; notes?: string; idempotencyKey?: string }
  ) {
    return apiFetch<{
      wallet: ShopkeeperWallet;
      transaction: WalletTransaction;
      isDuplicate?: boolean;
    }>(`/api/admin/wallets/${shopkeeperId}/credit`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async debitWallet(
    shopkeeperId: number,
    data: { amount: number; reference?: string; notes?: string; idempotencyKey?: string }
  ) {
    return apiFetch<{
      wallet: ShopkeeperWallet;
      transaction: WalletTransaction;
      isDuplicate?: boolean;
    }>(`/api/admin/wallets/${shopkeeperId}/debit`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async setWalletLimit(shopkeeperId: number, minWalletLimit: number) {
    return apiFetch<{
      walletId: number;
      shopkeeperId: number;
      minWalletLimit: number;
      balance: number;
      isBreached: boolean;
      message: string;
    }>(`/api/admin/wallets/${shopkeeperId}/limit`, {
      method: 'PATCH',
      body: JSON.stringify({ minWalletLimit }),
    });
  },

  async updateWalletQrStatus(shopkeeperId: number, isQrEnabled: boolean) {
    return apiFetch<{
      walletId: number;
      shopkeeperId: number;
      isQrEnabled: boolean;
      message: string;
    }>(`/api/admin/wallets/${shopkeeperId}/qr-status`, {
      method: 'PATCH',
      body: JSON.stringify({ isQrEnabled }),
    });
  },

  async updateShopkeeperQrStatus(shopkeeperId: number, isQrEnabled: boolean) {
    return this.updateWalletQrStatus(shopkeeperId, isQrEnabled);
  },

  async getWalletTransactions(params?: {
    walletId?: number;
    shopkeeperId?: number;
    type?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.walletId) qs.set('walletId', String(params.walletId));
    if (params?.shopkeeperId) qs.set('shopkeeperId', String(params.shopkeeperId));
    if (params?.type && params.type !== 'ALL') qs.set('type', params.type);
    if (params?.startDate) qs.set('startDate', params.startDate);
    if (params?.endDate) qs.set('endDate', params.endDate);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      transactions: WalletTransaction[];
    }>(`/api/admin/wallets/transactions${query}`);
  },

  // --- Shopkeeper Gateway & GST Management ---
  async getShopkeeperGatewayGst(shopkeeperId: number) {
    return apiFetch<{
      shopkeeperId: number;
      shopkeeperName: string;
      shopId: number;
      shopName: string;
      isCustomGatewayEnabled: boolean;
      razorpayKeyId: string | null;
      hasKeySecret: boolean;
      keySecretMasked: string | null;
      gstEnabled: boolean;
      gstNumber: string | null;
      cgstRate: number;
      sgstRate: number;
    }>(`/api/admin/shopkeepers/${shopkeeperId}/gateway-gst`);
  },

  async updateShopkeeperGatewayGst(
    shopkeeperId: number,
    data: {
      isCustomGatewayEnabled?: boolean;
      razorpayKeyId?: string | null;
      razorpayKeySecret?: string | null;
      gstEnabled?: boolean;
      gstNumber?: string | null;
      cgstRate?: number;
      sgstRate?: number;
    }
  ) {
    return apiFetch<{
      shopkeeperId: number;
      shopkeeperName: string;
      shopId: number;
      shopName: string;
      isCustomGatewayEnabled: boolean;
      razorpayKeyId: string | null;
      hasKeySecret: boolean;
      keySecretMasked: string | null;
      gstEnabled: boolean;
      gstNumber: string | null;
      cgstRate: number;
      sgstRate: number;
    }>(`/api/admin/shopkeepers/${shopkeeperId}/gateway-gst`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async testShopkeeperGateway(
    shopkeeperId: number,
    data?: { keyId?: string; keySecret?: string }
  ) {
    return apiFetch<{ success: boolean; message: string }>(
      `/api/admin/shopkeepers/${shopkeeperId}/test-gateway`,
      {
        method: 'POST',
        body: JSON.stringify(data || {}),
      }
    );
  },

  async getPartnerEnquiries() {
    return apiFetch<{ enquiries: any[] }>('/api/admin/enquiries');
  },

  async updatePartnerEnquiryStatus(id: number, status: string, notes?: string) {
    return apiFetch<{ enquiry: any }>(`/api/admin/enquiries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
  },

  async deletePartnerEnquiry(id: number) {
    return apiFetch<void>(`/api/admin/enquiries/${id}`, {
      method: 'DELETE',
    });
  },
};
