'use client';

import React from 'react';
import { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { Plus, Minus, Utensils } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  shopId: number;
  shopSlug: string;
  branchId?: number | null;
  branchName?: string | null;
  isQrActive?: boolean;
  onCustomize?: (product: Product) => void;
}

function optimizeFoodImageUrl(url?: string | null): string {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/image/upload/') && !url.includes('/image/upload/f_auto')) {
    return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_fill,g_auto,w_400/');
  }
  return url;
}

export default function ProductCard({
  product,
  shopId,
  shopSlug,
  branchId = null,
  branchName = null,
  isQrActive = true,
  onCustomize,
}: ProductCardProps) {
  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const quantity = getItemQuantity(product.id);
  const hasCustomizations = Boolean(product.customizationGroups && product.customizationGroups.length > 0);
  const optimizedSrc = optimizeFoodImageUrl(product.imageUrl);
  const isNonVeg = (() => {
    const text = `${product.name} ${product.description || ''}`.toLowerCase();
    if (/\bpure veg\b|\bveg\b/.test(text) && !/\bnon[- ]?veg\b/.test(text)) return false;
    return /\b(chicken|mutton|egg|fish|prawn|prawns|beef|pork|crab|lamb|duck|bacon|pepperoni|keema|non[- ]?veg)\b/.test(text);
  })();

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-4 flex items-start justify-between gap-4 hover:shadow-md transition-shadow">
      {/* Left: Dish Info */}
      <div className="flex-1 min-w-0 py-0.5">
        {/* Authentic Veg (green dot) vs Non-Veg (red triangle) indicator */}
        <div className="flex items-center gap-2 mb-1.5">
          {isNonVeg ? (
            <span
              className="w-4 h-4 rounded-sm border-2 border-rose-700 flex items-center justify-center shrink-0"
              title="Non-Veg"
            >
              <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[7px] border-b-rose-700" />
            </span>
          ) : (
            <span
              className="w-4 h-4 rounded-sm border-2 border-emerald-600 flex items-center justify-center shrink-0"
              title="Veg"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
            </span>
          )}
          {!product.isAvailable && (
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
              Sold Out
            </span>
          )}
        </div>

        <h3 className="font-extrabold text-stone-900 text-base leading-snug font-display line-clamp-2">
          {product.name}
        </h3>

        <div className="mt-1 text-sm font-black text-stone-900">
          ₹{Number(product.price).toFixed(0)}
        </div>

        {product.description && (
          <p className="text-xs text-stone-500 mt-1.5 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        )}
        {hasCustomizations && (
          <span className="inline-block mt-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            Customisable
          </span>
        )}
      </div>

      {/* Right: Square Thumbnail + Overlapping ADD / Stepper */}
      <div className="relative w-28 h-28 shrink-0 mb-2">
        <div className="w-28 h-28 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200/70">
          {optimizedSrc ? (
            <img
              src={optimizedSrc}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className={`w-full h-full object-cover ${!product.isAvailable ? 'grayscale opacity-60' : ''}`}
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
              }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-300">
              <Utensils className="w-7 h-7 stroke-1.5" />
            </div>
          )}
        </div>

        {/* Floating ADD / Stepper button overlapping bottom center */}
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-24">
          {!isQrActive ? (
            <div className="w-full py-1.5 bg-stone-100 text-stone-500 text-[10px] font-bold text-center rounded-xl border border-stone-200 shadow-xs">
              Paused
            </div>
          ) : !product.isAvailable ? (
            <div className="w-full py-1.5 bg-stone-100 text-stone-400 text-[10px] font-bold text-center rounded-xl border border-stone-200 shadow-xs">
              Unavailable
            </div>
          ) : quantity > 0 ? (
            <div className="w-full h-9 bg-white border border-emerald-600 rounded-xl shadow-md flex items-center justify-between px-1.5">
              <button
                type="button"
                onClick={() => updateQuantity(product.id, quantity - 1)}
                className="w-7 h-7 flex items-center justify-center text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <span className="text-xs font-black text-emerald-700">{quantity}</span>
              <button
                type="button"
                onClick={() => {
                  if (hasCustomizations && onCustomize) {
                    onCustomize(product);
                  } else {
                    updateQuantity(product.id, quantity + 1);
                  }
                }}
                className="w-7 h-7 flex items-center justify-center text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (hasCustomizations && onCustomize) {
                  onCustomize(product);
                } else {
                  addToCart(product, shopId, shopSlug, [], null, 1, branchId, branchName);
                }
              }}
              className="w-full h-9 bg-white hover:bg-emerald-50 text-emerald-700 border border-stone-200 hover:border-emerald-500 text-xs font-black uppercase tracking-wider rounded-xl shadow-md transition flex items-center justify-center gap-1 cursor-pointer active:scale-95"
            >
              <span>ADD</span>
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
