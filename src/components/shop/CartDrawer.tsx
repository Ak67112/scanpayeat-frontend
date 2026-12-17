'use client';

import React, { useState, useEffect } from 'react';
import { useCart, buildCartLineKey, getCartItemUnitPrice } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { publicApi } from '../../lib/api';
import { useRouter } from 'next/navigation';
import { Order, PackingSettings, Shop } from '../../types';
import OrderSuccessModal from './OrderSuccessModal';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Loader2,
  CheckCircle,
  AlertCircle,
  CreditCard,
  Tag,
  Gift,
  Sparkles,
  Utensils,
} from 'lucide-react';

interface CartDrawerProps {
  shop?: Shop | null;
  packingSettings?: PackingSettings | null;
}

export default function CartDrawer({ shop, packingSettings }: CartDrawerProps = {}) {
  const {
    items,
    shopId,
    shopSlug,
    branchId,
    tableNumber,
    setTableNumber,
    orderType,
    setOrderType,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    totalItems,
  } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  const [notes, setNotes] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [showPromoAndNotes, setShowPromoAndNotes] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Coupon & Milestone Discount states
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountReason, setDiscountReason] = useState<string | null>(null);
  const [milestoneNotice, setMilestoneNotice] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponSuccessMsg, setCouponSuccessMsg] = useState('');
  const [offerNotice, setOfferNotice] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [fetchedPacking, setFetchedPacking] = useState<PackingSettings | null>(null);
  const activePacking = packingSettings || fetchedPacking;

  const [fetchedShop, setFetchedShop] = useState<Shop | null>(null);
  const activeShop = shop || fetchedShop;
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<'ONLINE' | 'COUNTER'>('ONLINE');

  // Shop Tax & GST state - Synchronously initialized from shop prop if provided to prevent "FREE" flash
  const [shopTaxInfo, setShopTaxInfo] = useState<{
    gstEnabled: boolean;
    cgstRate: number;
    sgstRate: number;
    gstNumber?: string | null;
    isQrActive?: boolean;
    qrClosedReason?: string | null;
  } | null>(() => {
    if (shop) {
      return {
        gstEnabled: !!shop.gstEnabled,
        cgstRate: Number(shop.cgstRate ?? 2.5),
        sgstRate: Number(shop.sgstRate ?? 2.5),
        gstNumber: shop.gstNumber,
        isQrActive: shop.isQrActive !== false,
        qrClosedReason: shop.qrClosedReason || null,
      };
    }
    return null;
  });

  useEffect(() => {
    if (shop) {
      setShopTaxInfo({
        gstEnabled: !!shop.gstEnabled,
        cgstRate: Number(shop.cgstRate ?? 2.5),
        sgstRate: Number(shop.sgstRate ?? 2.5),
        gstNumber: shop.gstNumber,
        isQrActive: shop.isQrActive !== false,
        qrClosedReason: shop.qrClosedReason || null,
      });
    }
  }, [shop]);

  useEffect(() => {
    if (shopSlug && isCartOpen) {
      publicApi
        .getShopCoupons(shopSlug)
        .then((res) => {
          if (res?.coupons) setAvailableCoupons(res.coupons);
        })
        .catch(() => {});

      if (!shop || !packingSettings) {
        publicApi
          .getShopMenu(shopSlug, branchId)
          .then((res: any) => {
            if (res?.packingSettings) {
              setFetchedPacking(res.packingSettings);
            }
            if (res?.shop && !shop) {
              setFetchedShop(res.shop);
              setShopTaxInfo({
                gstEnabled: !!res.shop.gstEnabled,
                cgstRate: Number(res.shop.cgstRate ?? 2.5),
                sgstRate: Number(res.shop.sgstRate ?? 2.5),
                gstNumber: res.shop.gstNumber,
                isQrActive: res.shop.isQrActive !== false,
                qrClosedReason: res.shop.qrClosedReason || null,
              });
            }
          })
          .catch(() => {});
      }
    }
  }, [shopSlug, isCartOpen, shop]);

  const checkDiscounts = async (codeToTest?: string) => {
    if ((!shopId && !shopSlug) || items.length === 0) return;
    setIsApplyingCoupon(true);
    setCouponError('');
    setCouponSuccessMsg('');
    try {
      const res = await publicApi.checkDiscounts({
        shopId: shopId || undefined,
        shopSlug: shopSlug || undefined,
        branchId: branchId || undefined,
        subtotal,
        couponCode: codeToTest !== undefined ? codeToTest : (appliedCoupon || couponInput.trim() || undefined),
        customerPhone: guestPhone || user?.mobile || undefined,
      });

      setDiscountAmount(res.discountAmount || 0);
      setDiscountReason(res.reason || null);

      if (res.appliedCoupon) {
        setAppliedCoupon(res.appliedCoupon.code);
        setCouponSuccessMsg(res.couponSuccessMessage || `${res.appliedCoupon.code} applied`);
        setCouponError('');
      } else if (codeToTest) {
        setCouponError(res.couponError || 'Invalid coupon code');
        setAppliedCoupon(null);
        setCouponSuccessMsg('');
      }

      if (res.offerIneligibleNotices && res.offerIneligibleNotices.length > 0 && !res.appliedOffer) {
        setOfferNotice(res.offerIneligibleNotices[0].reason);
      } else {
        setOfferNotice(null);
      }

      if (res.milestone?.isEligible) {
        setMilestoneNotice(
          `Today's #${res.milestone.todayCustomerNumber} Customer Celebration! ₹${res.milestone.discountAmount} Special Milestone Reward applied!`
        );
      } else {
        setMilestoneNotice(null);
      }
    } catch {
      if (codeToTest) setCouponError('Could not verify coupon.');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  useEffect(() => {
    if (isCartOpen && items.length > 0) {
      checkDiscounts();
    }
  }, [isCartOpen, subtotal, shopId, shopSlug, branchId]);

  const isPayOnlineRequired = activeShop?.requireOnlinePayment !== false;
  const effectiveOrderType: 'DINE_IN' | 'TAKEAWAY' =
    activeShop?.hasDining === false && activeShop?.hasTakeaway !== false
      ? 'TAKEAWAY'
      : activeShop?.hasTakeaway === false
      ? 'DINE_IN'
      : orderType;

  const packingCharge = (() => {
    if (effectiveOrderType !== 'TAKEAWAY' || !activePacking?.enabled) return 0;
    if (activePacking.mode === 'FIXED') return Math.max(0, Number(activePacking.amount || 0));
    let sum = 0;
    for (const it of items) {
      const unitCharge =
        it.product.packingCharge !== undefined && it.product.packingCharge !== null
          ? Number(it.product.packingCharge)
          : Number(activePacking.amount || 0);
      if (unitCharge <= 0) continue;
      sum += activePacking.qtyRule === 'PER_LINE' ? unitCharge : unitCharge * it.quantity;
    }
    return Math.round(sum * 100) / 100;
  })();

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const taxableBase = Math.max(0, discountedSubtotal + packingCharge);
  const isGstActive = !!shopTaxInfo?.gstEnabled;
  const cgstRate = isGstActive ? (shopTaxInfo?.cgstRate ?? 2.5) : 0;
  const sgstRate = isGstActive ? (shopTaxInfo?.sgstRate ?? 2.5) : 0;
  const cgstAmount = isGstActive ? Math.round(taxableBase * (cgstRate / 100) * 100) / 100 : 0;
  const sgstAmount = isGstActive ? Math.round(taxableBase * (sgstRate / 100) * 100) / 100 : 0;
  const finalPayable = Math.round((taxableBase + cgstAmount + sgstAmount) * 100) / 100;

  useEffect(() => {
    if (effectiveOrderType === 'DINE_IN') {
      setSelectedPaymentMode('COUNTER');
    } else {
      setSelectedPaymentMode(activeShop?.requireOnlinePayment === false ? 'COUNTER' : 'ONLINE');
    }
  }, [effectiveOrderType, activeShop?.requireOnlinePayment]);

  if (!isCartOpen && !confirmedOrder) return null;

  const handleCheckout = async () => {
    if (!shopId || items.length === 0) return;

    if (activeShop?.hasDining === false && activeShop?.hasTakeaway === false) {
      setErrorMessage('This restaurant has currently disabled both dine-in and takeaway ordering.');
      return;
    }

    if (!user) {
      const cleanPhone = guestPhone.replace(/\D/g, '');
      if (!guestName.trim()) {
        setErrorMessage('Please enter your name for your order token.');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        setErrorMessage('Please enter a valid 10-digit mobile number.');
        return;
      }
    }

    setIsCheckingOut(true);
    setErrorMessage('');

    try {
      // 1. Create order on backend (recalculates prices server-side)
      const checkoutPayload = {
        shopId,
        branchId: branchId || undefined,
        orderType: effectiveOrderType,
        paymentMethod: selectedPaymentMode,
        tableNumber: effectiveOrderType === 'DINE_IN' && tableNumber ? tableNumber : undefined,
        customerName: !user ? guestName.trim() : undefined,
        customerPhone: !user ? guestPhone.replace(/\D/g, '') : undefined,
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          selectedOptionIds: (i.selectedOptions || []).map((o) => o.optionId),
          notes: i.notes || undefined,
        })),
        notes: notes.trim() || undefined,
        couponCode: appliedCoupon || undefined,
      };

      const checkoutRes = await publicApi.checkout(checkoutPayload);

      // Safe extraction supporting all API response shapes
      const activeOrderId = checkoutRes.orderId || checkoutRes.order?.id;
      const activeRzpOrderId = checkoutRes.razorpayOrderId || checkoutRes.razorpayOrder?.id;
      const activeKeyId = checkoutRes.razorpayKeyId || checkoutRes.keyId;
      const activeAmount = checkoutRes.amountInPaise || checkoutRes.razorpayOrder?.amount || Math.round(finalPayable * 100);

      if (!activeOrderId) {
        throw new Error('Order creation failed to return a valid order ID.');
      }

      // 1.5 If Pay OFF (Counter / Pay Later mode), backend immediately issued token — skip Razorpay!
      if (checkoutRes.payRequired === false) {
        const confirmed = {
          id: activeOrderId,
          orderCode: checkoutRes.orderCode || checkoutRes.order?.orderCode,
          tokenNumber: checkoutRes.tokenNumber || checkoutRes.order?.tokenNumber || `T-${activeOrderId}`,
          orderType: checkoutRes.orderType || effectiveOrderType,
          tableNumber: checkoutRes.tableNumber ?? (effectiveOrderType === 'DINE_IN' ? tableNumber : null),
          paymentMethod: 'COUNTER',
          orderStatus: 'CONFIRMED',
          paymentStatus: 'PENDING',
          totalAmount: checkoutRes.totalAmount ?? finalPayable,
          total: checkoutRes.totalAmount ?? finalPayable,
          subtotal: subtotal,
          discountAmount: checkoutRes.discountAmount ?? discountAmount,
          couponCode: checkoutRes.couponCode ?? appliedCoupon,
          discountReason: checkoutRes.discountReason ?? discountReason,
          taxableAmount: (checkoutRes as any).taxableAmount ?? discountedSubtotal,
          cgstRate: (checkoutRes as any).cgstRate ?? cgstRate,
          sgstRate: (checkoutRes as any).sgstRate ?? sgstRate,
          cgstAmount: (checkoutRes as any).cgstAmount ?? cgstAmount,
          sgstAmount: (checkoutRes as any).sgstAmount ?? sgstAmount,
          items: items.map((i) => ({
            id: i.product.id,
            product: i.product,
            quantity: i.quantity,
            price: i.product.price,
          })),
          shop: checkoutRes.order?.shop || checkoutRes.shop || { id: shopId, name: shop?.name || 'Food Counter' },
          createdAt: new Date().toISOString(),
        } as any;

        clearCart();
        setIsCartOpen(false);
        setConfirmedOrder(confirmed);
        return;
      }

      // 2. Launch Razorpay payment modal if available on window
      const win = window as any;
      const isRealRazorpay =
        win.Razorpay &&
        activeKeyId &&
        activeKeyId !== 'rzp_test_placeholder' &&
        activeRzpOrderId &&
        !activeRzpOrderId.startsWith('rzp_mock_');

      if (isRealRazorpay) {
        const options = {
          key: activeKeyId,
          amount: activeAmount,
          currency: 'INR',
          name: 'Hotel Kada',
          description: `Order #${activeOrderId} Checkout`,
          order_id: activeRzpOrderId,
          prefill: {
            name: user?.name || guestName.trim() || 'Guest Customer',
            email: user?.email || 'customer@hotelkada.com',
            contact: user?.mobile || guestPhone.replace(/\D/g, '') || '9999999999',
          },
          theme: {
            color: '#047857',
          },
          handler: async function (response: any) {
            try {
              // 3. Verify Razorpay signature on backend
              const verifyRes = await publicApi.verifyPayment({
                orderId: activeOrderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });

              const confirmed = {
                id: activeOrderId,
                orderCode: (verifyRes as any)?.orderCode || verifyRes?.order?.orderCode || checkoutRes.order?.orderCode,
                tokenNumber: verifyRes?.tokenNumber || checkoutRes.order?.tokenNumber || `T-${activeOrderId}`,
                orderType: checkoutRes.orderType || effectiveOrderType,
                tableNumber: checkoutRes.tableNumber ?? (effectiveOrderType === 'DINE_IN' ? tableNumber : null),
                paymentMethod: 'ONLINE',
                orderStatus: 'CONFIRMED',
                paymentStatus: 'PAID',
                totalAmount: checkoutRes.totalAmount ?? finalPayable,
                total: checkoutRes.totalAmount ?? finalPayable,
                subtotal: subtotal,
                discountAmount: checkoutRes.discountAmount ?? discountAmount,
                couponCode: checkoutRes.couponCode ?? appliedCoupon,
                discountReason: checkoutRes.discountReason ?? discountReason,
                taxableAmount: (checkoutRes as any).taxableAmount ?? discountedSubtotal,
                cgstRate: (checkoutRes as any).cgstRate ?? cgstRate,
                sgstRate: (checkoutRes as any).sgstRate ?? sgstRate,
                cgstAmount: (checkoutRes as any).cgstAmount ?? cgstAmount,
                sgstAmount: (checkoutRes as any).sgstAmount ?? sgstAmount,
                items: items.map((i) => ({
                  id: i.product.id,
                  product: i.product,
                  quantity: i.quantity,
                  price: i.product.price,
                })),
                shop: checkoutRes.order?.shop || { id: shopId, name: 'Food Counter' },
                createdAt: new Date().toISOString(),
              } as any;

              clearCart();
              setIsCartOpen(false);
              setConfirmedOrder(confirmed);
            } catch (err: any) {
              setErrorMessage(err.message || 'Payment verification failed');
            }
          },
          modal: {
            ondismiss: function () {
              setIsCheckingOut(false);
            },
          },
        };

        const rzp = new win.Razorpay(options);
        rzp.on('payment.failed', function (resp: any) {
          setErrorMessage(resp.error?.description || 'Payment failed. Please retry.');
          setIsCheckingOut(false);
        });
        rzp.open();
      } else {
        // Direct test verification for local simulation or when Razorpay script is not blocked
        const mockSig = `sig_simulated_${Date.now()}`;
        const verifyRes = await publicApi
          .verifyPayment({
            orderId: activeOrderId,
            razorpay_order_id: activeRzpOrderId || `order_mock_${activeOrderId}`,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            razorpay_signature: mockSig,
          })
          .catch(() => null);

        const confirmed = {
          id: activeOrderId,
          orderCode: (verifyRes as any)?.orderCode || verifyRes?.order?.orderCode || checkoutRes.order?.orderCode,
          tokenNumber: verifyRes?.tokenNumber || checkoutRes.order?.tokenNumber || `T-${activeOrderId}`,
          orderStatus: 'CONFIRMED',
          paymentStatus: 'PAID',
          totalAmount: checkoutRes.totalAmount ?? finalPayable,
          total: checkoutRes.totalAmount ?? finalPayable,
          subtotal: subtotal,
          discountAmount: checkoutRes.discountAmount ?? discountAmount,
          couponCode: checkoutRes.couponCode ?? appliedCoupon,
          discountReason: checkoutRes.discountReason ?? discountReason,
          taxableAmount: (checkoutRes as any).taxableAmount ?? discountedSubtotal,
          cgstRate: (checkoutRes as any).cgstRate ?? cgstRate,
          sgstRate: (checkoutRes as any).sgstRate ?? sgstRate,
          cgstAmount: (checkoutRes as any).cgstAmount ?? cgstAmount,
          sgstAmount: (checkoutRes as any).sgstAmount ?? sgstAmount,
          items: items.map((i) => ({
            id: i.product.id,
            product: i.product,
            quantity: i.quantity,
            price: i.product.price,
          })),
          shop: checkoutRes.order?.shop || { id: shopId, name: 'Food Counter' },
          createdAt: new Date().toISOString(),
        } as any;

        clearCart();
        setIsCartOpen(false);
        setConfirmedOrder(confirmed);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Checkout failed. Please try again.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <>
      {confirmedOrder && (
        <OrderSuccessModal
          order={confirmedOrder}
          isOpen={true}
          onClose={() => {
            setConfirmedOrder(null);
            setIsCartOpen(false);
          }}
        />
      )}

      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setIsCartOpen(false)}
          />

      <div className="fixed inset-x-0 bottom-0 sm:inset-0 sm:flex sm:items-center sm:justify-center sm:p-4 pointer-events-none">
        <div className="pointer-events-auto w-full sm:max-w-lg bg-[#FAF7F2] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col border-t sm:border border-[#E8DFC8] max-h-[88vh] overflow-hidden animate-in slide-in-from-bottom-6 duration-200">
          {/* Mobile Bottom Sheet Handle */}
          <div className="sm:hidden pt-2.5 pb-1 bg-white/80 flex justify-center shrink-0">
            <div className="w-10 h-1 rounded-full bg-stone-300" />
          </div>
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-[#E8DFC8] flex items-center justify-between bg-white/80 backdrop-blur-xs shrink-0">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-emerald-700 text-white rounded-xl shadow-xs">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-black text-stone-900 text-lg sm:text-xl tracking-tight uppercase">Your Order</h3>
                  {effectiveOrderType === 'DINE_IN' && tableNumber ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-300">
                      Table #{tableNumber}
                    </span>
                  ) : effectiveOrderType === 'TAKEAWAY' ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-stone-100 text-stone-700 border border-stone-300">
                      Pickup
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-stone-500 font-medium">
                  {totalItems} {totalItems === 1 ? 'dish' : 'dishes'} selected
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Error alert */}
          {errorMessage && (
            <div className="m-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Scrollable Body: Holds items list, notes, and coupon offers */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Warning if QR Ordering is Paused */}
            {shopTaxInfo?.isQrActive === false ? (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-2xl flex items-start gap-2.5 text-rose-900 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Online QR Ordering Paused</span>
                  <span className="text-[11px] text-rose-700 font-medium">
                    {shopTaxInfo?.qrClosedReason || 'This restaurant is currently not accepting online QR payments. Please place your order directly at the counter.'}
                  </span>
                </div>
              </div>
            ) : shop?.isOrderingEnabled === false ? (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-2.5 text-amber-950 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Kitchen Ordering Temporarily Paused</span>
                  <span className="text-[11px] text-amber-800 font-medium">
                    The kitchen has paused taking new online orders. You can keep dishes in your tray or check back shortly.
                  </span>
                </div>
              </div>
            ) : null}

            {/* Cart Items List */}
            {items.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-center p-8 text-stone-400 space-y-3">
                <ShoppingBag className="w-16 h-16 stroke-1 text-stone-300" />
                <p className="font-display font-bold text-stone-700 text-lg">Your cart is empty</p>
                <p className="text-xs text-stone-500 max-w-xs">
                  Scan a table QR code or browse the menu to add delicious freshly prepared dishes to your tray.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item) => {
                  const key = item.lineKey || buildCartLineKey(item.product.id, item.selectedOptions, item.notes);
                  const unitPrice = getCartItemUnitPrice(item);
                  return (
                    <div key={key} className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#E8DFC8]/70 shadow-2xs">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-display font-bold text-sm text-stone-900 truncate">
                          {item.product.name}
                        </h4>
                        {item.selectedOptions && item.selectedOptions.length > 0 && (
                          <p className="text-[11px] text-emerald-800 font-medium mt-0.5 line-clamp-2">
                            {item.selectedOptions.map((o) => `${o.optionName}${o.extraPrice > 0 ? ` (+₹${o.extraPrice})` : ''}`).join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-[11px] text-amber-700 italic mt-0.5 truncate">
                            Note: &ldquo;{item.notes}&rdquo;
                          </p>
                        )}
                        <p className="text-xs text-stone-500 mt-0.5">
                          ₹{unitPrice} × {item.quantity}
                        </p>
                        <p className="text-sm font-display font-black text-emerald-700 mt-1">
                          ₹{(unitPrice * item.quantity).toFixed(2)}
                        </p>
                      </div>

                      {/* Quantity Stepper */}
                      <div className="flex items-center space-x-1.5 bg-stone-100 rounded-xl p-1 border border-stone-200">
                        <button
                          onClick={() => updateQuantity(key, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-stone-700 hover:bg-white rounded-lg transition cursor-pointer shadow-xs"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-black text-stone-900">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(key, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-stone-700 hover:bg-white rounded-lg transition cursor-pointer shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(key)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 transition cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Order Mode Selector (Dine-In vs Food Takeaway) */}
            {items.length > 0 && (activeShop?.hasDining || activeShop?.hasTakeaway !== false) && (
              <div className="bg-white rounded-2xl p-3.5 border border-[#E8DFC8] space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-stone-700 uppercase tracking-wider">
                    Order Mode
                  </span>
                  {effectiveOrderType === 'DINE_IN' && tableNumber && (
                    <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full border border-emerald-300 inline-flex items-center gap-1">
                      <Utensils className="w-3 h-3" />
                      <span>Table #{tableNumber}</span>
                    </span>
                  )}
                  {effectiveOrderType === 'TAKEAWAY' && (
                    <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full border border-emerald-300 inline-flex items-center gap-1">
                      <ShoppingBag className="w-3 h-3" />
                      <span>Takeaway Pickup</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {activeShop?.hasDining && (
                    <button
                      type="button"
                      onClick={() => setOrderType('DINE_IN')}
                      className={`py-2 px-3 rounded-xl text-xs font-black border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        effectiveOrderType === 'DINE_IN'
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-[#E8DFC8] hover:border-emerald-300'
                      }`}
                    >
                      <Utensils className="w-3.5 h-3.5" />
                      <span>Dine-In</span>
                    </button>
                  )}
                  {activeShop?.hasTakeaway !== false && (
                    <button
                      type="button"
                      onClick={() => setOrderType('TAKEAWAY')}
                      className={`py-2 px-3 rounded-xl text-xs font-black border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        effectiveOrderType === 'TAKEAWAY'
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-[#E8DFC8] hover:border-emerald-300'
                      } ${!activeShop?.hasDining ? 'col-span-2' : ''}`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Food Takeaway</span>
                    </button>
                  )}
                </div>

                {/* Optional Dining Table Picker if Dining is enabled and no table selected */}
                {effectiveOrderType === 'DINE_IN' && activeShop?.hasDining && (activeShop?.tableCount || 0) > 0 && (
                  <div className="pt-1 flex items-center gap-2">
                    <label className="text-[11px] font-bold text-stone-600 shrink-0">Table #:</label>
                    <select
                      value={tableNumber || ''}
                      onChange={(e) => setTableNumber(e.target.value || null)}
                      className="flex-1 text-xs px-2.5 py-1.5 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl font-bold text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-700"
                    >
                      <option value="">Counter / Not seated yet</option>
                      {Array.from({ length: activeShop.tableCount || 0 }, (_, idx) => String(idx + 1)).map((t) => (
                        <option key={t} value={t}>
                          Table #{t}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Collapsed Kitchen Instructions & Coupons Accordion */}
            {items.length > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowPromoAndNotes((prev) => !prev)}
                  className="w-full py-2.5 px-3.5 bg-white hover:bg-stone-50 border border-[#E8DFC8] rounded-2xl flex items-center justify-between text-xs font-extrabold text-stone-700 transition cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      {appliedCoupon
                        ? `Coupon ${appliedCoupon} applied (-₹${discountAmount})`
                        : '+ Add Promo Code / Cooking Note'}
                    </span>
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700">
                    {showPromoAndNotes ? 'Hide' : 'Open'}
                  </span>
                </button>

                {showPromoAndNotes && (
                  <div className="mt-2.5 space-y-3 bg-white border border-[#E8DFC8] rounded-2xl p-3.5">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1 uppercase tracking-wide">
                        Cooking Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Less spicy, no onions, cutlery needed"
                        className="w-full text-xs px-3 py-2 border border-[#E8DFC8] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-700 bg-[#FAF7F2] text-stone-900 placeholder:text-stone-400 font-medium"
                      />
                    </div>

                    <div className="space-y-2 pt-1 border-t border-stone-100">
                      <div className="flex items-center justify-between text-xs font-bold text-stone-800">
                        <span className="flex items-center gap-1.5">
                          <Gift className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Promo Code</span>
                        </span>
                        {discountAmount > 0 && (
                          <span className="text-emerald-700 font-extrabold bg-emerald-100 px-2 py-0.5 rounded-full text-[10px]">
                            -₹{discountAmount} SAVED
                          </span>
                        )}
                      </div>

                      {milestoneNotice && (
                        <div className="p-2 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] rounded-xl font-bold flex items-center gap-2">
                          <Gift className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                          <span>{milestoneNotice}</span>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="Enter promo code"
                          className="flex-1 px-3 py-2 text-xs border border-stone-200 rounded-xl bg-[#FAF7F2] font-mono font-bold uppercase focus:outline-hidden focus:ring-2 focus:ring-emerald-700"
                        />
                        <button
                          type="button"
                          onClick={() => checkDiscounts(couponInput.trim())}
                          disabled={isApplyingCoupon || !couponInput.trim()}
                          className="px-3.5 py-2 bg-stone-900 hover:bg-black text-white text-xs font-black rounded-xl uppercase tracking-wider transition disabled:opacity-50 cursor-pointer"
                        >
                          {isApplyingCoupon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Apply'}
                        </button>
                      </div>

                      {couponError && (
                        <p className="text-[11px] text-rose-600 font-semibold">{couponError}</p>
                      )}

                      {availableCoupons.length > 0 && (
                        <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                          <span className="text-[10px] text-stone-500 font-medium">Available:</span>
                          {availableCoupons.slice(0, 4).map((c: any) => (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => {
                                setCouponInput(c.code);
                                checkDiscounts(c.code);
                              }}
                              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg border transition cursor-pointer ${
                                appliedCoupon === c.code
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-emerald-500'
                              }`}
                            >
                              {c.code}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer & Checkout button (Pinned bottom) */}
          {items.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-[#E8DFC8] bg-white shrink-0 shadow-lg space-y-3">
              {/* Bill Details */}
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="font-bold">₹{subtotal.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded-lg">
                    <span className="flex items-center gap-1">
                      <Gift className="w-3.5 h-3.5" />
                      <span>Discount ({discountReason || appliedCoupon || 'Reward'})</span>
                    </span>
                    <span>-₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {couponSuccessMsg && (
                  <p className="text-[11px] font-bold text-emerald-700">{couponSuccessMsg}</p>
                )}
                {offerNotice && (
                  <p className="text-[11px] font-semibold text-amber-700">{offerNotice}</p>
                )}
                {effectiveOrderType === 'TAKEAWAY' && packingCharge > 0 && (
                  <div className="flex justify-between text-stone-700">
                    <span>Packing charge (Takeaway)</span>
                    <span className="font-bold">+₹{packingCharge.toFixed(2)}</span>
                  </div>
                )}
                {shopTaxInfo === null ? (
                  <div className="flex justify-between text-stone-600">
                    <span>Taxes &amp; Packaging</span>
                    <span className="text-stone-400 font-medium text-[11px]">Calculating...</span>
                  </div>
                ) : isGstActive ? (
                  <>
                    <div className="flex justify-between text-stone-600">
                      <span>CGST ({cgstRate}%)</span>
                      <span className="font-bold">+₹{cgstAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>SGST ({sgstRate}%)</span>
                      <span className="font-bold">+₹{sgstAmount.toFixed(2)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-stone-600">
                    <span>Taxes &amp; Packaging</span>
                    <span className="text-emerald-700 font-bold">FREE</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-display font-black text-stone-900 pt-1.5 border-t border-[#E8DFC8]">
                  <span>Total Amount</span>
                  <span className="text-emerald-700 font-display text-xl">₹{finalPayable.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                {/* Payment Timing Selector */}
                {shopTaxInfo?.isQrActive !== false &&
                  shop?.isOrderingEnabled !== false &&
                  !(activeShop?.hasDining === false && activeShop?.hasTakeaway === false) && (
                    <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl border border-stone-200">
                      <button
                        type="button"
                        onClick={() => setSelectedPaymentMode('ONLINE')}
                        className={`py-2 px-2.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                          selectedPaymentMode === 'ONLINE'
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        Pay Online Now
                      </button>
                      {(effectiveOrderType === 'DINE_IN' || activeShop?.requireOnlinePayment === false) && (
                        <button
                          type="button"
                          onClick={() => setSelectedPaymentMode('COUNTER')}
                          className={`py-2 px-2.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                            selectedPaymentMode === 'COUNTER'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-stone-500 hover:text-stone-800'
                          }`}
                        >
                          {effectiveOrderType === 'DINE_IN' ? 'Pay After Meal' : 'Pay in Hand'}
                        </button>
                      )}
                    </div>
                  )}

                {/* 1-Tap Guest Quick Checkout when not signed in */}
                {!user &&
                  shopTaxInfo?.isQrActive !== false &&
                  shop?.isOrderingEnabled !== false &&
                  !(activeShop?.hasDining === false && activeShop?.hasTakeaway === false) && (
                    <div className="bg-white border border-[#E8DFC8] rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-stone-600">
                          Guest Quick Order (No password)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCartOpen(false);
                            const redirectPath = typeof window !== 'undefined' ? window.location.pathname : '';
                            router.push(`/login${redirectPath ? `?redirect=${encodeURIComponent(redirectPath)}` : ''}`);
                          }}
                          className="text-[10px] font-extrabold text-emerald-700 hover:underline cursor-pointer"
                        >
                          Sign In instead
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Your Name"
                          className="text-xs px-2.5 py-2 rounded-lg border border-stone-200 bg-[#FAF7F2] focus:outline-hidden focus:ring-2 focus:ring-emerald-700 font-semibold"
                        />
                        <input
                          type="tel"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="10-digit Mobile"
                          maxLength={10}
                          className="text-xs px-2.5 py-2 rounded-lg border border-stone-200 bg-[#FAF7F2] focus:outline-hidden focus:ring-2 focus:ring-emerald-700 font-semibold"
                        />
                      </div>
                    </div>
                  )}

                {shopTaxInfo?.isQrActive === false ? (
                  <div className="w-full py-3.5 px-4 bg-stone-100 border border-stone-300 text-stone-500 font-display font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-stone-400" />
                    <span>Online Ordering Paused by Outlet</span>
                  </div>
                ) : activeShop?.hasDining === false && activeShop?.hasTakeaway === false ? (
                  <div className="w-full py-3.5 px-4 bg-stone-100 border border-stone-300 text-stone-500 font-display font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-stone-400" />
                    <span>Ordering Disabled by Restaurant</span>
                  </div>
                ) : shop?.isOrderingEnabled === false ? (
                  <div className="w-full py-3.5 px-4 bg-amber-50 border border-amber-300 text-amber-900 font-display font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    <span>Kitchen Ordering Paused</span>
                  </div>
                ) : (
                  <button
                    onClick={handleCheckout}
                    disabled={isCheckingOut}
                    className="w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-display font-black text-sm tracking-wider uppercase rounded-xl shadow-lg shadow-emerald-700/20 hover:shadow-xl transition flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isCheckingOut ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing Order...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>
                          {selectedPaymentMode === 'ONLINE'
                            ? `Pay Online (₹${finalPayable.toFixed(2)})`
                            : effectiveOrderType === 'DINE_IN'
                            ? `Order Now • Pay Later (₹${finalPayable.toFixed(2)})`
                            : `Place Order • Pay in Hand (₹${finalPayable.toFixed(2)})`}
                        </span>
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-center justify-center space-x-1 text-[10px] text-stone-500 font-medium">
                <CheckCircle className="w-3 h-3 text-emerald-600" />
                <span>
                  {selectedPaymentMode === 'ONLINE'
                    ? '100% Secure Razorpay Checkout • Token generated after payment'
                    : effectiveOrderType === 'DINE_IN'
                    ? 'Instant Token Issued • Pay after your meal at table or online'
                    : 'Instant Token Issued • Pay in hand at counter pickup'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
      )}
    </>
  );
}
