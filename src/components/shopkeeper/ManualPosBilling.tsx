'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Loader2,
  Receipt,
  Utensils,
  ShoppingBag,
  Banknote,
  Smartphone,
  CreditCard,
  Clock,
  Eye,
  X,
} from 'lucide-react';
import {
  Branch,
  Category,
  Order,
  PackingSettings,
  Product,
  SelectedCustomizationOption,
  ShopTaxSettings,
} from '../../types';
import { shopkeeperApi } from '../../lib/api';
import {
  buildThermalReceiptHtml,
  printThermalReceipt,
  ThermalHotelHeader,
  ThermalPaperWidth,
} from '../../lib/thermalPrint';
import CustomizationSheet from '../shop/CustomizationSheet';

interface PosBillItem {
  lineKey: string;
  product: Product;
  quantity: number;
  selectedOptions: SelectedCustomizationOption[];
  notes: string;
}

interface ManualPosBillingProps {
  products: Product[];
  categories: Category[];
  activeBranchId: number | null;
  branches: Branch[];
  hotelHeader: ThermalHotelHeader;
  taxSettings: ShopTaxSettings | null;
  packingSettings?: PackingSettings | null;
  hasDining?: boolean;
  tableCount?: number;
  onOrderCreated: (order: Order) => void;
  onNotify: (type: 'CREATE' | 'UPDATE' | 'DELETE' | 'ERROR', title: string, message?: string) => void;
}

function buildPosKey(productId: number, options: SelectedCustomizationOption[], note: string) {
  const ids = options
    .map((o) => o.optionId)
    .sort((a, b) => a - b)
    .join(',');
  return `${productId}::${ids}::${note.trim().toLowerCase()}`;
}

