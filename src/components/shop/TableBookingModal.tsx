'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { publicApi } from '../../lib/api';
import { Shop, TableAvailabilityItem, TableBooking } from '../../types';
import { useAuth } from '../../context/AuthContext';

interface TableBookingModalProps {
  shop: Shop;
  branchId?: number | null;
  branchName?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onBooked?: (booking: TableBooking) => void;
  initialSelectedTable?: number | null;
}

const TIME_SLOTS = [
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '04:30 PM',
  '06:30 PM',
  '07:30 PM',
  '08:30 PM',
  '09:30 PM',
];

function formatDateOffset(offsetDays: number): { value: string; label: string } {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const value = `${y}-${m}-${day}`;
  if (offsetDays === 0) return { value, label: 'Today' };
  if (offsetDays === 1) return { value, label: 'Tomorrow' };
  const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
  return { value, label };
}

function getTodayDateString(): string {
  return formatDateOffset(0).value;
}

function isSlotInPast(slot: string, dateStr: string): boolean {
  if (dateStr !== getTodayDateString()) return false;
  const match = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return false;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && hours !== 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  const slotTime = new Date();
  slotTime.setHours(hours, mins, 0, 0);
  return slotTime.getTime() <= Date.now();
}

export default function TableBookingModal({
  shop,
  branchId = null,
  branchName = null,
  isOpen,
  onClose,
  onBooked,
  initialSelectedTable = null,
}: TableBookingModalProps) {
  const { user } = useAuth();
  const [bookingDate, setBookingDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState('07:30 PM');
  const [tables, setTables] = useState<TableAvailabilityItem[]>([]);
  const [minBookingAmount, setMinBookingAmount] = useState<number>(0);
  const [refundPolicy, setRefundPolicy] = useState<string>('FULL');
  const [resolvedBranchName, setResolvedBranchName] = useState<string>(branchName || 'Main Branch');
  const [selectedTable, setSelectedTable] = useState<number | null>(initialSelectedTable);
  const [guests, setGuests] = useState(2);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<TableBooking | null>(null);

  useEffect(() => {
    if (user) {
      if (!customerName && user.name) setCustomerName(user.name);
      if (!customerPhone && (user.mobile || user.phone)) setCustomerPhone(user.mobile || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    if (!isOpen || !shop.hasDining) return;

    let cancelled = false;
    setIsLoadingTables(true);
    setErrorMsg('');

    publicApi
      .getTableAvailability(shop.slug, bookingDate, timeSlot, branchId)
      .then((res) => {
        if (!cancelled) {
          setTables(res.tables || []);
          setMinBookingAmount(Number(res.bookingSettings?.minBookingAmount || 0));
          setRefundPolicy(res.bookingSettings?.refundPolicy || 'FULL');
          if (res.branch?.name) setResolvedBranchName(res.branch.name);
          if (selectedTable) {
            const match = (res.tables || []).find((t) => t.tableNumber === selectedTable);
            if (!match || match.status !== 'AVAILABLE') {
              setSelectedTable(null);
            }
          }
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setErrorMsg(err.message || 'Could not load table layout');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTables(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, shop.slug, shop.hasDining, bookingDate, timeSlot, branchId]);

  if (!isOpen) return null;

  const dateOptions = [formatDateOffset(0), formatDateOffset(1), formatDateOffset(2)];

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable) {
      setErrorMsg('Please select an available table.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and 10-digit mobile number.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const res = await publicApi.bookDiningTable(shop.slug, {
        tableNumber: selectedTable,
        branchId: branchId || undefined,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        guests,
        bookingDate,
        timeSlot,
        notes: notes.trim() || undefined,
      });

      if (res.requiresPayment && res.razorpayOrderId && res.key) {
        const RazorpaySDK = (window as any).Razorpay;
        if (!RazorpaySDK) {
          await publicApi.failTableBooking(shop.slug, res.booking.id).catch(() => {});
          setErrorMsg('Payment gateway is loading. Please try again.');
          setIsSubmitting(false);
          return;
        }

        const rzp = new RazorpaySDK({
          key: res.key,
          amount: Math.round(Number(res.amount || minBookingAmount) * 100),
          currency: res.currency || 'INR',
          name: shop.name,
          description: `Table #${selectedTable} Pre-Booking (${resolvedBranchName})`,
          order_id: res.razorpayOrderId,
          prefill: {
            name: customerName.trim(),
            contact: customerPhone.trim(),
          },
          theme: { color: '#047857' },
          handler: async (response: any) => {
            try {
              const verified = await publicApi.verifyTableBooking(shop.slug, {
                bookingId: res.booking.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              setConfirmedBooking(verified.booking);
              if (onBooked) onBooked(verified.booking);
            } catch (err: any) {
              setErrorMsg(err.message || 'Payment verification failed');
            } finally {
              setIsSubmitting(false);
            }
          },
          modal: {
            ondismiss: async () => {
              await publicApi.failTableBooking(shop.slug, res.booking.id).catch(() => {});
              setErrorMsg('Payment cancelled. Table slot has been released.');
              setIsSubmitting(false);
            },
          },
        });

        rzp.on('payment.failed', async () => {
          await publicApi.failTableBooking(shop.slug, res.booking.id).catch(() => {});
          setErrorMsg('Payment failed. Table slot has been released.');
          setIsSubmitting(false);
        });

        rzp.open();
        return;
      }

      setConfirmedBooking(res.booking);
      if (onBooked) onBooked(res.booking);
      setIsSubmitting(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not complete table booking.');
      setIsSubmitting(false);
    }
  };

  const handleCancelConfirmed = async () => {
    if (!confirmedBooking) return;
    setIsCancelling(true);
    try {
      const res = await publicApi.cancelTableBooking(shop.slug, confirmedBooking.id, {
        customerPhone,
        reason: 'Cancelled by customer',
      });
      setConfirmedBooking(res.booking);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not cancel booking');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FAF7F2] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E8DFC8] max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Emerald Header (Page 6 Wireframe) */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black tracking-tight">Book a Table</h2>
            <p className="text-xs text-emerald-100 font-medium">
              {shop.name} • Branch: {resolvedBranchName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
            aria-label="Close table booking"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {confirmedBooking ? (
            <div className="bg-white rounded-2xl border border-[#E8DFC8] p-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-black text-stone-900">
                  {confirmedBooking.status === 'CANCELLED'
                    ? 'Booking Cancelled'
                    : `Table #${confirmedBooking.tableNumber} Confirmed`}
                </h3>
                <p className="text-xs text-stone-600 mt-1">
                  {confirmedBooking.bookingDate} at {confirmedBooking.timeSlot} • {confirmedBooking.guests} Guests
                </p>
                {Number(confirmedBooking.bookingAmount || 0) > 0 && (
                  <p className="text-xs font-bold text-emerald-800 mt-1">
                    Booking Deposit: ₹{Number(confirmedBooking.bookingAmount)} ({confirmedBooking.paymentStatus})
                  </p>
                )}
                {confirmedBooking.status === 'CANCELLED' &&
                  Number(confirmedBooking.refundAmount || 0) > 0 && (
                    <p className="text-xs font-bold text-amber-700 mt-1">
                      Refund ₹{Number(confirmedBooking.refundAmount)} ({confirmedBooking.refundStatus})
                    </p>
                  )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                {confirmedBooking.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={isCancelling}
                    onClick={handleCancelConfirmed}
                    className="flex-1 h-11 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition cursor-pointer"
                  >
                    {isCancelling ? 'Cancelling...' : `Cancel Booking (${refundPolicy} Refund)`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedBooking(null);
                    onClose();
                  }}
                  className="flex-1 h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form id="table-booking-form" onSubmit={handleConfirmBooking} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Date & Time */}
              <div className="bg-white rounded-2xl border border-[#E8DFC8] p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-black text-stone-900 uppercase tracking-wider">
                  <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Date &amp; Time</span>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {dateOptions.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setBookingDate(d.value)}
                      className={`min-h-[44px] px-4 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
                        bookingDate === d.value
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                          : 'bg-[#FAF7F2] text-stone-700 border-[#E8DFC8] hover:border-emerald-400'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 flex-wrap">
                  {TIME_SLOTS.map((slot) => {
                    const past = isSlotInPast(slot, bookingDate);
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={past}
                        onClick={() => setTimeSlot(slot)}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold transition border ${
                          past
                            ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed'
                            : timeSlot === slot
                            ? 'bg-emerald-700 text-white border-emerald-700 cursor-pointer'
                            : 'bg-white text-stone-700 border-[#E8DFC8] hover:border-emerald-400 cursor-pointer'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2-Column Visual Table Picker with Photos */}
              <div className="bg-white rounded-2xl border border-[#E8DFC8] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Choose your table</span>
                  </span>
                  <span className="text-[11px] font-semibold text-stone-500">
                    {tables.filter((t) => t.status === 'AVAILABLE').length} available
                  </span>
                </div>

                {isLoadingTables ? (
                  <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="h-32 rounded-2xl bg-stone-100 animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {tables.map((t) => {
                      const available = t.status === 'AVAILABLE';
                      const isSelected = selectedTable === t.tableNumber;
                      return (
                        <button
                          key={t.tableNumber}
                          type="button"
                          disabled={!available}
                          onClick={() => setSelectedTable(t.tableNumber)}
                          className={`rounded-2xl overflow-hidden border-2 text-left transition ${
                            !available
                              ? 'opacity-60 border-stone-200 bg-stone-50 cursor-not-allowed'
                              : isSelected
                              ? 'border-emerald-700 ring-2 ring-emerald-500/25 bg-emerald-50/40 cursor-pointer'
                              : 'border-[#E8DFC8] bg-white hover:border-emerald-400 cursor-pointer'
                          }`}
                        >
                          <div className="h-24 w-full bg-emerald-50 overflow-hidden relative">
                            <img
                              src={t.photoUrl || '/default-table.svg'}
                              alt={t.label}
                              loading="lazy"
                              className={`w-full h-full object-cover ${!available ? 'grayscale' : ''}`}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = '/default-table.svg';
                              }}
                            />
                            {!available && (
                              <span className="absolute top-2 right-2 text-[10px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full">
                                {t.status === 'BOOKED' ? 'Booked' : 'Occupied'}
                              </span>
                            )}
                          </div>
                          <div className="p-2.5 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-black text-stone-900">{t.label}</p>
                              <p className="text-[11px] font-medium text-stone-500">
                                {t.seats} seats
                              </p>
                            </div>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Guest Details */}
              <div className="bg-white rounded-2xl border border-[#E8DFC8] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Guest Details</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 4, 6].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGuests(g)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          guests === g
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-[#FAF7F2] text-stone-700 border-[#E8DFC8]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Name *"
                    className="w-full min-h-[44px] text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-[#FAF7F2] text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-600"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-Digit Mobile *"
                    className="w-full min-h-[44px] text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-[#FAF7F2] text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <input
                  type="text"
                  maxLength={200}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Special request (window seat, birthday, etc.)"
                  className="w-full min-h-[44px] text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-[#FAF7F2] text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </form>
          )}
        </div>

        {/* Sticky Bottom Bar (Page 6 Wireframe) */}
        {!confirmedBooking && (
          <div className="p-4 bg-white border-t border-[#E8DFC8] flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                Booking amount
              </p>
              <p className="text-xl font-black text-stone-900">
                {minBookingAmount > 0 ? `₹${minBookingAmount}` : 'Free'}
              </p>
            </div>
            <button
              type="submit"
              form="table-booking-form"
              disabled={isSubmitting || !selectedTable}
              className="flex-1 max-w-[230px] h-12 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-black text-sm rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span>{minBookingAmount > 0 ? 'Pay & Confirm' : 'Confirm Table'}</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
