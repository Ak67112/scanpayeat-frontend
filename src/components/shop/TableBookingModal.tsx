'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  Loader2,
  Utensils,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { publicApi } from '../../lib/api';
import { Shop, TableAvailabilityItem, TableBooking } from '../../types';
import { useAuth } from '../../context/AuthContext';

interface TableBookingModalProps {
  shop: Shop;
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

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function TableBookingModal({
  shop,
  isOpen,
  onClose,
  onBooked,
  initialSelectedTable = null,
}: TableBookingModalProps) {
  const { user } = useAuth();
  const [bookingDate, setBookingDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState('07:30 PM');
  const [tables, setTables] = useState<TableAvailabilityItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<number | null>(initialSelectedTable);
  const [guests, setGuests] = useState(2);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      .getTableAvailability(shop.slug, bookingDate, timeSlot)
      .then((res) => {
        if (!cancelled) {
          setTables(res.tables || []);
          // Clear selected table if it is already booked/occupied for the chosen slot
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
  }, [isOpen, shop.slug, shop.hasDining, bookingDate, timeSlot]);

  if (!isOpen || !shop.hasDining) return null;

  const availableCount = tables.filter((t) => t.status === 'AVAILABLE').length;
  const bookedCount = tables.filter((t) => t.status !== 'AVAILABLE').length;

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable) {
      setErrorMsg('Please select an available table from the floor preview.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and mobile number.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const res = await publicApi.bookDiningTable(shop.slug, {
        tableNumber: selectedTable,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        guests,
        bookingDate,
        timeSlot,
        notes: notes.trim() || undefined,
      });
      setConfirmedBooking(res.booking);
      onBooked?.(res.booking);
    } catch (err: any) {
      setErrorMsg(err.message || 'Table booking failed. Please try another table or slot.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-[#E8DFC8] max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-red-800 via-red-700 to-amber-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/25">
              <Utensils className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black font-display tracking-tight">
                  Book Dining Table
                </h2>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/20 text-amber-100 border border-white/30">
                  Live Seat Preview
                </span>
              </div>
              <p className="text-xs text-red-100 mt-0.5">
                {shop.name} • Pick your preferred table like movie seat booking
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmedBooking(null);
              onClose();
            }}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 bg-[#FAF7F2]">
          {confirmedBooking ? (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-emerald-200 text-center space-y-4 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Table Reserved
                </span>
                <h3 className="text-2xl font-black text-slate-900 font-display mt-2">
                  Table #{confirmedBooking.tableNumber} Booked!
                </h3>
                <p className="text-xs text-stone-600 mt-1">
                  Booking #{confirmedBooking.id} confirmed for {confirmedBooking.customerName}
                </p>
              </div>

              <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-stone-400 uppercase block">Date</span>
                  <span className="font-black text-slate-900">{confirmedBooking.bookingDate}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-stone-400 uppercase block">Time Slot</span>
                  <span className="font-black text-slate-900">{confirmedBooking.timeSlot}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-stone-400 uppercase block">Guests</span>
                  <span className="font-black text-slate-900">{confirmedBooking.guests} People</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  onClose();
                }}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition cursor-pointer"
              >
                Done &amp; Continue Ordering
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmBooking} className="space-y-5">
              {/* Date & Time Slot Selector */}
              <div className="bg-white rounded-2xl p-4 border border-[#E8DFC8] space-y-3 shadow-2xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1.5">
                      <Calendar className="w-3.5 h-3.5 text-red-700" />
                      <span>Dining Date</span>
                    </label>
                    <input
                      type="date"
                      min={getTodayDateString()}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full text-xs px-3.5 py-2 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-red-700"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1.5">
                      <Users className="w-3.5 h-3.5 text-red-700" />
                      <span>Number of Guests</span>
                    </label>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full text-xs px-3.5 py-2 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-red-700"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((g) => (
                        <option key={g} value={g}>
                          {g} {g === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-black text-stone-700 uppercase tracking-wider mb-2">
                    <Clock className="w-3.5 h-3.5 text-red-700" />
                    <span>Select Arrival Slot</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTimeSlot(slot)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          timeSlot === slot
                            ? 'bg-red-700 text-white border-red-700 shadow-xs'
                            : 'bg-white text-stone-700 border-[#E8DFC8] hover:border-red-400'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* BookMyShow-style Interactive Floor Preview */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E8DFC8] space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 font-display uppercase tracking-wide flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>Dining Hall Floor Preview</span>
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      {availableCount} available • {bookedCount} booked/occupied
                    </p>
                  </div>

                  {/* Legend */}
                  <div className="flex items-center gap-3 text-[10px] font-bold">
                    <span className="flex items-center gap-1 text-emerald-700">
                      <span className="w-3 h-3 rounded bg-emerald-100 border-2 border-emerald-500 inline-block" />
                      Available
                    </span>
                    <span className="flex items-center gap-1 text-amber-800">
                      <span className="w-3 h-3 rounded bg-amber-500 border-2 border-amber-700 inline-block" />
                      Selected
                    </span>
                    <span className="flex items-center gap-1 text-stone-500">
                      <span className="w-3 h-3 rounded bg-stone-200 border-2 border-stone-400 inline-block" />
                      Booked
                    </span>
                  </div>
                </div>

                {/* Kitchen / Stage Indicator (BookMyShow "Screen This Way" style) */}
                <div className="mx-auto max-w-xs text-center">
                  <div className="h-2 bg-gradient-to-r from-transparent via-amber-400 to-transparent rounded-full mb-1" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-stone-400">
                    Open Kitchen &amp; Main Entrance Side
                  </span>
                </div>

                {isLoadingTables ? (
                  <div className="py-10 flex flex-col items-center justify-center text-stone-500 gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-red-700" />
                    <span className="text-xs font-bold">Checking live table availability...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-1">
                    {tables.map((tbl) => {
                      const isAvailable = tbl.status === 'AVAILABLE';
                      const isSelected = selectedTable === tbl.tableNumber;

                      return (
                        <button
                          key={tbl.tableNumber}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => setSelectedTable(tbl.tableNumber)}
                          className={`relative p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
                            isSelected
                              ? 'bg-amber-500 text-white border-amber-700 shadow-lg scale-105 cursor-pointer'
                              : isAvailable
                              ? 'bg-emerald-50/70 hover:bg-emerald-100 text-emerald-950 border-emerald-400 hover:border-emerald-600 cursor-pointer'
                              : 'bg-stone-100 text-stone-400 border-stone-300 cursor-not-allowed opacity-70'
                          }`}
                        >
                          {/* Top decorative chairs */}
                          <div className="flex gap-1.5">
                            <span className={`w-3 h-1 rounded-full ${isSelected ? 'bg-amber-200' : isAvailable ? 'bg-emerald-400' : 'bg-stone-300'}`} />
                            <span className={`w-3 h-1 rounded-full ${isSelected ? 'bg-amber-200' : isAvailable ? 'bg-emerald-400' : 'bg-stone-300'}`} />
                          </div>

                          <span className="font-display font-black text-base leading-none mt-0.5">
                            {tbl.label}
                          </span>
                          <span className={`text-[9px] font-bold uppercase ${isSelected ? 'text-amber-100' : isAvailable ? 'text-emerald-700' : 'text-stone-400'}`}>
                            {isSelected ? 'Selected' : isAvailable ? `${tbl.seats} Seats` : tbl.status}
                          </span>

                          {/* Bottom decorative chairs */}
                          <div className="flex gap-1.5 mt-0.5">
                            <span className={`w-3 h-1 rounded-full ${isSelected ? 'bg-amber-200' : isAvailable ? 'bg-emerald-400' : 'bg-stone-300'}`} />
                            <span className={`w-3 h-1 rounded-full ${isSelected ? 'bg-amber-200' : isAvailable ? 'bg-emerald-400' : 'bg-stone-300'}`} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Guest Info */}
              <div className="bg-white rounded-2xl p-4 border border-[#E8DFC8] space-y-3 shadow-2xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1">
                      Guest Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full text-xs px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl text-slate-900 font-medium focus:outline-hidden focus:ring-2 focus:ring-red-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full text-xs px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl text-slate-900 font-medium focus:outline-hidden focus:ring-2 focus:ring-red-700"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional celebration or seating request (e.g. Birthday table, window corner)"
                  className="w-full text-xs px-3.5 py-2 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-red-700"
                />
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !selectedTable}
                className="w-full py-3.5 bg-gradient-to-r from-red-700 to-amber-700 hover:from-red-800 hover:to-amber-800 text-white font-display font-black text-xs sm:text-sm uppercase tracking-wider rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Confirming Table #{selectedTable}...</span>
                  </>
                ) : selectedTable ? (
                  <span>
                    Confirm Pre-Booking for Table #{selectedTable} ({timeSlot})
                  </span>
                ) : (
                  <span>Select an Available Table Above</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