export default function ManualPosBilling({
  products,
  categories,
  activeBranchId,
  branches,
  hotelHeader,
  taxSettings,
  packingSettings,
  hasDining = false,
  tableCount = 0,
  onOrderCreated,
  onNotify,
}: ManualPosBillingProps) {
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'ALL'>('ALL');
  const [billItems, setBillItems] = useState<PosBillItem[]>([]);
  const [orderType, setOrderType] = useState<'TAKEAWAY' | 'DINE_IN'>('TAKEAWAY');
  const [tableNumber, setTableNumber] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD' | 'COUNTER'>('CASH');
  const [markCompleted, setMarkCompleted] = useState(false);
  const [applyPacking, setApplyPacking] = useState(true);
  const [discountType, setDiscountType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [discountValue, setDiscountValue] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [billNotes, setBillNotes] = useState('');
  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>('58mm');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === activeBranchId) || null,
    [branches, activeBranchId]
  );

  const resolvedHotelHeader: ThermalHotelHeader = useMemo(
    () => ({
      ...hotelHeader,
      branchName: activeBranch?.name || hotelHeader.branchName,
      address: activeBranch?.address || hotelHeader.address,
      phone: activeBranch?.phone || hotelHeader.phone,
      gstEnabled: Boolean(taxSettings?.gstEnabled),
      gstNumber: taxSettings?.gstNumber || hotelHeader.gstNumber,
    }),
    [hotelHeader, activeBranch, taxSettings]
  );

  const availableProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isAvailable) return false;
      if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return p.name.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, selectedCategoryId, search]);

  const addProductToBill = (
    product: Product,
    selectedOptions: SelectedCustomizationOption[] = [],
    notes = '',
    qty = 1
  ) => {
    const key = buildPosKey(product.id, selectedOptions, notes);
    setBillItems((prev) => {
      const idx = prev.findIndex((i) => i.lineKey === key);
      if (idx > -1) {
        return prev.map((it, i) =>
          i === idx ? { ...it, quantity: it.quantity + qty } : it
        );
      }
      return [
        ...prev,
        {
          lineKey: key,
          product,
          quantity: qty,
          selectedOptions,
          notes,
        },
      ];
    });
  };

  const handleProductTap = (product: Product) => {
    if (product.customizationGroups && product.customizationGroups.length > 0) {
      setCustomizingProduct(product);
    } else {
      addProductToBill(product);
    }
  };

  const updateLineQty = (lineKey: string, qty: number) => {
    if (qty <= 0) {
      setBillItems((prev) => prev.filter((i) => i.lineKey !== lineKey));
      return;
    }
    setBillItems((prev) =>
      prev.map((i) => (i.lineKey === lineKey ? { ...i, quantity: qty } : i))
    );
  };

  const totals = useMemo(() => {
    const subtotal = billItems.reduce((sum, item) => {
      const extras = item.selectedOptions.reduce((s, o) => s + Number(o.extraPrice || 0), 0);
      return sum + (Number(item.product.price) + extras) * item.quantity;
    }, 0);

    const rawDiscount = Math.max(0, Number(discountValue || 0));
    const discountAmount = Math.min(
      subtotal,
      discountType === 'PERCENT'
        ? Math.round(((subtotal * rawDiscount) / 100) * 100) / 100
        : Math.round(rawDiscount * 100) / 100
    );

    let packingCharge = 0;
    if (orderType === 'TAKEAWAY' && applyPacking && packingSettings?.enabled) {
      if (packingSettings.mode === 'FIXED') {
        packingCharge = Math.max(0, Number(packingSettings.amount || 0));
      } else {
        for (const it of billItems) {
          const per =
            it.product.packingCharge !== undefined && it.product.packingCharge !== null
              ? Number(it.product.packingCharge)
              : Number(packingSettings.amount || 0);
          if (per <= 0) continue;
          packingCharge +=
            packingSettings.qtyRule === 'PER_LINE' ? per : per * it.quantity;
        }
      }
    }

    const taxable = Math.max(0, subtotal - discountAmount + packingCharge);
    const gstOn = Boolean(taxSettings?.gstEnabled);
    const cgst = gstOn
      ? Math.round(((taxable * Number(taxSettings?.cgstRate ?? 2.5)) / 100) * 100) / 100
      : 0;
    const sgst = gstOn
      ? Math.round(((taxable * Number(taxSettings?.sgstRate ?? 2.5)) / 100) * 100) / 100
      : 0;
    const total = Math.round((taxable + cgst + sgst) * 100) / 100;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      discountAmount,
      packingCharge: Math.round(packingCharge * 100) / 100,
      cgst,
      sgst,
      total,
    };
  }, [billItems, discountValue, discountType, orderType, applyPacking, packingSettings, taxSettings]);

  const buildPreviewOrder = (): Order => {
    const nowIso = new Date().toISOString();
    return {
      id: 0,
      orderCode: 'PREVIEW',
      shopId: 0,
      tokenNumber: '01',
      orderStatus: 'CONFIRMED',
      paymentStatus: paymentMethod === 'COUNTER' ? 'PENDING' : 'PAID',
      paymentMethod,
      orderType,
      tableNumber: orderType === 'DINE_IN' ? tableNumber : null,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim() || null,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      cgstRate: taxSettings?.gstEnabled ? Number(taxSettings.cgstRate ?? 2.5) : 0,
      sgstRate: taxSettings?.gstEnabled ? Number(taxSettings.sgstRate ?? 2.5) : 0,
      cgstAmount: totals.cgst,
      sgstAmount: totals.sgst,
      tax: totals.cgst + totals.sgst,
      totalAmount: totals.total,
      notes: billNotes.trim() || null,
      createdAt: nowIso,
      updatedAt: nowIso,
      items: billItems.map((it, idx) => {
        const extras = it.selectedOptions.reduce((s, o) => s + Number(o.extraPrice || 0), 0);
        const unit = Number(it.product.price) + extras;
        return {
          id: idx + 1,
          orderId: 0,
          productId: it.product.id,
          productName: it.product.name,
          unitPrice: unit,
          quantity: it.quantity,
          lineTotal: unit * it.quantity,
          customizations: it.selectedOptions,
          notes: it.notes || null,
        };
      }),
    };
  };

  const handleCreateBill = async (shouldPrint: boolean) => {
    if (billItems.length === 0) {
      onNotify('ERROR', 'Empty Bill', 'Add at least one item before generating a bill.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await shopkeeperApi.createManualOrder({
        branchId: activeBranchId || undefined,
        orderType,
        tableNumber: orderType === 'DINE_IN' ? tableNumber : undefined,
        paymentMethod,
        paymentStatus: paymentMethod === 'COUNTER' ? 'PENDING' : 'PAID',
        markCompleted,
        applyPackingCharge: applyPacking,
        discountType: Number(discountValue) > 0 ? discountType : undefined,
        discountValue: Number(discountValue) > 0 ? Number(discountValue) : 0,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: billNotes.trim() || undefined,
        items: billItems.map((it) => ({
          productId: it.product.id,
          quantity: it.quantity,
          selectedOptionIds: it.selectedOptions.map((o) => o.optionId),
          notes: it.notes || undefined,
        })),
      });

      const created = res.order;
      setLastOrder(created);
      onOrderCreated(created);

      // Reset bill for next walk-in customer
      setBillItems([]);
      setDiscountValue('');
      setCustomerName('');
      setCustomerPhone('');
      setBillNotes('');

      onNotify(
        'CREATE',
        `Bill #${created.tokenNumber || created.orderCode} Saved!`,
        `Total ₹${Number(created.totalAmount).toFixed(2)}`
      );

      if (shouldPrint) {
        printThermalReceipt(created, resolvedHotelHeader, paperWidth);
      }
    } catch (err: any) {
      onNotify('ERROR', 'Billing Failed', err.message || 'Could not create manual bill.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT: Fast Menu Picker (7 cols) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes for manual billing..."
              className="w-full h-10 pl-9 pr-3 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-600 text-slate-900"
            />
          </div>

          {lastOrder && (
            <button
              type="button"
              onClick={() => printThermalReceipt(lastOrder, resolvedHotelHeader, paperWidth)}
              className="h-10 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Reprint Last (#{lastOrder.tokenNumber || lastOrder.orderCode})</span>
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('ALL')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer transition ${
              selectedCategoryId === 'ALL'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
            }`}
          >
            All ({products.filter((p) => p.isAvailable).length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer transition ${
                selectedCategoryId === cat.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Dish Grid */}
        {availableProducts.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No matching available dishes found.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[62vh] overflow-y-auto pr-1">
            {availableProducts.map((p) => {
              const inBillQty = billItems
                .filter((i) => i.product.id === p.id)
                .reduce((s, i) => s + i.quantity, 0);

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleProductTap(p)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between min-h-[88px] relative ${
                    inBillQty > 0
                      ? 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-500/20'
                      : 'border-slate-200 bg-white hover:border-emerald-400 hover:bg-slate-50/60'
                  }`}
                >
                  {inBillQty > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-5 h-5 px-1.5 rounded-full bg-emerald-700 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                      {inBillQty}
                    </span>
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                      {p.name}
                    </p>
                    {p.customizationGroups && p.customizationGroups.length > 0 && (
                      <span className="text-[10px] font-semibold text-emerald-700">
                        Customisable
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-800">
                      ₹{Number(p.price)}
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT: Live POS Bill & Thermal Print (5 cols) */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Counter Bill</h3>
              <p className="text-[11px] text-slate-500">
                Header: {resolvedHotelHeader.name}
              </p>
            </div>
          </div>

          {/* Paper Width Toggle (58mm / 80mm) */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            {(['58mm', '80mm'] as ThermalPaperWidth[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPaperWidth(w)}
                className={`px-2 py-1 rounded-md text-[10px] font-black cursor-pointer transition ${
                  paperWidth === w
                    ? 'bg-white text-emerald-800 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Order Type + Table */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setOrderType('TAKEAWAY')}
            className={`h-9 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
              orderType === 'TAKEAWAY'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Takeaway</span>
          </button>
          <button
            type="button"
            onClick={() => setOrderType('DINE_IN')}
            className={`h-9 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
              orderType === 'DINE_IN'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Dine-In</span>
          </button>
        </div>

        {orderType === 'DINE_IN' && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700 shrink-0">Table #:</label>
            {hasDining && tableCount > 0 ? (
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="flex-1 h-9 px-2.5 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                {Array.from({ length: tableCount }, (_, i) => String(i + 1)).map((num) => (
                  <option key={num} value={num}>
                    Table {num}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="e.g. 1"
                className="flex-1 h-9 px-2.5 text-xs border border-slate-200 rounded-xl"
              />
            )}
          </div>
        )}

        {/* Bill Lines */}
        <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl px-3">
          {billItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Tap dishes on the left to build a bill.
            </div>
          ) : (
            billItems.map((item) => {
              const extras = item.selectedOptions.reduce((s, o) => s + Number(o.extraPrice || 0), 0);
              const unit = Number(item.product.price) + extras;
              return (
                <div key={item.lineKey} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.product.name}</p>
                    {item.selectedOptions.length > 0 && (
                      <p className="text-[10px] text-emerald-700 truncate">
                        {item.selectedOptions.map((o) => o.optionName).join(', ')}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500">
                      ₹{unit} × {item.quantity} = <strong className="text-slate-900">₹{(unit * item.quantity).toFixed(2)}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateLineQty(item.lineKey, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-black">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateLineQty(item.lineKey, item.quantity + 1)}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLineQty(item.lineKey, 0)}
                      className="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Optional Customer, Discount & Notes */}
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Guest Name (opt.)"
            className="h-9 px-2.5 text-xs border border-slate-200 rounded-xl"
          />
          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Phone (opt.)"
            className="h-9 px-2.5 text-xs border border-slate-200 rounded-xl"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as 'FIXED' | 'PERCENT')}
            className="h-9 px-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
          >
            <option value="FIXED">Disc ₹</option>
            <option value="PERCENT">Disc %</option>
          </select>
          <input
            type="number"
            min={0}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            placeholder="0"
            className="h-9 px-2.5 text-xs border border-slate-200 rounded-xl"
          />
          <input
            type="text"
            value={billNotes}
            onChange={(e) => setBillNotes(e.target.value)}
            placeholder="Kitchen note..."
            className="h-9 px-2.5 text-xs border border-slate-200 rounded-xl"
          />
        </div>

        {orderType === 'TAKEAWAY' && packingSettings?.enabled && (
          <label className="flex items-center justify-between text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <span>Include Takeaway Packing Charge</span>
            <input
              type="checkbox"
              checked={applyPacking}
              onChange={(e) => setApplyPacking(e.target.checked)}
            />
          </label>
        )}

        {/* Payment Method */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { key: 'CASH', label: 'Cash', icon: Banknote },
            { key: 'UPI', label: 'UPI', icon: Smartphone },
            { key: 'CARD', label: 'Card', icon: CreditCard },
            { key: 'COUNTER', label: 'Pay Later', icon: Clock },
          ].map((pm) => {
            const Icon = pm.icon;
            return (
              <button
                key={pm.key}
                type="button"
                onClick={() => setPaymentMethod(pm.key as any)}
                className={`py-2 px-1 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition ${
                  paymentMethod === pm.key
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{pm.label}</span>
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
          <input
            type="checkbox"
            checked={markCompleted}
            onChange={(e) => setMarkCompleted(e.target.checked)}
          />
          <span>Mark order completed immediately (skip KDS queue)</span>
        </label>

        {/* Summary */}
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-bold">₹{totals.subtotal.toFixed(2)}</span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>Discount</span>
              <span>-₹{totals.discountAmount.toFixed(2)}</span>
            </div>
          )}
          {totals.packingCharge > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Packing</span>
              <span>+₹{totals.packingCharge.toFixed(2)}</span>
            </div>
          )}
          {(totals.cgst > 0 || totals.sgst > 0) && (
            <div className="flex justify-between text-slate-600">
              <span>GST (CGST+SGST)</span>
              <span>+₹{(totals.cgst + totals.sgst).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-black text-slate-900 pt-1.5 border-t border-slate-200">
            <span>Grand Total</span>
            <span className="text-emerald-800">₹{totals.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={billItems.length === 0}
            onClick={() =>
              setPreviewHtml(
                buildThermalReceiptHtml(buildPreviewOrder(), resolvedHotelHeader, paperWidth)
              )
            }
            className="h-11 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            title="Preview 58mm/80mm Thermal Receipt"
          >
            <Eye className="w-4 h-4" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting || billItems.length === 0}
            onClick={() => handleCreateBill(false)}
            className="h-11 px-3.5 rounded-xl border border-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-black cursor-pointer disabled:opacity-40"
          >
            Save
          </button>

          <button
            type="button"
            disabled={isSubmitting || billItems.length === 0}
            onClick={() => handleCreateBill(true)}
            className="flex-1 h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Printer className="w-4 h-4" />
                <span>Save &amp; Print ({paperWidth})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Customization Bottom Sheet */}
      <CustomizationSheet
        product={customizingProduct}
        isOpen={Boolean(customizingProduct)}
        onClose={() => setCustomizingProduct(null)}
        onConfirm={(prod, opts, note, qty) => {
          addProductToBill(prod, opts, note, qty);
        }}
      />

      {/* Live 58mm/80mm Receipt Preview Modal */}
      {previewHtml && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewHtml(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <span className="text-xs font-black text-slate-900">
                {paperWidth} Thermal Receipt Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewHtml(null)}
                className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex justify-center max-h-[70vh] overflow-y-auto">
              <iframe
                title="Thermal Receipt Preview"
                srcDoc={previewHtml}
                className="bg-white shadow-md rounded border border-slate-200"
                style={{ width: paperWidth === '58mm' ? '240px' : '320px', height: '420px' }}
              />
            </div>
            <div className="p-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewHtml(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewHtml(null);
                  handleCreateBill(true);
                }}
                className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save &amp; Print Now</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
