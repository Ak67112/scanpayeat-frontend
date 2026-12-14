'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  MapPin,
  Star,
  Clock,
  Calendar,
  ShoppingBag,
  ChevronRight,
  Store,
  X,
} from 'lucide-react';
import { publicApi } from '../../lib/api';
import { Shop } from '../../types';
import CartDrawer from '../../components/shop/CartDrawer';

export default function SearchPage() {
  const router = useRouter();
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dishResults, setDishResults] = useState<any[]>([]);
  const [isSearchingDishes, setIsSearchingDishes] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'DINING' | 'PICKUP'>('ALL');
  const [selectedShopForIntent, setSelectedShopForIntent] = useState<Shop | null>(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setDishResults([]);
      setIsSearchingDishes(false);
      return;
    }
    setIsSearchingDishes(true);
    const timer = setTimeout(() => {
      publicApi
        .searchCatalog(q)
        .then((res) => {
          setDishResults(res?.dishes || []);
        })
        .catch(() => setDishResults([]))
        .finally(() => setIsSearchingDishes(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    publicApi
      .listShops()
      .then((res) => {
        if (res?.shops && res.shops.length > 0) {
          setShops(res.shops);
          return;
        }
        throw new Error('Empty shops');
      })
      .catch(async () => {
        const slugs = ['zorro', 'noshtacafe'];
        const results = await Promise.allSettled(
          slugs.map((slug) => publicApi.getShopBySlug(slug))
        );
        const loaded: Shop[] = [];
        for (const r of results) {
          if (r.status === 'fulfilled' && r.value?.shop) {
            loaded.push(r.value.shop);
          }
        }
        setShops(loaded);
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
        return (
          shop.name.toLowerCase().includes(q) ||
          (shop.description || '').toLowerCase().includes(q) ||
          (shop.address || '').toLowerCase().includes(q) ||
          (shop.district || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [shops, activeFilter, searchQuery]);

  const handleHotelClick = (shop: Shop) => {
    router.push(`/shop/${shop.slug}`);
  };

  return (
    <div className="bg-[#FAF7F2] min-h-screen text-[#18181B]">
      <CartDrawer />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24 space-y-5">
        {/* Search Input */}
        <div className="bg-white rounded-2xl border border-[#E8DFC8] flex items-center px-4 py-3.5 shadow-xs">
          <Search className="w-5 h-5 text-emerald-700 shrink-0 mr-3" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for hotels, cafes, biryani, cakes..."
            className="w-full text-sm font-semibold text-stone-800 placeholder:text-stone-400 focus:outline-none bg-transparent"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-stone-400 hover:text-stone-600 ml-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'ALL', label: 'All Outlets' },
            { id: 'DINING', label: 'Table Booking' },
            { id: 'PICKUP', label: 'Fast Pickup' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id as 'ALL' | 'DINING' | 'PICKUP')}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
                activeFilter === tab.id
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-white text-stone-700 border-[#E8DFC8] hover:border-stone-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Matching Dishes Section when searching */}
        {searchQuery.trim().length > 0 && (isSearchingDishes || dishResults.length > 0) && (
          <div className="space-y-3">
            <h2 className="text-sm font-black uppercase tracking-wider text-stone-700">
              {isSearchingDishes ? 'Searching Dishes...' : `Matching Dishes (${dishResults.length})`}
            </h2>
            {dishResults.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {dishResults.map((dish) => (
                  <button
                    key={dish.id}
                    type="button"
                    onClick={() => router.push(`/shop/${dish.shop.slug}?highlight=${dish.id}`)}
                    className="bg-white rounded-2xl border border-[#E8DFC8] p-3 flex items-center justify-between gap-3 hover:border-emerald-500 transition text-left cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          dish.imageUrl ||
                          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'
                        }
                        alt={dish.name}
                        className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0 bg-white"
                      />
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-stone-900 truncate">
                          {dish.name}
                        </div>
                        <div className="text-xs text-stone-500 truncate mt-0.5">
                          <span className="font-black text-emerald-700">
                            ₹{Number(dish.price).toFixed(0)}
                          </span>{' '}
                          • at {dish.shop.name}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-emerald-700 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-[#E8DFC8] overflow-hidden shadow-xs"
              >
                <div className="h-36 bg-stone-200 animate-pulse" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-2/3 bg-stone-200 rounded-lg animate-pulse" />
                  <div className="h-3 w-1/2 bg-stone-100 rounded-lg animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredShops.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E8DFC8] p-10 text-center max-w-md mx-auto">
            <Store className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h3 className="text-base font-extrabold text-stone-900">No matching hotels found</h3>
            <p className="text-xs text-stone-500 mt-1">
              Try a different hotel name or reset your filters.
            </p>
            {(searchQuery || activeFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('ALL');
                }}
                className="mt-4 px-5 py-2 bg-emerald-700 text-white text-xs font-extrabold rounded-full cursor-pointer"
              >
                Reset Search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  className="group text-left bg-white rounded-3xl border border-[#E8DFC8] overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col cursor-pointer"
                >
                  <div className="relative h-40 w-full bg-stone-100 overflow-hidden">
                    <img
                      src={coverImg}
                      alt={shop.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {shop.hasDining && (shop.tableCount || 0) > 0 && (
                        <span className="bg-emerald-600/95 text-white text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>Table Booking</span>
                        </span>
                      )}
                      <span className="bg-white/95 text-stone-900 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3 text-emerald-700" />
                        <span>{prepMins} mins</span>
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                      <div>
                        <h3 className="text-white font-black text-base leading-tight font-display line-clamp-1">
                          {shop.name}
                        </h3>
                        <p className="text-white/85 text-xs font-medium line-clamp-1 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{shop.district || shop.address || 'Partner Outlet'}</span>
                        </p>
                      </div>
                      {shop.logoUrl && (
                        <img
                          src={shop.logoUrl}
                          alt={`${shop.name} logo`}
                          className="w-9 h-9 rounded-xl object-cover border-2 border-white shadow-md shrink-0 bg-white"
                        />
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex items-center justify-between text-xs font-bold gap-2">
                    <span className="inline-flex items-center gap-1 bg-emerald-700 text-white text-xs font-extrabold px-2 py-0.5 rounded-lg">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{hasRating ? shop.averageRating : 'New'}</span>
                    </span>
                    <div className="flex items-center gap-2 ml-auto">
                      {shop.hasDining && (shop.tableCount || 0) > 0 && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/shop/${shop.slug}?mode=book-table`);
                          }}
                          className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-extrabold transition"
                        >
                          Book Table
                        </span>
                      )}
                      <span className="text-emerald-700 inline-flex items-center gap-1">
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
      </div>

      {/* Smart Entry Intent Modal */}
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
                <ChevronRight className="w-5 h-5 text-emerald-700" />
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
                <ChevronRight className="w-5 h-5 text-stone-700" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
