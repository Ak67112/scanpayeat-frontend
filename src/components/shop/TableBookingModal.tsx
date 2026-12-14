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
  LayoutGrid,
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

  const dateChips = Array.from({ length: 6 }, (_, i) => formatDateOffset(i));
  const visibleSlots = TIME_SLOTS.filter((slot) => !isSlotInPast(slot, bookingDate));

  useEffect(() => {
    if (visibleSlots.length === 0) {
      setSelectedTable(null);
    } else if (!visibleSlots.includes(timeSlot)) {
      setTimeSlot(visibleSlots[0]);
    }
  }, [bookingDate, visibleSlots, timeSlot]);

  if (!isOpen || !shop.hasDining) return null;

  const availableCount = tables.filter((t) => t.status === 'AVAILABLE' && t.seats >= guests).length;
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
        <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/25">
              <Utensils className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black font-display tracking-tight">
                  Reserve Table
                </h2>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/15 text-emerald-100 border border-white/25">
                  Live Map
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 mt-0.5">
                {shop.name} • Pick your preferred table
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
              {/* Date Chips & Guest Count */}
              <div className="bg-white rounded-2xl p-4 border border-[#E8DFC8] space-y-3.5 shadow-2xs">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-black text-stone-700 uppercase tracking-wider mb-2">
                    <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Dining Date</span>
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {dateChips.map((chip) => (
                      <button
                        key={chip.value}
                        type="button"
                        onClick={() => setBookingDate(chip.value)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap border transition cursor-pointer ${
                          bookingDate === chip.value
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                            : 'bg-[#FAF7F2] text-stone-700 border-[#E8DFC8] hover:border-emerald-400'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-black text-stone-700 uppercase tracking-wider mb-2">
                    <Users className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Party Size</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: '2 Guests', value: 2 },
                      { label: '4 Guests', value: 4 },
                      { label: '6 Guests', value: 6 },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setGuests(opt.value)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                          guests === opt.value
                            ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                            : 'bg-[#FAF7F2] text-stone-700 border-[#E8DFC8] hover:border-emerald-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-black text-stone-700 uppercase tracking-wider mb-2">
                    <Clock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Select Arrival Slot</span>
                  </label>
                  {visibleSlots.length === 0 ? (
                    <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                      All slots for today have passed. Please pick Tomorrow above.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {visibleSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTimeSlot(slot)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            timeSlot === slot
                              ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                              : 'bg-white text-stone-700 border-[#E8DFC8] hover:border-emerald-400'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* BookMyShow-style Interactive Floor Preview */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E8DFC8] space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 font-display uppercase tracking-wide flex items-center gap-1.5">
                      <LayoutGrid className="w-4 h-4 text-emerald-700" />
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
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
                    <span className="text-xs font-bold">Checking live table availability...</span>
                  </div>
                ) : (
                  <div className="space-y-4 pt-1">
                    {[
                      { title: '2-Seaters', seats: 2 },
                      { title: '4-Seaters', seats: 4 },
                      { title: 'Family 6+', seats: 6 },
                    ].map((group) => {
                      const groupTables = tables.filter((t) => t.seats === group.seats);
                      if (groupTables.length === 0) return null;
                      return (
                        <div key={group.title} className="space-y-2">
                          <div className="text-[10px] font-black uppercase tracking-wider text-stone-500">
                            {group.title}
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                            {groupTables.map((tbl) => {
                              const fitsGroup = tbl.seats >= guests;
                              const isAvailable = tbl.status === 'AVAILABLE' && fitsGroup;
                              const isSelected = selectedTable === tbl.tableNumber;

                              return (
                                <button
                                  key={tbl.tableNumber}
                                  type="button"
                                  disabled={!isAvailable}
                                  onClick={() => setSelectedTable(tbl.tableNumber)}
                                  className={`relative p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
                                    isSelected
                                      ? 'bg-emerald-700 text-white border-emerald-900 shadow-lg scale-105 cursor-pointer'
                                      : isAvailable
                                      ? 'bg-emerald-50/70 hover:bg-emerald-100 text-emerald-950 border-emerald-400 hover:border-emerald-600 cursor-pointer'
                                      : 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed opacity-65'
                                  }`}
                                >
                                  <span className="font-display font-black text-base leading-none">
                                    {tbl.label}
                                  </span>
                                  <span
                                    className={`text-[9px] font-bold uppercase ${
                                      isSelected
                                        ? 'text-emerald-100'
                                        : isAvailable
                                        ? 'text-emerald-700'
                                        : 'text-stone-400'
                                    }`}
                                  >
                                    {isSelected
                                      ? 'Selected'
                                      : tbl.status !== 'AVAILABLE'
                                      ? tbl.status
                                      : !fitsGroup
                                      ? 'Too Small'
                                      : `${tbl.seats} Seats`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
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
                      className="w-full text-xs px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl text-slate-900 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-700"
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
                      className="w-full text-xs px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl text-slate-900 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-700"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional celebration or seating request (e.g. Birthday table, window corner)"
                  className="w-full text-xs px-3.5 py-2 bg-[#FAF7F2] border border-[#E8DFC8] rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-700"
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
                disabled={isSubmitting || !selectedTable || visibleSlots.length === 0}
                className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-display font-black text-xs sm:text-sm uppercase tracking-wider rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
