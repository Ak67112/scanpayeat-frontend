'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { publicApi } from '../../../lib/api';
import { Shop, Category, Product } from '../../../types';
import ProductCard from '../../../components/shop/ProductCard';
import CartDrawer from '../../../components/shop/CartDrawer';
import TableBookingModal from '../../../components/shop/TableBookingModal';
import { useCart } from '../../../context/CartContext';
import { decodeTableToken, decodeTableTokenWithoutSlug } from '../../../lib/tableCrypto';
import {
  Store,
  MapPin,
  Phone,
  Search,
  ShoppingCart,
  Loader2,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowRight,
  Flame,
  ChefHat,
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  Quote,
  Calendar,
  ShoppingBag,
  Utensils,
} from 'lucide-react';

export default function ShopMenuPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawSlug = (params?.slug as string) || '';
  const pathToken = params?.token as string | undefined;

  const queryToken = searchParams
    ? searchParams.get('t') || searchParams.get('token') || searchParams.get('table')
    : null;

  // Detect whether the slug param itself is an encrypted token (Stealth / Hide Shop Name mode: /shop/[token])
  const stealthInfo = React.useMemo(() => {
    if (!rawSlug) return null;
    // Encrypted tokens are hex strings of length >= 16
    if (rawSlug.length >= 16 && /^[0-9a-fA-F]+$/.test(rawSlug)) {
      const decoded = decodeTableTokenWithoutSlug(rawSlug);
      if (decoded.valid && decoded.slug) {
        return decoded;
      }
    }
    return null;
  }, [rawSlug]);

  const effectiveSlug = stealthInfo?.slug || rawSlug;
  const activeToken = stealthInfo ? rawSlug : (pathToken || queryToken);

  const { totalItems, subtotal, setIsCartOpen, tableNumber, setTableNumber, orderType, setOrderType } = useCart();

  const [shop, setShop] = useState<Shop | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isAmbienceOpen, setIsAmbienceOpen] = useState(false);
  const [showTableBookingModal, setShowTableBookingModal] = useState(false);

  // Table QR Verification State
  const [verifiedTable, setVerifiedTable] = useState<string | null>(null);
  const [tableVerificationFailed, setTableVerificationFailed] = useState(false);

  // Ambience photo carousel state & ref
  const ambienceRef = React.useRef<HTMLDivElement>(null);
  const [currentAmbienceIdx, setCurrentAmbienceIdx] = useState(0);

  const scrollAmbience = (dir: 'prev' | 'next') => {
    if (!ambienceRef.current || !shop?.ambienceImages || shop.ambienceImages.length === 0) return;
    const count = shop.ambienceImages.length;
    let nextIdx = dir === 'next' ? currentAmbienceIdx + 1 : currentAmbienceIdx - 1;
    if (nextIdx >= count) nextIdx = 0;
    if (nextIdx < 0) nextIdx = count - 1;
    setCurrentAmbienceIdx(nextIdx);

    const cardWidth = 320;
    ambienceRef.current.scrollTo({
      left: nextIdx * cardWidth,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    if (!shop?.ambienceImages || shop.ambienceImages.length <= 1) return;
    const interval = setInterval(() => {
      scrollAmbience('next');
    }, 4500);
    return () => clearInterval(interval);
  }, [shop?.ambienceImages, currentAmbienceIdx]);

  // Decode & verify table token
  useEffect(() => {
    if (!effectiveSlug) return;
    if (stealthInfo && stealthInfo.table) {
      setVerifiedTable(stealthInfo.table);
      setTableNumber(stealthInfo.table);
      setTableVerificationFailed(false);
      return;
    }
    if (activeToken) {
      const res = decodeTableToken(effectiveSlug, activeToken);
      if (res.valid && res.table) {
        setVerifiedTable(res.table);
        setTableNumber(res.table);
        setTableVerificationFailed(false);
      } else {
        setTableVerificationFailed(true);
      }
    }
  }, [effectiveSlug, activeToken, stealthInfo, setTableNumber]);

  // Record QR scan event for shop & table
  useEffect(() => {
    if (!effectiveSlug) return;
    const resolvedTable =
      verifiedTable ||
      stealthInfo?.table ||
      (pathToken ? decodeTableToken(effectiveSlug, pathToken).table : null);
    const sessionKey = `hk_scanned_${effectiveSlug}_${resolvedTable || 'counter'}`;

    // Prevent repeated scan calls in the same tab session
    if (typeof window !== 'undefined' && sessionStorage.getItem(sessionKey)) {
      return;
    }

    publicApi
      .recordQrScan(effectiveSlug, {
        tableNumber: resolvedTable || null,
        qrType: resolvedTable ? 'TABLE' : 'COUNTER',
        token: activeToken || null,
      })
      .then(() => {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem(sessionKey, String(Date.now()));
        }
      })
      .catch(() => {});
  }, [effectiveSlug, verifiedTable, stealthInfo, pathToken, activeToken]);

  useEffect(() => {
    if (!effectiveSlug) return;

    const applyMenuData = (data: any) => {
      setShop(data.shop);
      setCategories(data.categories || []);

      // Robust product extraction from either flat products array or nested category.products
      let prodsList: Product[] = [];
      if (Array.isArray(data.products) && data.products.length > 0) {
        prodsList = data.products.map((p: any) => ({
          ...p,
          price: Number(p.price),
        }));
      } else if (Array.isArray(data.categories)) {
        prodsList = data.categories.flatMap((cat: any) =>
          (cat.products || []).map((p: any) => ({
            ...p,
            categoryId: p.categoryId || cat.id,
            price: Number(p.price),
          }))
        );
      }

      setProducts(prodsList);

      // Default orderType intelligently based on shop's enabled services
      if (data.shop) {
        if (!data.shop.hasDining && data.shop.hasTakeaway !== false) {
          setOrderType('TAKEAWAY');
        } else if (data.shop.hasDining && data.shop.hasTakeaway === false) {
          setOrderType('DINE_IN');
        }
      }
    };

    // Instant Stale-While-Revalidate cache for sub-50ms load on repeat visits
    const cacheKey = `hk_menu_cache_v1_${effectiveSlug}`;
    let hasCached = false;
    if (typeof window !== 'undefined') {
      try {
        const cachedRaw = sessionStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached?.data?.shop) {
            applyMenuData(cached.data);
            setIsLoading(false);
            hasCached = true;
          }
        }
      } catch {}
    }

    if (!hasCached) {
      setIsLoading(true);
    }

    publicApi
      .getShopMenu(effectiveSlug)
      .then((data: any) => {
        applyMenuData(data);
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
          } catch {}
        }
      })
      .catch((err) => {
        if (!hasCached) {
          setErrorMessage(
            err.message || 'Unable to load shop menu. Please check the QR link.'
          );
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [effectiveSlug]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] pb-20">
        <div className="bg-white border-b border-[#E8DFC8] py-8 px-4">
          <div className="max-w-7xl mx-auto flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-stone-200 animate-pulse shrink-0" />
            <div className="space-y-2.5 flex-1">
              <div className="h-7 w-48 bg-stone-200 rounded-xl animate-pulse" />
              <div className="h-4 w-72 max-w-full bg-stone-100 rounded-lg animate-pulse" />
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 pt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="bg-white rounded-3xl border border-[#E8DFC8] overflow-hidden shadow-xs">
              <div className="aspect-[4/3] bg-stone-200 animate-pulse" />
              <div className="p-5 space-y-3">
                <div className="h-4 w-3/4 bg-stone-200 rounded-lg animate-pulse" />
                <div className="h-3 w-full bg-stone-100 rounded-lg animate-pulse" />
                <div className="h-9 w-24 bg-stone-200 rounded-xl animate-pulse ml-auto" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (errorMessage || !shop) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center bg-[#FAF7F2]">
        <div className="p-4 bg-red-100 text-red-800 rounded-full mb-4 border border-red-200">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-slate-950 font-display">Outlet Not Found or Inactive</h2>
        <p className="text-xs text-stone-600 max-w-sm mt-2">{errorMessage}</p>
        <a
          href="/"
          className="mt-6 px-6 py-3 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition"
        >
          Return to Home
        </a>
      </div>
    );
  }

  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategoryId === null || p.categoryId === selectedCategoryId;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const ambienceList = shop.ambienceImages || [];

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-32 overflow-x-hidden w-full max-w-full text-[#18181B]">
      <CartDrawer shop={shop} />

      {/* Shop Header Banner */}
      <div className="bg-white border-b border-[#E8DFC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center space-x-4 sm:space-x-5">
              {shop.logoUrl ? (
                <img
                  src={shop.logoUrl}
                  alt={shop.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl object-cover shadow-xl border-2 border-white shrink-0 ring-2 ring-red-100"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-red-700 to-rose-600 text-white flex items-center justify-center font-black text-3xl shadow-xl shadow-red-700/20 font-display shrink-0 border-2 border-white">
                  {shop.name.charAt(0)}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-4xl font-black text-slate-950 truncate font-display">
                    {shop.name}
                  </h1>
                  {shop.isQrActive !== false ? (
                    <span className="bg-emerald-100 text-emerald-900 text-[10px] sm:text-[11px] font-extrabold px-3 py-1 rounded-full border border-emerald-300 flex items-center gap-1.5 shrink-0">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-700" /> Kitchen Open
                    </span>
                  ) : (
                    <span className="bg-rose-100 text-rose-900 text-[10px] sm:text-[11px] font-extrabold px-3 py-1 rounded-full border border-rose-300 flex items-center gap-1.5 shrink-0">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-700" /> QR Ordering Paused
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-y-1.5 gap-x-4 text-xs text-stone-500 font-medium">
                  {shop.address && (
                    <span className="flex items-center gap-1.5 truncate max-w-xs sm:max-w-none">
                      <MapPin className="w-3.5 h-3.5 text-red-700 shrink-0" />
                      <span className="truncate">{shop.address}</span>
                    </span>
                  )}
                  {shop.phone && (
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-red-700 shrink-0" />
                      <span>{shop.phone}</span>
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-red-700 shrink-0" />
                    <span>Table QR {shop.isQrActive !== false ? 'Activated' : 'Paused'}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Warning banner if QR ordering is paused / below limit */}
          {shop.isQrActive === false && (
            <div className="mt-4 p-4 sm:p-5 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-start gap-3.5 text-rose-900 shadow-xs animate-in fade-in">
              <div className="p-2 bg-rose-100 text-rose-700 rounded-xl shrink-0 mt-0.5">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-black text-sm uppercase tracking-wide text-rose-950">
                  Online QR Ordering is Currently Paused
                </h3>
                <p className="text-xs text-rose-800 mt-0.5 font-medium leading-relaxed">
                  {shop.qrClosedReason || 'This outlet is currently not accepting online QR payments. Please place your order directly at the restaurant counter.'}
                </p>
              </div>
            </div>
          )}

          {/* Kitchen Ordering Paused Banner */}
          {shop.isOrderingEnabled === false && (
            <div className="mt-4 p-4 sm:p-5 bg-amber-500 text-white rounded-2xl flex items-start gap-3.5 shadow-md animate-in fade-in">
              <div className="p-2 bg-white/20 text-white rounded-xl shrink-0 mt-0.5">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-black text-sm uppercase tracking-wide">
                  Kitchen Ordering is Currently Paused
                </h3>
                <p className="text-xs text-amber-50 mt-0.5 font-medium leading-relaxed">
                  The restaurant has temporarily paused taking online orders. You can browse all dishes and prices below, but checkout is disabled until ordering resumes.
                </p>
              </div>
            </div>
          )}

          {/* Verified Table Banner */}
          {verifiedTable && (
            <div className="mt-4 p-3.5 sm:p-4 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white rounded-2xl flex items-center justify-between shadow-lg shadow-amber-600/20 border border-amber-400">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🍽️</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-black text-base tracking-tight">
                      Table #{verifiedTable}
                    </span>
                    <span className="bg-white/25 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-amber-100 border border-white/30">
                      ✓ QR Verified
                    </span>
                  </div>
                  <span className="text-[11px] text-amber-100 font-medium block">
                    Orders will be served straight to your table
                  </span>
                </div>
              </div>
              <span className="text-xs font-bold bg-white text-amber-900 px-3 py-1.5 rounded-xl shadow-xs hidden sm:inline-block">
                Dine-in Order
              </span>
            </div>
          )}

          {/* Table Verification Failed */}
          {tableVerificationFailed && (
            <div className="mt-4 p-3 bg-rose-50 border border-rose-300 rounded-2xl flex items-center gap-2.5 text-rose-900 text-xs">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>
                <strong>Unverified Table Code:</strong> The table code in your link could not be authenticated. Please scan the QR standee on your dining table.
              </span>
            </div>
          )}

          {/* Dining & BookMyShow-style Table Pre-Booking (Only when Dining is enabled) */}
          {shop.hasDining && !verifiedTable && !tableVerificationFailed && (
            <div className="mt-4 p-3.5 sm:p-4 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 border border-amber-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950 text-xs shadow-2xs">
              <div className="flex items-start sm:items-center gap-2.5">
                <span className="text-xl shrink-0">🍽️</span>
                <div>
                  <strong className="font-display text-sm block text-amber-950">
                    Dine-In Available ({shop.tableCount || 0} Tables)
                  </strong>
                  <span className="text-[11px] text-amber-800 font-medium">
                    Scan your table QR or preview live table availability and pre-book your table before arriving.
                  </span>
                </div>
              </div>
              {(shop.tableCount || 0) > 0 && (
                <button
                  type="button"
                  onClick={() => setShowTableBookingModal(true)}
                  className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Book Dining Table</span>
                </button>
              )}
            </div>
          )}

          {/* Service Mode & Payment Method Quick Badges (Dine-In / Takeaway / Instant Token vs Pay First) */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
            {(shop.hasDining || shop.hasTakeaway !== false) && (
              <div className="inline-flex items-center bg-[#FAF7F2] p-1 rounded-xl border border-[#E8DFC8] gap-1">
                {shop.hasDining && (
                  <button
                    type="button"
                    onClick={() => setOrderType('DINE_IN')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex items-center gap-1.5 ${
                      orderType === 'DINE_IN'
                        ? 'bg-red-700 text-white shadow-xs'
                        : 'text-stone-700 hover:bg-white'
                    }`}
                  >
                    <Utensils className="w-3 h-3" />
                    <span>Dine-In{tableNumber ? ` (T#${tableNumber})` : ''}</span>
                  </button>
                )}
                {shop.hasTakeaway !== false && (
                  <button
                    type="button"
                    onClick={() => setOrderType('TAKEAWAY')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex items-center gap-1.5 ${
                      orderType === 'TAKEAWAY' || !shop.hasDining
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-stone-700 hover:bg-white'
                    }`}
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>Food Takeaway</span>
                  </button>
                )}
              </div>
            )}

            <span className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-stone-100 text-stone-700 border border-stone-200">
              {shop.requireOnlinePayment !== false
                ? '💳 Pay Online → Token Issued'
                : '🎟️ Instant Token → Pay at Counter'}
            </span>
          </div>
        </div>
      </div>

      {/* Restaurant Ambition & Ambience Showcase */}
      {(shop.description || (shop.ambienceImages && shop.ambienceImages.length > 0)) && (
        <div className="bg-[#F5EFE6] border-b border-[#E8DFC8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-red-100 text-red-700">
                  <Sparkles className="w-4 h-4" />
                </span>
                <h2 className="text-sm sm:text-base font-black text-slate-900 font-display uppercase tracking-wide">
                  Dining Ambience &amp; Culinary Ambition
                </h2>
                {shop.ambienceImages && shop.ambienceImages.length > 0 && (
                  <span className="text-[11px] font-bold text-red-800 bg-red-100 px-2.5 py-0.5 rounded-full">
                    {shop.ambienceImages.length} Photos
                  </span>
                )}
              </div>

              {shop.description && (
                <button
                  onClick={() => setIsAmbienceOpen((prev) => !prev)}
                  className="text-xs font-bold text-red-700 hover:text-red-900 flex items-center gap-1 self-start md:self-auto cursor-pointer"
                >
                  <span>{isAmbienceOpen ? 'Hide Restaurant Story' : 'Read Our Culinary Story'}</span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform ${isAmbienceOpen ? 'rotate-90' : ''}`}
                  />
                </button>
              )}
            </div>

            {/* Expandable / Featured Culinary Philosophy Story */}
            {shop.description && (isAmbienceOpen || (!shop.ambienceImages || shop.ambienceImages.length === 0)) && (
              <div className="mb-4 p-4 sm:p-5 bg-white rounded-2xl border border-[#E8DFC8] shadow-xs relative overflow-hidden animate-in fade-in duration-200">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-red-50 text-red-700 shrink-0">
                    <Quote className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <p className="text-xs sm:text-sm text-stone-700 font-medium leading-relaxed italic">
                      &ldquo;{shop.description}&rdquo;
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] font-black text-slate-900">
                        — {shop.name} Culinary &amp; Hospitality Team
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Ambience Photos Carousel - Classic Gallery Row */}
            {ambienceList.length > 0 && (
              <div className="relative group/carousel pt-1">
                {/* Carousel Top Navigation Bar */}
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs text-stone-500 font-medium flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Swipe or click arrows to explore our dining space</span>
                  </div>

                  {ambienceList.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => scrollAmbience('prev')}
                        className="p-2 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-[#E8DFC8] shadow-xs transition cursor-pointer flex items-center justify-center hover:scale-105 active:scale-95"
                        title="Previous photo"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollAmbience('next')}
                        className="p-2 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-[#E8DFC8] shadow-xs transition cursor-pointer flex items-center justify-center hover:scale-105 active:scale-95"
                        title="Next photo"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Sliding Track */}
                <div
                  ref={ambienceRef}
                  className="flex gap-4 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory scroll-smooth"
                >
                  {ambienceList.map((imgUrl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLightboxImage(imgUrl)}
                      className="relative group shrink-0 w-60 sm:w-72 md:w-80 h-36 sm:h-44 md:h-48 rounded-2xl overflow-hidden border-2 border-white shadow-xs hover:shadow-md transition snap-start cursor-pointer focus:outline-hidden"
                    >
                      <img
                        src={imgUrl}
                        alt={`Ambience ${i + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition duration-200 flex items-end justify-between p-3">
                        <span className="text-[11px] font-bold text-white bg-black/50 px-2.5 py-1 rounded-md backdrop-blur-xs flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                          <span>Photo #{i + 1}</span>
                        </span>
                        <span className="text-[10px] text-white/90 font-medium">Click to view</span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Dot Indicators */}
                {ambienceList.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5 pt-3">
                    {ambienceList.map((_, dotIdx) => (
                      <button
                        key={dotIdx}
                        type="button"
                        onClick={() => {
                          setCurrentAmbienceIdx(dotIdx);
                          if (ambienceRef.current) {
                            const cardWidth = 320;
                            ambienceRef.current.scrollTo({
                              left: dotIdx * cardWidth,
                              behavior: 'smooth',
                            });
                          }
                        }}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          currentAmbienceIdx === dotIdx
                            ? 'w-6 bg-red-700'
                            : 'w-2 bg-stone-300 hover:bg-stone-400'
                        }`}
                        title={`Go to slide ${dotIdx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter Bar & Search */}
      <div className="sticky top-20 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E8DFC8] py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto pb-1.5 sm:pb-0 scrollbar-none">
            <button
              onClick={() => setSelectedCategoryId(null)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition whitespace-nowrap cursor-pointer shrink-0 font-display ${
                selectedCategoryId === null
                  ? 'bg-red-700 text-white shadow-md shadow-red-700/25'
                  : 'bg-white text-stone-700 hover:bg-stone-50 border border-[#E8DFC8]'
              }`}
            >
              All Items ({products.length})
            </button>
            {categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition whitespace-nowrap cursor-pointer shrink-0 font-display ${
                    selectedCategoryId === cat.id
                      ? 'bg-red-700 text-white shadow-md shadow-red-700/25'
                      : 'bg-white text-stone-700 hover:bg-stone-50 border border-[#E8DFC8]'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, burgers, juice..."
              className="w-full text-xs pl-9 pr-4 py-2.5 bg-white border border-[#E8DFC8] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-red-700"
            />
          </div>
        </div>
      </div>

      {/* Product Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-[#E8DFC8] p-8 shadow-xs">
            <Store className="w-14 h-14 text-stone-300 mx-auto mb-3" />
            <h3 className="text-lg font-black text-slate-900 font-display">No Dishes Found</h3>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
              {searchQuery
                ? `No dishes matched "${searchQuery}". Try a different keyword.`
                : 'No dishes currently listed in this category.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-7">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                shopId={shop.id}
                shopSlug={shop.slug}
                isQrActive={shop.isQrActive !== false && shop.isOrderingEnabled !== false}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sticky Floating Cart Indicator for Mobile / Quick Access */}
      {totalItems > 0 && (
        <div className="fixed bottom-6 inset-x-4 max-w-md mx-auto z-40">
          <button
            onClick={() => setIsCartOpen(true)}
            className={`w-full py-4 px-6 rounded-2xl shadow-2xl flex items-center justify-between border-2 border-white transform active:scale-98 transition cursor-pointer ${
              shop.isQrActive !== false && shop.isOrderingEnabled !== false
                ? 'bg-red-700 hover:bg-red-800 text-white shadow-red-900/40'
                : 'bg-stone-800 text-stone-200 shadow-stone-900/40'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-bold text-xs font-display">
                {totalItems}
              </div>
              <div className="text-left">
                <p className="text-xs uppercase font-black tracking-wider text-red-100">Your Tray</p>
                <p className="text-sm font-black font-display leading-tight">₹{subtotal.toFixed(2)}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-xs font-black uppercase tracking-wider">
              <span>{shop.isQrActive !== false && shop.isOrderingEnabled !== false ? 'View Cart & Checkout' : 'View Tray (Ordering Paused)'}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* BookMyShow-style Table Pre-Booking Modal (Only for Dining) */}
      {shop.hasDining && (shop.tableCount || 0) > 0 && (
        <TableBookingModal
          shop={shop}
          isOpen={showTableBookingModal}
          onClose={() => setShowTableBookingModal(false)}
          onBooked={(booking) => {
            setTableNumber(String(booking.tableNumber));
            setOrderType('DINE_IN');
          }}
        />
      )}

      {/* Ambience Full-screen Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute -top-12 right-0 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
              title="Close image"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightboxImage}
              alt="Ambience full preview"
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/20"
            />
            <p className="text-stone-300 text-xs font-medium mt-3">
              {shop.name} • Dining Ambience &amp; Interior Atmosphere
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
