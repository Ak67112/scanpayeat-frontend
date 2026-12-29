'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { publicApi } from '../../../lib/api';
import { Shop, Category, Product, Coupon, Branch, PackingSettings } from '../../../types';
import ProductCard from '../../../components/shop/ProductCard';
import CartDrawer from '../../../components/shop/CartDrawer';
import TableBookingModal from '../../../components/shop/TableBookingModal';
import CustomizationSheet from '../../../components/shop/CustomizationSheet';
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
  Star,
  Plus,
  Minus,
  Info,
  Tag,
  Copy,
  Check,
} from 'lucide-react';

export default function ShopMenuPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawSlug = (params?.slug as string) || '';
  const pathToken = params?.token as string | undefined;

  const queryToken = searchParams
    ? searchParams.get('t') || searchParams.get('token') || searchParams.get('table')
    : null;
  const entryMode = searchParams ? searchParams.get('mode') : null;
  const highlightProductId = searchParams ? Number(searchParams.get('highlight')) || null : null;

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

  const {
    totalItems,
    subtotal,
    setIsCartOpen,
    tableNumber,
    tableShopSlug,
    setTableNumber,
    orderType,
    setOrderType,
    addToCart,
    updateQuantity,
    getItemQuantity,
  } = useCart();

  const [shop, setShop] = useState<Shop | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [copiedCouponCode, setCopiedCouponCode] = useState<string | null>(null);
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG'>('ALL');

  useEffect(() => {
    const openAbout = () => setIsAmbienceOpen(true);
    window.addEventListener('hk_open_shop_about', openAbout);
    return () => window.removeEventListener('hk_open_shop_about', openAbout);
  }, []);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isAmbienceOpen, setIsAmbienceOpen] = useState(false);
  const [showTableBookingModal, setShowTableBookingModal] = useState(false);
  const [showModeChoiceModal, setShowModeChoiceModal] = useState(false);
  const [hasPromptedMode, setHasPromptedMode] = useState(false);
  const [isMenuPopupOpen, setIsMenuPopupOpen] = useState(false);
  const [pickingTableInModal, setPickingTableInModal] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [activeBranchName, setActiveBranchName] = useState<string | null>(null);
  const [packingSettings, setPackingSettings] = useState<PackingSettings | null>(null);
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);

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

  // Decode & verify table token (and clear stale tableNumber from other shops)
  useEffect(() => {
    if (!effectiveSlug) return;
    if (stealthInfo && stealthInfo.table) {
      setVerifiedTable(stealthInfo.table);
      setTableNumber(stealthInfo.table, effectiveSlug);
      setOrderType('DINE_IN');
      setTableVerificationFailed(false);
      return;
    }
    if (activeToken) {
      const res = decodeTableToken(effectiveSlug, activeToken);
      if (res.valid && res.table) {
        setVerifiedTable(res.table);
        setTableNumber(res.table, effectiveSlug);
        setOrderType('DINE_IN');
        setTableVerificationFailed(false);
      } else {
        setTableVerificationFailed(true);
      }
      return;
    }
    // No QR token on this visit: clear tableNumber if it belonged to a different shop
    if (tableNumber && tableShopSlug && tableShopSlug !== effectiveSlug) {
      setTableNumber(null, null);
    }
  }, [effectiveSlug, activeToken, stealthInfo, setTableNumber, tableNumber, tableShopSlug]);

  // Record QR scan event for shop & table
  useEffect(() => {
    if (!effectiveSlug) return;
    const resolvedTable =
      verifiedTable ||
      stealthInfo?.table ||
      (pathToken ? decodeTableToken(effectiveSlug, pathToken).table : null);
    // Skip recording scan when owner opens a preview/test link
    if (searchParams?.get('preview') === '1') {
      return;
    }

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
      if (Array.isArray(data.branches)) {
        setBranches(data.branches);
      }
      if (data.activeBranch) {
        setSelectedBranchId(data.activeBranch.id);
        setActiveBranchName(data.activeBranch.name);
      }
      if (data.packingSettings) {
        setPackingSettings(data.packingSettings);
      }

      if (highlightProductId) {
        setTimeout(() => {
          const el = document.getElementById(`product-card-${highlightProductId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 150);
      }

      // Default orderType intelligently based on entryMode, table QR, or shop's enabled services
      if (data.shop) {
        if (entryMode === 'pickup') {
          setOrderType('TAKEAWAY');
        } else if (entryMode === 'book-table' && data.shop.hasDining) {
          setOrderType('DINE_IN');
          setShowTableBookingModal(true);
        } else if (!data.shop.hasDining && data.shop.hasTakeaway !== false) {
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
      .getShopCoupons(effectiveSlug)
      .then((res) => {
        setCoupons(res?.coupons || []);
      })
      .catch(() => setCoupons([]));

    publicApi
      .getShopMenu(effectiveSlug, selectedBranchId)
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
  }, [effectiveSlug, selectedBranchId]);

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

  const isNonVegProduct = (p: Product) => {
    const text = `${p.name} ${p.description || ''}`.toLowerCase();
    if (/\bpure veg\b|\bveg\b/.test(text) && !/\bnon[- ]?veg\b/.test(text)) {
      return false;
    }
    return /\b(chicken|mutton|egg|fish|prawn|prawns|beef|pork|crab|lamb|duck|bacon|pepperoni|keema|non[- ]?veg|tandoori chicken|chicken biryani|eggless\s*=\s*false)\b/.test(
      text
    );
  };

  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategoryId === null || p.categoryId === selectedCategoryId;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesDiet = dietFilter === 'VEG' ? !isNonVegProduct(p) : true;
    return matchesCategory && matchesSearch && matchesDiet;
  });

  const ambienceList = shop.ambienceImages || [];

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-32 overflow-x-clip w-full max-w-full text-[#18181B]">
      <CartDrawer shop={shop} packingSettings={packingSettings} />

      {/* Minimal Borderless Outlet Strip (No boxy card — Logo & Name are in the Sticky Header) */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 font-medium min-w-0">
            {(shop.averageRating ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 bg-emerald-700 text-white text-[11px] font-extrabold px-2 py-0.5 rounded-lg">
                <Star className="w-3 h-3 fill-current" />
                <span>{shop.averageRating}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-stone-800 font-bold">
              <Clock className="w-3.5 h-3.5 text-emerald-700" />
              <span>{shop.defaultPrepMinutes || 15} mins</span>
            </span>
            {shop.address && (
              <span className="inline-flex items-center gap-1 truncate max-w-[200px] sm:max-w-md text-stone-500">
                <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span className="truncate">{shop.address}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(shop.hasDining || shop.hasTakeaway !== false) && (
              <div className="inline-flex items-center bg-white/80 p-0.5 rounded-full border border-[#E8DFC8] gap-0.5">
                {shop.hasDining && (
                  <button
                    type="button"
                    onClick={() => setOrderType('DINE_IN')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer flex items-center gap-1 ${
                      orderType === 'DINE_IN'
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Utensils className="w-3 h-3" />
                    <span>Dine-In{tableNumber ? ` #${tableNumber}` : ''}</span>
                  </button>
                )}
                {shop.hasTakeaway !== false && (
                  <button
                    type="button"
                    onClick={() => setOrderType('TAKEAWAY')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer flex items-center gap-1 ${
                      orderType === 'TAKEAWAY' || !shop.hasDining
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>Pickup</span>
                  </button>
                )}
              </div>
            )}

            {shop.hasDining && (shop.tableCount || 0) > 0 && !verifiedTable && (
              <button
                type="button"
                onClick={() => setShowTableBookingModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold transition cursor-pointer"
              >
                <Calendar className="w-3 h-3" />
                <span>Book Table</span>
              </button>
            )}
          </div>
        </div>

        {branches.length > 1 && (
          <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 shrink-0">
              Branch:
            </span>
            {branches.map((br) => (
              <button
                key={br.id}
                type="button"
                onClick={() => setSelectedBranchId(br.id)}
                className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                  selectedBranchId === br.id
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-stone-700 border-[#E8DFC8] hover:border-emerald-400'
                }`}
              >
                {br.name}
              </button>
            ))}
          </div>
        )}
        {shop.isQrActive === false && (
          <div className="mt-2.5 p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{shop.qrClosedReason || 'Online ordering is currently paused.'}</span>
          </div>
        )}
        {shop.isOrderingEnabled === false && (
          <div className="mt-2.5 p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Kitchen ordering is temporarily paused. You can browse the menu below.</span>
          </div>
        )}
        {tableVerificationFailed && (
          <div className="mt-2.5 p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>Unverified table code. Please scan the QR standee on your table.</span>
          </div>
        )}
      </div>

      {/* Clean Swiggy-Style Search Bar + Single Veg Mode Switch */}
      <div className="bg-[#FAF7F2] pt-3 pb-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${shop.name}...`}
              className="w-full text-xs sm:text-sm font-medium pl-9 pr-9 py-2.5 sm:py-3 bg-white border border-[#E8DFC8] rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-emerald-700 shadow-2xs transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Single Sleek Veg Mode Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={dietFilter === 'VEG'}
            onClick={() => setDietFilter((prev) => (prev === 'VEG' ? 'ALL' : 'VEG'))}
            className={`shrink-0 inline-flex items-center gap-2 px-3 py-2.5 sm:py-3 rounded-2xl border transition cursor-pointer shadow-2xs ${
              dietFilter === 'VEG'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : 'bg-white border-[#E8DFC8] text-stone-700 hover:bg-stone-50'
            }`}
          >
            <span className="w-3.5 h-3.5 rounded-sm border-2 border-emerald-600 flex items-center justify-center shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            </span>
            <span className="text-xs font-extrabold whitespace-nowrap">Veg</span>
            <span
              className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                dietFilter === 'VEG' ? 'bg-emerald-600 justify-end' : 'bg-stone-300 justify-start'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
            </span>
          </button>
        </div>
      </div>

      {/* Popeyes / Toing-Style Visual Category Strip + Top Picks Grid */}
      {!searchQuery.trim() && categories.length > 0 && products.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
          {/* Category Strip Header + Borderless Visual Category Strip */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base sm:text-lg font-black text-stone-900 font-display flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-emerald-700" />
                <span>Explore Menu</span>
              </h2>
              <span className="text-xs font-bold text-emerald-700">Tap to jump</span>
            </div>

            <div className="flex items-start gap-4 overflow-x-auto py-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
            {categories.map((cat) => {
              const catItems = products.filter((p) => p.categoryId === cat.id);
              if (catItems.length === 0) return null;
              const minPrice = Math.min(...catItems.map((p) => Number(p.price)));
              const thumb =
                catItems.find((p) => p.imageUrl)?.imageUrl ||
                'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300';
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`cat-section-${cat.id}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="shrink-0 w-20 sm:w-24 flex flex-col items-center text-center cursor-pointer group"
                >
                  <div className="relative flex flex-col items-center">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-white shadow-sm ring-1 ring-black/5">
                      <img
                        src={thumb}
                        alt={cat.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <span className="-mt-2.5 relative z-10 bg-emerald-700 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs border border-white">
                      FROM ₹{minPrice.toFixed(0)}
                    </span>
                  </div>
                  <span className="mt-1.5 text-[11px] font-bold text-stone-800 line-clamp-2 leading-tight px-0.5">
                    {cat.name}
                  </span>
                </button>
              );
            })}
            </div>
          </div>

          {/* Offers & Deals (if merchant has active coupons) — otherwise Quick Picks */}
          {coupons.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base sm:text-lg font-black text-stone-900 font-display flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-emerald-700" />
                  <span>Offers for You</span>
                </h2>
                <span className="text-xs font-bold text-emerald-700">Tap to copy</span>
              </div>

              <div className="flex items-stretch gap-3 overflow-x-auto py-1 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
                {coupons.map((coupon) => {
                  const isPercent = coupon.discountType === 'PERCENT';
                  const discountLabel = isPercent
                    ? `${Number(coupon.discountValue)}% OFF`
                    : `₹${Number(coupon.discountValue)} OFF`;
                  const isCopied = copiedCouponCode === coupon.code;

                  return (
                    <button
                      key={coupon.id}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(coupon.code).catch(() => {});
                        setCopiedCouponCode(coupon.code);
                        setTimeout(() => setCopiedCouponCode(null), 2000);
                      }}
                      className="shrink-0 w-60 sm:w-64 bg-white rounded-2xl border border-[#E8DFC8] p-3.5 text-left shadow-2xs hover:border-emerald-500 transition flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-black text-emerald-700 font-display">
                          {discountLabel}
                        </div>
                        <div className="text-[11px] font-semibold text-stone-500 truncate mt-0.5">
                          {Number(coupon.minOrderAmount || 0) > 0
                            ? `Min order ₹${Number(coupon.minOrderAmount)}`
                            : 'No minimum order'}
                          {coupon.maxDiscount ? ` • Up to ₹${Number(coupon.maxDiscount)}` : ''}
                        </div>
                        <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-900 border border-emerald-200 px-2.5 py-0.5 rounded-lg text-[11px] font-black tracking-wider">
                          <span>{coupon.code}</span>
                          {isCopied ? (
                            <Check className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3 text-emerald-700" />
                          )}
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <Tag className="w-5 h-5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base sm:text-lg font-black text-stone-900 font-display flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-emerald-700" />
                  <span>Quick Picks</span>
                </h2>
                <span className="text-xs font-bold text-emerald-700">Tap + to add</span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-x-3 gap-y-5">
                {products.slice(0, 6).map((prod) => {
                  const qty = getItemQuantity(prod.id);
                  const canOrder = shop.isQrActive !== false && shop.isOrderingEnabled !== false && prod.isAvailable;
                  return (
                    <div key={prod.id} className="flex flex-col">
                      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-white shadow-sm ring-1 ring-black/5">
                        <img
                          src={
                            prod.imageUrl ||
                            'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300'
                          }
                          alt={prod.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        {canOrder && (
                          <div className="absolute bottom-1.5 right-1.5">
                            {qty > 0 ? (
                              <div className="flex items-center bg-emerald-700 text-white rounded-full px-2 py-0.5 shadow-md text-[11px] font-black gap-1.5 border border-white/40">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(prod.id, qty - 1)}
                                  className="cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span>{qty}</span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(prod.id, qty + 1)}
                                  className="cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(prod, shop.id, shop.slug)}
                                className="w-8 h-8 rounded-full bg-white text-emerald-700 border border-emerald-600/40 shadow-md flex items-center justify-center hover:bg-emerald-50 cursor-pointer active:scale-95 transition"
                                aria-label={`Add ${prod.name}`}
                              >
                                <Plus className="w-4 h-4 stroke-[2.5]" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="mt-2 px-0.5">
                        <div className="text-xs font-black text-stone-900 leading-none">
                          ₹{Number(prod.price).toFixed(0)}
                        </div>
                        <p className="text-[11px] font-semibold text-stone-700 line-clamp-2 mt-1 leading-snug">
                          {prod.name}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Swiggy-Style Grouped Product List */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-28">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-stone-200 p-8 shadow-xs">
            <Store className="w-14 h-14 text-stone-300 mx-auto mb-3" />
            <h3 className="text-lg font-black text-slate-900 font-display">
              {products.length === 0 ? 'Menu Coming Soon' : 'No Dishes Found'}
            </h3>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
              {products.length === 0
                ? 'This restaurant is currently setting up its menu. Please check back shortly or contact the counter.'
                : searchQuery
                ? `No dishes matched "${searchQuery}". Try a different keyword.`
                : 'No dishes currently listed in this category.'}
            </p>
          </div>
        ) : selectedCategoryId === null && !searchQuery.trim() && categories.length > 0 ? (
          <div className="space-y-8">
            {categories.map((cat) => {
              const catProducts = filteredProducts.filter((p) => p.categoryId === cat.id);
              if (catProducts.length === 0) return null;
              return (
                <section
                  key={cat.id}
                  id={`cat-section-${cat.id}`}
                  className="scroll-mt-36 space-y-3.5"
                >
                  <div className="flex items-center justify-between border-b border-[#E8DFC8] pb-2">
                    <h2 className="text-base sm:text-lg font-black text-stone-900 font-display">
                      {cat.name} ({catProducts.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {catProducts.map((product) => (
                      <div
                        key={product.id}
                        id={`product-card-${product.id}`}
                        className={
                          highlightProductId === product.id
                            ? 'ring-2 ring-emerald-600 rounded-2xl transition'
                            : ''
                        }
                      >
                        <ProductCard
                          product={product}
                          shopId={shop.id}
                          shopSlug={shop.slug}
                          branchId={selectedBranchId}
                          branchName={activeBranchName}
                          isQrActive={shop.isQrActive !== false && shop.isOrderingEnabled !== false}
                          onCustomize={(p) => setCustomizingProduct(p)}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                shopId={shop.id}
                shopSlug={shop.slug}
                branchId={selectedBranchId}
                branchName={activeBranchName}
                isQrActive={shop.isQrActive !== false && shop.isOrderingEnabled !== false}
                onCustomize={(p) => setCustomizingProduct(p)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Swiggy-Style Floating Dark MENU Button + Centered Dark Category Popover */}
      {categories.length > 0 && (
        <>
          {isMenuPopupOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px]"
              onClick={() => setIsMenuPopupOpen(false)}
            >
              <div
                className={`fixed left-1/2 -translate-x-1/2 ${
                  totalItems > 0 ? 'bottom-40 md:bottom-24' : 'bottom-36 md:bottom-24'
                } w-[calc(100vw-2rem)] max-w-[420px] bg-[#05070B] text-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 py-3 px-2 max-h-[60vh] overflow-y-auto z-50`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="space-y-0.5">
                  {categories.map((cat) => {
                    const count = products.filter((p) => p.categoryId === cat.id).length;
                    if (count === 0) return null;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategoryId(null);
                          setSearchQuery('');
                          setIsMenuPopupOpen(false);
                          setTimeout(() => {
                            const el = document.getElementById(`cat-section-${cat.id}`);
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                          }, 50);
                        }}
                        className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-white/10 rounded-2xl transition cursor-pointer"
                      >
                        <span className="text-sm font-medium text-white/95">{cat.name}</span>
                        <span className="text-sm font-semibold text-stone-400">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsMenuPopupOpen((prev) => !prev)}
            className={`fixed right-4 md:right-8 z-40 ${
              totalItems > 0 ? 'bottom-36 md:bottom-24' : 'bottom-20 md:bottom-8'
            } w-15 h-15 rounded-2xl bg-gradient-to-b from-[#2A2D36] to-[#121418] hover:from-[#323640] hover:to-[#181A20] text-white shadow-[0_10px_28px_rgba(0,0,0,0.45)] border border-white/15 flex flex-col items-center justify-center gap-1 transition transform active:scale-95 cursor-pointer`}
            aria-label="Open Menu Categories"
          >
            <span className="text-[9px] font-black tracking-[0.18em] uppercase text-white/90 leading-none">
              MENU
            </span>
            <span className="w-7 h-7 rounded-full bg-white/15 border border-white/20 flex items-center justify-center">
              <Utensils className="w-3.5 h-3.5 text-white" />
            </span>
          </button>
        </>
      )}

      {/* Sticky Floating Cart Indicator (positioned cleanly above MobileBottomNav) */}
      {totalItems > 0 && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-4 max-w-md mx-auto z-40">
          <button
            onClick={() => setIsCartOpen(true)}
            className={`w-full py-3.5 px-5 rounded-2xl shadow-2xl flex items-center justify-between border border-white/20 transform active:scale-98 transition cursor-pointer ${
              shop.isQrActive !== false && shop.isOrderingEnabled !== false
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-900/30'
                : 'bg-stone-800 text-stone-200 shadow-stone-900/40'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className="text-left">
                <p className="text-[11px] uppercase font-extrabold tracking-wider text-emerald-100">
                  {totalItems} {totalItems === 1 ? 'Item' : 'Items'} Added
                </p>
                <p className="text-base font-black font-display leading-tight">₹{subtotal.toFixed(0)}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-xs font-black uppercase tracking-wider bg-white/15 px-3.5 py-2 rounded-xl">
              <span>{shop.isQrActive !== false && shop.isOrderingEnabled !== false ? 'View Cart' : 'Paused'}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* In-Store / Direct Entry Dine-In vs Takeaway Choice Modal */}
      {showModeChoiceModal && shop && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  Welcome to {shop.name}
                </span>
                <h3 className="text-xl font-black text-stone-900 font-display mt-0.5">
                  How would you like to order?
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Est. prep time: ~{shop.defaultPrepMinutes || 15} mins
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModeChoiceModal(false)}
                className="p-2 rounded-full bg-stone-100 text-stone-500 hover:bg-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {pickingTableInModal && (shop.tableCount || 0) > 0 ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-stone-800">
                      Select Your Table Number
                    </span>
                    <button
                      type="button"
                      onClick={() => setPickingTableInModal(false)}
                      className="text-xs font-bold text-stone-500 hover:text-stone-800 cursor-pointer"
                    >
                      ← Back
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto py-1">
                    {Array.from({ length: shop.tableCount || 0 }, (_, idx) => String(idx + 1)).map(
                      (tNum) => (
                        <button
                          key={tNum}
                          type="button"
                          onClick={() => {
                            setTableNumber(tNum);
                            setOrderType('DINE_IN');
                            setPickingTableInModal(false);
                            setShowModeChoiceModal(false);
                          }}
                          className={`py-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                            tableNumber === tNum
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-stone-50 hover:bg-emerald-50 text-stone-800 border-stone-200'
                          }`}
                        >
                          T#{tNum}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderType('DINE_IN');
                      if ((shop.tableCount || 0) > 0 && !tableNumber) {
                        setPickingTableInModal(true);
                      } else {
                        setShowModeChoiceModal(false);
                      }
                    }}
                    className="w-full p-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 text-left flex items-center justify-between transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <Utensils className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-extrabold text-stone-900 text-sm">Dine-In at Table</div>
                        <div className="text-xs text-stone-600">
                          Order from your table &amp; pay after you finish
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-emerald-700" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOrderType('TAKEAWAY');
                      setShowModeChoiceModal(false);
                    }}
                    className="w-full p-4 rounded-2xl border-2 border-stone-200 bg-stone-50 hover:bg-stone-100 text-left flex items-center justify-between transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-stone-900 text-white flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-extrabold text-stone-900 text-sm">Takeaway / Pickup</div>
                        <div className="text-xs text-stone-600">
                          Pay online or in hand &amp; collect when ready
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-stone-700" />
                  </button>

                  {(shop.tableCount || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowModeChoiceModal(false);
                        setShowTableBookingModal(true);
                      }}
                      className="w-full py-2.5 text-center text-xs font-extrabold text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      Coming later? Book a table in advance →
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BookMyShow-style Table Pre-Booking Modal (Only for Dining) */}
      {shop.hasDining && (shop.tableCount || 0) > 0 && (
        <TableBookingModal
          shop={shop}
          branchId={selectedBranchId}
          branchName={activeBranchName}
          isOpen={showTableBookingModal}
          onClose={() => setShowTableBookingModal(false)}
          onBooked={(booking) => {
            setTableNumber(String(booking.tableNumber));
            setOrderType('DINE_IN');
          }}
        />
      )}

      {/* Customization Bottom Sheet */}
      <CustomizationSheet
        product={customizingProduct}
        isOpen={Boolean(customizingProduct)}
        onClose={() => setCustomizingProduct(null)}
        onConfirm={(prod, selectedOptions, itemNotes, qty) => {
          addToCart(
            prod,
            shop.id,
            shop.slug,
            selectedOptions,
            itemNotes || null,
            qty,
            selectedBranchId,
            activeBranchName
          );
        }}
      />

      {/* Photos & Story Modal (keeps menu clean on load) */}
      {isAmbienceOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsAmbienceOpen(false)}
        >
          <div
            className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 max-h-[85vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-stone-900 font-display">{shop.name}</h3>
              <button
                type="button"
                onClick={() => setIsAmbienceOpen(false)}
                className="p-2 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {shop.description && (
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{shop.description}</p>
            )}
            {ambienceList.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {ambienceList.map((imgUrl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setLightboxImage(imgUrl)}
                    className="rounded-2xl overflow-hidden aspect-4/3 border border-stone-200 cursor-pointer"
                  >
                    <img src={imgUrl} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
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
