'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { publicApi } from '../../../lib/api';
import { getSocket, joinOrderRoom } from '../../../lib/socket';
import { Order, OrderStatus } from '../../../types';
import Confetti from '../../../components/common/Confetti';
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Bell,
  ShoppingBag,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Receipt,
  Sparkles,
  PartyPopper,
  Camera,
  Star,
  CreditCard,
} from 'lucide-react';
import { FoodStoryData } from '../../../types';
import FoodStoryModal from '../../../components/shop/FoodStoryModal';

const STATUS_STEPS: { status: OrderStatus; label: string; icon: any; desc: string }[] = [
  {
    status: 'CONFIRMED',
    label: 'Order Confirmed',
    icon: CheckCircle2,
    desc: 'Payment verified and sent to the kitchen',
  },
  {
    status: 'PREPARING',
    label: 'Kitchen Preparing',
    icon: ChefHat,
    desc: 'The chef is cooking your meal fresh',
  },
  {
    status: 'READY',
    label: 'Ready for Pickup',
    icon: Bell,
    desc: 'Please collect your order at the counter',
  },
  {
    status: 'COMPLETED',
    label: 'Completed',
    icon: Sparkles,
    desc: 'Thank you for dining with us!',
  },
];

export default function OrderTrackingPage() {
  const params = useParams();
  const orderId = Number(params?.orderId);

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isAlertPlaying, setIsAlertPlaying] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [storyData, setStoryData] = useState<FoodStoryData | null>(null);
  const [isLoadingStory, setIsLoadingStory] = useState(false);

  // Prep countdown, Pay-at-End & Swiggy-style Rating states
  const [minutesLeft, setMinutesLeft] = useState<number | null>(null);
  const [isPayingBill, setIsPayingBill] = useState(false);
  const [ratingValue, setRatingValue] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');

  useEffect(() => {
    const computeEta = () => {
      if (!order?.estimatedReadyAt) {
        setMinutesLeft(order?.estimatedPrepMinutes || null);
        return;
      }
      const diffMs = new Date(order.estimatedReadyAt).getTime() - Date.now();
      setMinutesLeft(Math.max(0, Math.ceil(diffMs / 60000)));
    };
    computeEta();
    const timer = setInterval(computeEta, 15000);
    return () => clearInterval(timer);
  }, [order?.estimatedReadyAt, order?.estimatedPrepMinutes]);

  const handlePayBillNow = async () => {
    if (!order) return;
    if (typeof window === 'undefined' || !(window as any).Razorpay) {
      alert('Payment gateway is still loading. Please try again in a moment.');
      return;
    }
    setIsPayingBill(true);
    try {
      const bill = await publicApi.payBill(order.id);
      const rzp = new (window as any).Razorpay({
        key: bill.razorpayKeyId,
        amount: Math.round(bill.totalAmount * 100),
        currency: bill.currency || 'INR',
        name: order.shop?.name || 'Hotel Kada',
        description: `Bill Settlement • Order #${order.orderCode || order.id}`,
        order_id: bill.razorpayOrderId,
        handler: async (response: any) => {
          try {
            await publicApi.verifyPayment({
              orderId: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            const refreshed = await publicApi.getOrder(order.id);
            setOrder(refreshed.order);
          } catch (verifyErr: any) {
            setErrorMessage(verifyErr?.message || 'Payment verification failed. Please contact the counter.');
          } finally {
            setIsPayingBill(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsPayingBill(false);
          },
        },
        theme: { color: '#047857' },
      });
      rzp.on('payment.failed', (resp: any) => {
        setIsPayingBill(false);
        setErrorMessage(resp?.error?.description || 'Payment failed or was declined. Please try again.');
      });
      rzp.open();
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not initialize payment');
      setIsPayingBill(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setIsSubmittingReview(true);
    setReviewMessage('');
    try {
      const res = await publicApi.submitReview(order.id, {
        rating: ratingValue,
        tags: selectedTags,
        comment: reviewComment.trim() || undefined,
      });
      setOrder({ ...order, review: res.review });
      setReviewMessage('Thanks for rating your experience!');
    } catch (err: any) {
      setReviewMessage(err.message || 'Could not submit rating.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleOpenStory = async () => {
    setIsStoryOpen(true);
    if (!storyData && order) {
      setIsLoadingStory(true);
      try {
        const data = await publicApi.getOrderStoryData(order.id);
        setStoryData(data);
      } catch (err) {
        // Fallback to local order details
        setStoryData({
          customer: {
            name: order.customerName || 'Food Lover',
            profileImage: null,
          },
          restaurant: {
            name: order.shop?.name || 'Restaurant',
            location: order.shop?.address || 'Dine-In',
            logo: order.shop?.logoUrl || null,
          },
          order: {
            id: order.id,
            orderNumber: order.orderCode || String(order.id),
            tokenNumber: order.tokenNumber || `ORD-${order.id}`,
            totalAmount: Number(order.totalAmount ?? order.total ?? 0),
            createdAt: order.createdAt || new Date().toISOString(),
            items: (order.items || []).map((i: any) => ({
              name: i.productName || i.name,
              image: i.product?.imageUrl || i.imageUrl || null,
              quantity: i.quantity || 1,
              unitPrice: Number(i.unitPrice || i.price || 0),
            })),
          },
        });
      } finally {
        setIsLoadingStory(false);
      }
    }
  };

  const playFanfare = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const notes = [
        { freq: 523.25, time: 0, dur: 0.12 },
        { freq: 659.25, time: 0.1, dur: 0.12 },
        { freq: 783.99, time: 0.2, dur: 0.15 },
        { freq: 1046.5, time: 0.32, dur: 0.4 },
      ];
      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, ctx.currentTime + n.time);
        gain.gain.setValueAtTime(0.25, ctx.currentTime + n.time);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + n.time + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + n.time);
        osc.stop(ctx.currentTime + n.time + n.dur);
      });
    } catch (e) {
      // Audio autoplay policy
    }
  };

  useEffect(() => {
    if (!orderId) return;

    // 1. Fetch initial order data
    publicApi
      .getOrder(orderId)
      .then((data) => {
        setOrder(data.order);
        if (data.order?.orderStatus === 'CONFIRMED') {
          setShowCelebration(true);
          playFanfare();
        }
      })
      .catch((err) => {
        setErrorMessage(err.message || 'Failed to load order details');
      })
      .finally(() => {
        setIsLoading(false);
      });

    // 2. Connect to Socket.io and join order room
    joinOrderRoom(orderId);
    const socket = getSocket();

    const handleStatusUpdate = (updatedOrder: any) => {
      const incomingId = updatedOrder?.orderId ?? updatedOrder?.id;
      if (updatedOrder && incomingId === orderId) {
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                ...updatedOrder,
                orderStatus: updatedOrder.status || updatedOrder.orderStatus || prev.orderStatus,
              }
            : updatedOrder
        );
        setLastUpdated(new Date());

        // Play chime and celebrate if ready
        if (updatedOrder.orderStatus === 'READY') {
          setIsAlertPlaying(true);
          setShowCelebration(true);
          try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
            osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
            gain.gain.setValueAtTime(0.3, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.5);
          } catch (e) {
            // Audio autoplay blocked or unsupported
          }
        }
      }
    };

    socket.on('order_status_updated', handleStatusUpdate);

    // 5s fallback polling in case Socket.io is unavailable in serverless environments
    const pollInterval = setInterval(() => {
      publicApi
        .getOrder(orderId)
        .then((res) => {
          if (res?.order) {
            setOrder(res.order);
            setLastUpdated(new Date());
          }
        })
        .catch(() => {});
    }, 5000);

    return () => {
      socket.off('order_status_updated', handleStatusUpdate);
      clearInterval(pollInterval);
    };
  }, [orderId]);

  if (isLoading) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <p className="text-sm font-semibold text-slate-600">
          Loading live ticket and kitchen status...
        </p>
      </div>
    );
  }

  if (errorMessage || !order) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="p-4 bg-rose-100 text-rose-700 rounded-full mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Order Not Found</h2>
        <p className="text-xs text-slate-500 max-w-sm mt-2">{errorMessage}</p>
        <a
          href="/"
          className="mt-6 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
        >
          Back to Home
        </a>
      </div>
    );
  }

  const currentStepIndex = STATUS_STEPS.findIndex(
    (s) => s.status === order.orderStatus
  );

  return (
    <div className="bg-slate-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Celebratory Confetti Burst */}
      {showCelebration && <Confetti durationMs={4500} particleCount={140} />}

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Navigation & Title */}
        <div className="flex items-center justify-between">
          <a
            href={order.shop?.slug ? `/shop/${order.shop.slug}` : '/'}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Menu</span>
          </a>

          <div className="flex items-center gap-2">
            {showCelebration && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                <PartyPopper className="w-3.5 h-3.5 text-amber-600" />
                Payment Confirmed!
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Live Sync Active
            </span>
          </div>
        </div>

        {/* Big Token Number Hero Card */}
        <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-900 rounded-3xl p-7 sm:p-8 text-white shadow-xl shadow-emerald-900/15 text-center relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10">
            <span className="text-xs font-black uppercase tracking-widest text-amber-100 bg-white/20 px-3.5 py-1 rounded-full backdrop-blur-md border border-white/20">
              DAILY ORDER TOKEN
            </span>

            <div className="my-4 font-black text-6xl sm:text-7xl tracking-tight drop-shadow-md font-mono select-all">
              {order.tokenNumber || `ORD-${order.id}`}
            </div>

            <p className="text-xs text-amber-100 font-medium">
              Order #{order.id} • {order.shop?.name || 'Restaurant Outlet'}
              {order.tableNumber ? ` • Table #${order.tableNumber}` : ''}
            </p>

            {/* Estimated Prep Time Pill */}
            {(order.orderStatus === 'CONFIRMED' || order.orderStatus === 'PREPARING') &&
              minutesLeft !== null && (
                <div className="mt-4 inline-flex items-center gap-2 bg-white/20 backdrop-blur-md border border-white/30 px-4 py-2 rounded-2xl text-xs font-extrabold text-white">
                  <Clock className="w-4 h-4 text-amber-200" />
                  <span>
                    {minutesLeft > 0
                      ? `Est. Ready in ~${minutesLeft} mins`
                      : 'Wrapping up in kitchen...'}
                  </span>
                </div>
              )}

            {order.orderStatus === 'READY' && (
              <div className="mt-4 p-3.5 bg-white text-slate-900 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-xl animate-bounce">
                <Bell className="w-5 h-5 text-emerald-700 animate-wiggle" />
                <span>YOUR FOOD IS READY! PLEASE COLLECT AT COUNTER</span>
              </div>
            )}
          </div>
        </div>

        {/* Distinct CANCELLED / Unpaid PENDING Status Banners */}
        {order.orderStatus === 'CANCELLED' && (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl p-4 flex items-start gap-3 shadow-xs">
            <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-black text-sm">Order Cancelled</h4>
              <p className="text-xs text-rose-700 mt-0.5">
                This order was cancelled. Any online payment will be refunded automatically if applicable.
              </p>
            </div>
          </div>
        )}

        {order.orderStatus === 'PENDING' && order.paymentStatus !== 'PAID' && (
          <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-2xl p-4 flex items-start gap-3 shadow-xs">
            <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-black text-sm">Awaiting Payment</h4>
              <p className="text-xs text-amber-800 mt-0.5">
                Complete your payment below to send this order to the kitchen.
              </p>
            </div>
          </div>
        )}

        {/* Minimal Share Food Story Row */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="font-extrabold text-sm text-stone-900 truncate">
                Share Your Food Story
              </h4>
              <p className="text-xs text-stone-500 truncate">
                Download a 9:16 story card for Instagram or WhatsApp
              </p>
            </div>
          </div>

          <button
            onClick={handleOpenStory}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs rounded-xl transition cursor-pointer shrink-0"
          >
            Create Story
          </button>
        </div>

        {/* Live Status Progress Steps */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Live Kitchen Tracker</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          </div>

          <div className="space-y-6 relative before:absolute before:left-5 before:top-4 before:bottom-4 before:w-0.5 before:bg-slate-200">
            {STATUS_STEPS.map((step, idx) => {
              const StepIcon = step.icon;
              const isPassed = currentStepIndex >= idx;
              const isCurrent = currentStepIndex === idx;

              return (
                <div key={step.status} className="relative flex items-start gap-4">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 z-10 transition-all ${
                      isCurrent
                        ? 'bg-emerald-700 text-white shadow-md shadow-emerald-700/30 ring-4 ring-emerald-100 scale-105'
                        : isPassed
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}
                  >
                    <StepIcon className="w-5 h-5" />
                  </div>

                  <div className="pt-1">
                    <h4
                      className={`text-sm font-bold ${
                        isCurrent
                          ? 'text-amber-800'
                          : isPassed
                          ? 'text-slate-900'
                          : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Items Breakdown Snapshot */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-700" />
              <span>Order Summary Snapshot</span>
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-stone-700 bg-stone-100 px-2.5 py-0.5 rounded-full border border-stone-200">
                {order.orderType === 'TAKEAWAY' ? 'Takeaway' : order.tableNumber ? `Dine-In • T#${order.tableNumber}` : 'Dine-In'}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                  order.paymentStatus === 'PAID'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-amber-800 bg-amber-50 border-amber-200'
                }`}
              >
                {order.paymentStatus === 'PAID' ? 'PAID' : 'PAYMENT PENDING'}
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {order.items?.map((item: any) => {
              const lineTotal =
                item.lineTotal !== undefined
                  ? Number(item.lineTotal)
                  : Number(item.unitPrice || item.price || 0) * (item.quantity || 1);
              return (
                <div key={item.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">
                      {item.productName || item.product?.name || 'Item'}
                    </span>
                    <span className="text-slate-400 ml-2">× {item.quantity}</span>
                  </div>
                  <span className="font-bold text-slate-900">₹{lineTotal}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>₹{Number(order.subtotal ?? order.totalAmount ?? order.total ?? 0)}</span>
            </div>
            {order.discountAmount && Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded-lg">
                <span>Discount ({order.discountReason || order.couponCode || 'Reward'})</span>
                <span>-₹{Number(order.discountAmount)}</span>
              </div>
            )}
            {order.taxableAmount && Number(order.taxableAmount) > 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Taxable Amount</span>
                <span>₹{Number(order.taxableAmount).toFixed(2)}</span>
              </div>
            )}
            {order.cgstAmount && Number(order.cgstAmount) > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>CGST ({Number(order.cgstRate || 2.5)}%)</span>
                <span>+₹{Number(order.cgstAmount).toFixed(2)}</span>
              </div>
            )}
            {order.sgstAmount && Number(order.sgstAmount) > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>SGST ({Number(order.sgstRate || 2.5)}%)</span>
                <span>+₹{Number(order.sgstAmount).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-sm text-slate-900 pt-2 border-t border-slate-100">
              <span>{order.paymentStatus === 'PAID' ? 'Total Paid' : 'Total Payable'}</span>
              <span className="text-emerald-700 font-black font-display text-base">
                ₹{Number(order.totalAmount ?? order.total ?? order.subtotal ?? 0).toFixed(2)}
              </span>
            </div>

            {order.paymentStatus !== 'PAID' && order.orderStatus !== 'CANCELLED' && (
              <div className="pt-3">
                <button
                  type="button"
                  onClick={handlePayBillNow}
                  disabled={isPayingBill}
                  className="w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-700/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isPayingBill ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )}
                  <span>
                    Pay Bill Online Now (₹{Number(order.totalAmount ?? order.total ?? 0).toFixed(2)})
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Swiggy-Style Post-Order Rating & Review */}
        {order.orderStatus === 'COMPLETED' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
            {order.review ? (
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-extrabold">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>Rated {order.review.rating}/5</span>
                </div>
                <h3 className="font-black text-slate-900 text-base">Thank you for your feedback!</h3>
                {order.review.comment && (
                  <p className="text-xs text-slate-500 italic">&ldquo;{order.review.comment}&rdquo;</p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="text-center">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                    How was your food?
                  </span>
                  <h3 className="font-black text-slate-900 text-lg mt-0.5">
                    Rate {order.shop?.name || 'this hotel'}
                  </h3>
                </div>

                {/* Star Selector */}
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingValue(star)}
                      className="p-1.5 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= ratingValue
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                {/* Quick Tags */}
                <div className="flex flex-wrap justify-center gap-2">
                  {['Fast Prep', 'Tasty Food', 'Great Packaging', 'Friendly Service', 'Value for Money'].map(
                    (tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            setSelectedTags((prev) =>
                              active ? prev.filter((t) => t !== tag) : [...prev, tag]
                            )
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    }
                  )}
                </div>

                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={2}
                  placeholder="Share anything about the food or speed (optional)..."
                  className="w-full text-xs p-3 rounded-2xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-700"
                />

                {reviewMessage && (
                  <p className="text-xs text-center font-bold text-rose-600">{reviewMessage}</p>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReview ? 'Submitting...' : 'Submit Rating'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Instagram-Style Food Story Modal */}
      <FoodStoryModal
        isOpen={isStoryOpen}
        onClose={() => setIsStoryOpen(false)}
        storyData={storyData}
        isLoading={isLoadingStory}
      />
    </div>
  );
}
