'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Search,
  Star,
  Clock,
  Utensils,
  ShoppingBag,
  ArrowRight,
  Calendar,
  QrCode,
  ShieldCheck,
  X,
  Store,
  ChevronRight,
  Flame,
  UtensilsCrossed,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { Shop } from '../types';
import CartDrawer from '../components/shop/CartDrawer';

export default function HomePage() {
  const router = useRouter();
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchResults, setSearchResults] = useState<{ shops: Shop[]; dishes: any[] } | null>(null);
  const [isSearchingCatalog, setIsSearchingCatalog] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'DINING' | 'PICKUP'>('ALL');
  const searchContainerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setIsSearchingCatalog(false);
      return;
    }
    setIsSearchingCatalog(true);
    const timer = setTimeout(() => {
      publicApi
        .searchCatalog(q)
        .then((res) => {
          setSearchResults({
            shops: res?.shops || [],
            dishes: res?.dishes || [],
          });
        })
        .catch(() => {
          setSearchResults({
            shops: filteredShops,
            dishes: [],
          });
        })
        .finally(() => {
          setIsSearchingCatalog(false);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchFocused(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Smart Entry Choice Modal when clicking a hotel with table booking enabled
  const [selectedShopForIntent, setSelectedShopForIntent] = useState<Shop | null>(null);

  useEffect(() => {
    setIsLoading(true);
    publicApi
      .listShops()
      .then((res) => {
        if (res?.shops && res.shops.length > 0) {
          setShops(res.shops);
          return;
        }
        throw new Error('Empty shops list');
      })
      .catch(async () => {
        // Fallback when backend /api/public/shops is not yet deployed on production API
        const slugs = ['zorro', 'noshtacafe'];
        const results = await Promise.allSettled(
          slugs.map((slug) => publicApi.getShopBySlug(slug))
        );
        const loadedShops: Shop[] = [];
        for (const r of results) {
          if (r.status === 'fulfilled' && r.value?.shop) {
            loadedShops.push(r.value.shop);
          }
        }
        setShops(loadedShops);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const filteredShops = useMemo(() => {
    return shops.filter((shop) => {
      if (activeFilter === 'DINING' && !(shop.hasDining && (shop.tableCount || 0) > 0)) return false;
      if (activeFilter === 'PICKUP' && shop.hasTakeaway === false) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          shop.name.toLowerCase().includes(q) ||
          (shop.description || '').toLowerCase().includes(q) ||
          (shop.address || '').toLowerCase().includes(q) ||
          (shop.district || '').toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      return true;
    });
  }, [shops, activeFilter, searchQuery]);

  const handleHotelClick = (shop: Shop) => {
    router.push(`/shop/${shop.slug}`);
  };

  const scrollToHotels = (filter: 'ALL' | 'DINING' | 'PICKUP') => {
    setActiveFilter(filter);
    const el = document.getElementById('hotels-list');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-[#FAF7F2] min-h-screen text-[#18181B]">
      <CartDrawer />

      {/* ================= HOTELKADA EMERALD HERO (SWIGGY LAYOUT) ================= */}
      <section className="relative bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white pt-24 pb-12 sm:pt-28 sm:pb-16">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-amber-300/15 blur-3xl" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-9">
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs border border-white/25 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
              <span>Zero Extra App Fees • Direct Hotel Prices</span>
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.12] font-display">
              Order ahead, skip the wait.
              <br className="hidden sm:block" /> Dine-in or pick up fresh!
            </h1>
            <p className="text-white/90 text-xs sm:text-base font-medium mt-2.5 max-w-xl mx-auto">
              Pre-order before you reach, book your table in seconds, or scan at your table and pay only after you finish.
            </p>
          </div>

          {/* Single Clean Search Bar with Live Dropdown Popup */}
          <div ref={searchContainerRef} className="relative max-w-2xl mx-auto mb-7 sm:mb-9 z-30">
            <div className="bg-white rounded-2xl flex items-center px-4 py-3.5 shadow-lg shadow-black/10">
              <Search className="w-5 h-5 text-emerald-700 shrink-0 mr-3" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchFocused(true);
                }}
                placeholder="Search for hotel, cafe, biryani, cake..."
                className="w-full text-sm font-semibold text-stone-800 placeholder:text-stone-400 focus:outline-none bg-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsSearchFocused(false);
                  }}
                  className="text-stone-400 hover:text-stone-600 ml-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Live Combined Dishes + Hotels Search Results Popup */}
            {isSearchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white text-stone-900 rounded-2xl shadow-2xl border border-stone-200 overflow-hidden max-h-96 overflow-y-auto z-50">
                {isSearchingCatalog ? (
                  <div className="p-5 text-center text-xs font-bold text-stone-500">
                    Searching dishes &amp; hotels...
                  </div>
                ) : (searchResults?.dishes?.length || 0) === 0 &&
                  (searchResults?.shops?.length || filteredShops.length) === 0 ? (
                  <div className="p-5 text-center space-y-2">
                    <p className="text-sm font-bold text-stone-800">
                      No dishes or hotels matched &ldquo;{searchQuery}&rdquo;
                    </p>
                    <p className="text-xs text-stone-500">
                      Try searching for a dish (e.g. Tiramisu) or a hotel name.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setIsSearchFocused(false);
                      }}
                      className="mt-1 px-4 py-1.5 bg-emerald-700 text-white text-xs font-extrabold rounded-full cursor-pointer"
                    >
                      Clear Search
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {/* Section 1: Matching Dishes */}
                    {searchResults?.dishes && searchResults.dishes.length > 0 && (
                      <div>
                        <div className="px-4 py-2 bg-stone-50 text-[10px] font-black uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                          <UtensilsCrossed className="w-3 h-3 text-emerald-700" />
                          <span>Dishes ({searchResults.dishes.length})</span>
                        </div>
                        {searchResults.dishes.map((dish: any) => (
                          <button
                            key={dish.id}
                            type="button"
                            onClick={() => {
                              setIsSearchFocused(false);
                              router.push(`/shop/${dish.shop.slug}?highlight=${dish.id}`);
                            }}
                            className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-emerald-50/60 transition text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={
                                  dish.imageUrl ||
                                  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'
                                }
                                alt={dish.name}
                                className="w-11 h-11 rounded-xl object-cover border border-stone-200 shrink-0 bg-white"
                              />
                              <div className="min-w-0">
                                <div className="font-extrabold text-sm text-stone-900 truncate">
                                  {dish.name}
                                </div>
                                <div className="text-xs text-stone-500 truncate flex items-center gap-2 mt-0.5">
                                  <span className="font-black text-emerald-700">
                                    ₹{Number(dish.price).toFixed(0)}
                                  </span>
                                  <span>•</span>
                                  <span className="truncate font-semibold text-stone-600">
                                    at {dish.shop.name}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-emerald-700 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Section 2: Matching Hotels & Cafes */}
                    {(searchResults?.shops || filteredShops).length > 0 && (
                      <div>
                        <div className="px-4 py-2 bg-stone-50 text-[10px] font-black uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                          <Store className="w-3 h-3 text-emerald-700" />
                          <span>Hotels &amp; Cafes ({(searchResults?.shops || filteredShops).length})</span>
                        </div>
                        {(searchResults?.shops || filteredShops).map((shop) => {
                          const thumb =
                            shop.logoUrl ||
                            shop.bannerUrl ||
                            'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=200';
                          return (
                            <button
                              key={shop.id}
                              type="button"
                              onClick={() => {
                                setIsSearchFocused(false);
                                handleHotelClick(shop);
                              }}
                              className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-emerald-50/60 transition text-left cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={thumb}
                                  alt={shop.name}
                                  className="w-11 h-11 rounded-xl object-cover border border-stone-200 shrink-0 bg-white"
                                />
                                <div className="min-w-0">
                                  <div className="font-extrabold text-sm text-stone-900 truncate">
                                    {shop.name}
                                  </div>
                                  <div className="text-xs text-stone-500 truncate flex items-center gap-2 mt-0.5">
                                    <span className="font-bold text-emerald-700">
                                      {shop.defaultPrepMinutes || 15} mins
                                    </span>
                                    <span>•</span>
                                    <span className="truncate">
                                      {shop.district || shop.address || 'Partner Outlet'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-emerald-700 shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Two Crisp White Service Cards */}
          <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => scrollToHotels('PICKUP')}
              className="group text-left bg-white text-stone-900 rounded-3xl p-5 sm:p-6 shadow-xl shadow-black/10 hover:-translate-y-0.5 transition-all flex items-center justify-between cursor-pointer"
            >
              <div>
                <span className="inline-block text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-2">
                  ZERO WAIT PICKUP
                </span>
                <h2 className="text-lg sm:text-xl font-black tracking-tight font-display">
                  PRE-ORDER &amp; PICKUP
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 font-medium mt-0.5">
                  Pay menu price • Live ready timer
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 rounded-full group-hover:bg-emerald-800 transition">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-emerald-50 flex items-center justify-center shrink-0 ml-3">
                <ShoppingBag className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-700" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => scrollToHotels('DINING')}
              className="group text-left bg-white text-stone-900 rounded-3xl p-5 sm:p-6 shadow-xl shadow-black/10 hover:-translate-y-0.5 transition-all flex items-center justify-between cursor-pointer"
            >
              <div>
                <span className="inline-block text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-2">
                  TABLE BOOKING &amp; QR
                </span>
                <h2 className="text-lg sm:text-xl font-black tracking-tight font-display">
                  BOOK TABLE / DINE-IN
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 font-medium mt-0.5">
                  Reserve seat • Pay after you finish
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 bg-stone-900 text-white text-xs font-extrabold px-4 py-2 rounded-full group-hover:bg-stone-800 transition">
                  <span>Book Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-emerald-50 flex items-center justify-center shrink-0 ml-3">
                <Utensils className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-600" />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* ================= LIVE HOTELS LISTING ================= */}
      <section id="hotels-list" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-stone-900 font-display flex items-center gap-2">
              <Flame className="w-5 h-5 text-emerald-700" />
              <span>Hotels &amp; Cafes Near You</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 font-medium mt-0.5">
              Tap any hotel to book a table or pre-order for pickup at exact counter prices
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: 'All Outlets' },
              { id: 'DINING', label: 'Table Booking' },
              { id: 'PICKUP', label: 'Fast Pickup' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id as any)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
                  activeFilter === tab.id
                    ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                    : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-xs"
              >
                <div className="h-44 bg-stone-200 animate-pulse" />
                <div className="p-4 space-y-2.5">
                  <div className="h-5 w-2/3 bg-stone-200 rounded-lg animate-pulse" />
                  <div className="h-3.5 w-1/2 bg-stone-100 rounded-lg animate-pulse" />
                  <div className="h-3.5 w-full bg-stone-100 rounded-lg animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredShops.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center max-w-lg mx-auto">
            <Store className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-stone-900">No matching hotels found</h3>
            <p className="text-sm text-stone-500 mt-1">
              Try clearing your search or location filter to see all live outlets on HotelKada.
            </p>
            {(searchQuery || activeFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('ALL');
                }}
                className="mt-4 px-5 py-2.5 bg-emerald-700 text-white text-xs font-extrabold rounded-full cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredShops.map((shop) => {
              const coverImg =
                shop.bannerUrl ||
                shop.logoUrl ||
                'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80';
              const prepMins = shop.defaultPrepMinutes || 15;
              const hasRating = (shop.averageRating ?? 0) > 0;

              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => handleHotelClick(shop)}
                  className="group text-left bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col cursor-pointer"
                >
                  <div className="relative h-44 w-full bg-stone-100 overflow-hidden">
                    <img
                      src={coverImg}
                      alt={shop.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {shop.hasDining && (shop.tableCount || 0) > 0 && (
                        <span className="bg-emerald-600/95 backdrop-blur-xs text-white text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                          <Calendar className="w-3 h-3" />
                          <span>Table Booking</span>
                        </span>
                      )}
                      <span className="bg-white/95 backdrop-blur-xs text-stone-900 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                        <Clock className="w-3 h-3 text-emerald-700" />
                        <span>{prepMins} mins</span>
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                      <div>
                        <h3 className="text-white font-black text-lg leading-tight font-display drop-shadow-xs line-clamp-1">
                          {shop.name}
                        </h3>
                        <p className="text-white/85 text-xs font-medium line-clamp-1 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{shop.district || shop.address || 'Local Partner Outlet'}</span>
                        </p>
                      </div>

                      {shop.logoUrl && (
                        <img
                          src={shop.logoUrl}
                          alt={`${shop.name} logo`}
                          className="w-10 h-10 rounded-xl object-cover border-2 border-white shadow-md shrink-0 bg-white"
                        />
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 bg-emerald-700 text-white text-xs font-extrabold px-2 py-0.5 rounded-lg">
                          <Star className="w-3 h-3 fill-current" />
                          <span>{hasRating ? shop.averageRating : 'New'}</span>
                        </span>
                        {hasRating && (
                          <span className="text-xs font-semibold text-stone-500">
                            ({shop.reviewCount})
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        0% Markup
                      </span>
                    </div>

                    {shop.description && (
                      <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                        {shop.description}
                      </p>
                    )}

                    <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs font-bold gap-2">
                      {shop.hasDining && (shop.tableCount || 0) > 0 ? (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/shop/${shop.slug}?mode=book-table`);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.stopPropagation();
                              router.push(`/shop/${shop.slug}?mode=book-table`);
                            }
                          }}
                          className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-extrabold transition"
                        >
                          Book Table
                        </span>
                      ) : (
                        <span className="text-stone-600">Pre-Order Pickup</span>
                      )}
                      <span className="text-emerald-700 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform ml-auto">
                        <span>View Menu</span>
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
        <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-stone-900 font-display">
                Why HotelKada?
              </h2>
              <p className="text-xs sm:text-sm text-stone-500">
                Built for fast pickup &amp; seamless table dining without aggregator markups
              </p>
            </div>
            <Link
              href="/partner"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-stone-900 text-white text-xs font-extrabold hover:bg-stone-800 transition w-fit"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Partner Your Hotel</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
              <Clock className="w-6 h-6 text-emerald-700 mb-2" />
              <h3 className="font-extrabold text-sm text-stone-900">No Waiting at Counter</h3>
              <p className="text-xs text-stone-600 mt-1">
                Order from home or office, track live prep countdown, and walk in right when food is ready.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
              <QrCode className="w-6 h-6 text-emerald-700 mb-2" />
              <h3 className="font-extrabold text-sm text-stone-900">Scan Table &amp; Pay Later</h3>
              <p className="text-xs text-stone-600 mt-1">
                At the hotel? Scan your table QR, order at your pace, and settle the bill only after eating.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-stone-100 border border-stone-200">
              <ShieldCheck className="w-6 h-6 text-stone-800 mb-2" />
              <h3 className="font-extrabold text-sm text-stone-900">Exact Menu Prices</h3>
              <p className="text-xs text-stone-600 mt-1">
                Save 20–30% compared to delivery apps. Direct UPI or pay-at-counter checkout.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SMART ENTRY INTENT MODAL ================= */}
      {selectedShopForIntent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  Choose how you want to order
                </span>
                <h3 className="text-xl font-black text-stone-900 font-display mt-0.5">
                  {selectedShopForIntent.name}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Est. prep time: ~{selectedShopForIntent.defaultPrepMinutes || 15} mins
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShopForIntent(null)}
                className="p-2 rounded-full bg-stone-100 text-stone-500 hover:bg-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  const slug = selectedShopForIntent.slug;
                  setSelectedShopForIntent(null);
                  router.push(`/shop/${slug}?mode=book-table`);
                }}
                className="w-full p-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 text-left flex items-center justify-between transition cursor-pointer group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-extrabold text-stone-900 text-sm">Book a Table</div>
                    <div className="text-xs text-stone-600">
                      Reserve your table slot before arriving
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-emerald-700 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const slug = selectedShopForIntent.slug;
                  setSelectedShopForIntent(null);
                  router.push(`/shop/${slug}?mode=pickup`);
                }}
                className="w-full p-4 rounded-2xl border-2 border-stone-200 bg-stone-50 hover:bg-stone-100 text-left flex items-center justify-between transition cursor-pointer group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-stone-900 text-white flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-extrabold text-stone-900 text-sm">
                      Pre-Order Pickup / Menu
                    </div>
                    <div className="text-xs text-stone-600">
                      Order now, pay online &amp; pick up with zero wait
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-stone-700 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
