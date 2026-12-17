'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Trash2,
  Package,
  Sliders,
  Image as ImageIcon,
  Upload,
  Tag,
  CheckCircle2,
  Loader2,
  Calendar,
} from 'lucide-react';
import { shopkeeperApi } from '../../lib/api';
import { Branch, Product } from '../../types';

interface BranchAndRulesManagerProps {
  activeBranchId: number | null;
  branches: Branch[];
  products: Product[];
  onBranchesChanged: () => void;
  onSelectBranch: (branchId: number) => void;
}

export default function BranchAndRulesManager({
  activeBranchId,
  branches,
  products,
  onBranchesChanged,
  onSelectBranch,
}: BranchAndRulesManagerProps) {
  const [subTab, setSubTab] = useState<'BRANCHES' | 'CUSTOMIZATIONS' | 'PACKING' | 'TABLES' | 'OFFERS'>('BRANCHES');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string>('');

  // Branches
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('');
  const [cloneFromId, setCloneFromId] = useState<string>('');

  // Packing
  const [packingEnabled, setPackingEnabled] = useState(false);
  const [packingMode, setPackingMode] = useState<'FIXED' | 'ITEM_WISE'>('FIXED');
  const [packingAmount, setPackingAmount] = useState('10');
  const [packingQtyRule, setPackingQtyRule] = useState<'PER_ORDER' | 'PER_UNIT' | 'PER_LINE'>('PER_ORDER');

  // Booking settings & Table Photos
  const [minBookingAmount, setMinBookingAmount] = useState('50');
  const [refundPolicy, setRefundPolicy] = useState<'FULL' | 'PARTIAL' | 'NONE'>('FULL');
  const [refundCutoffHours, setRefundCutoffHours] = useState('2');
  const [tables, setTables] = useState<any[]>([]);

  // Customizations
  const [groups, setGroups] = useState<any[]>([]);
  const [groupName, setGroupName] = useState('');
  const [groupType, setGroupType] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [groupMandatory, setGroupMandatory] = useState(true);
  const [groupMin, setGroupMin] = useState('1');
  const [groupMax, setGroupMax] = useState('3');
  const [groupOptionsText, setGroupOptionsText] = useState('Small:0, Medium:20, Large:40');
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);

  // Offers
  const [offers, setOffers] = useState<any[]>([]);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerType, setOfferType] = useState('DAILY');
  const [offerDiscountType, setOfferDiscountType] = useState<'PERCENT' | 'FIXED'>('PERCENT');
  const [offerValue, setOfferValue] = useState('10');
  const [offerMinOrder, setOfferMinOrder] = useState('0');
  const [offerMaxDiscount, setOfferMaxDiscount] = useState('');
  const [offerMaxCustomers, setOfferMaxCustomers] = useState('');
  const [offerDays, setOfferDays] = useState<number[]>([]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  useEffect(() => {
    if (!activeBranchId) return;
    setLoading(true);
    Promise.all([
      shopkeeperApi.getPackingSettings(activeBranchId).catch(() => null),
      shopkeeperApi.getBookingSettings(activeBranchId).catch(() => null),
      shopkeeperApi.getTables(activeBranchId).catch(() => null),
      shopkeeperApi.getCustomizations(activeBranchId).catch(() => null),
      shopkeeperApi.getOffers(activeBranchId).catch(() => null),
    ])
      .then(([pack, book, tbl, cust, off]) => {
        if (pack?.settings) {
          setPackingEnabled(Boolean(pack.settings.enabled));
          setPackingMode(pack.settings.mode || 'FIXED');
          setPackingAmount(String(pack.settings.amount ?? 0));
          setPackingQtyRule(pack.settings.qtyRule || 'PER_ORDER');
        }
        if (book?.settings) {
          setMinBookingAmount(String(book.settings.minBookingAmount ?? 0));
          setRefundPolicy(book.settings.refundPolicy || 'FULL');
          setRefundCutoffHours(String(book.settings.refundCutoffHours ?? 2));
        }
        if (tbl?.tables) setTables(tbl.tables);
        if (cust?.groups) setGroups(cust.groups);
        if (off?.offers) setOffers(off.offers);
      })
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;
    const res = await shopkeeperApi.createBranch({
      name: newBranchName.trim(),
      address: newBranchAddress.trim() || undefined,
      phone: newBranchPhone.trim() || undefined,
      cloneMenuFromBranchId: cloneFromId ? Number(cloneFromId) : undefined,
    });
    setNewBranchName('');
    setNewBranchAddress('');
    setNewBranchPhone('');
    setCloneFromId('');
    onBranchesChanged();
    if (res?.branch?.id) onSelectBranch(res.branch.id);
    showToast('Branch created successfully');
  };

  const handleSavePacking = async () => {
    await shopkeeperApi.updatePackingSettings({
      branchId: activeBranchId || undefined,
      enabled: packingEnabled,
      mode: packingMode,
      amount: Number(packingAmount || 0),
      qtyRule: packingMode === 'FIXED' ? 'PER_ORDER' : packingQtyRule,
    });
    showToast('Packing charge settings saved');
  };

  const handleSaveBookingSettings = async () => {
    await shopkeeperApi.updateBookingSettings({
      branchId: activeBranchId || undefined,
      minBookingAmount: Number(minBookingAmount || 0),
      refundPolicy,
      refundCutoffHours: Number(refundCutoffHours || 0),
    });
    showToast('Table pre-booking settings saved');
  };

  const handleUploadTablePhoto = async (tableId: number, file: File) => {
    const res = await shopkeeperApi.uploadTablePhoto(tableId, file);
    if (res?.table) {
      setTables((prev) => prev.map((t) => (t.id === tableId ? res.table : t)));
      showToast(`Updated photo for ${res.table.label}`);
    }
  };

  const handleDeleteTablePhoto = async (tableId: number) => {
    const res = await shopkeeperApi.deleteTablePhoto(tableId);
    if (res?.table) {
      setTables((prev) => prev.map((t) => (t.id === tableId ? res.table : t)));
      showToast('Table photo removed (using default image)');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const options = groupOptionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((entry) => {
        const [optName, priceStr] = entry.split(':');
        return {
          name: (optName || '').trim(),
          extraPrice: Number(priceStr || 0) || 0,
          isAvailable: true,
        };
      })
      .filter((o) => o.name);

    const res = await shopkeeperApi.createCustomizationGroup({
      branchId: activeBranchId,
      name: groupName.trim(),
      type: groupType,
      isMandatory: groupMandatory,
      minSelect: Number(groupMin || 0),
      maxSelect: groupType === 'SINGLE' ? 1 : Number(groupMax || 3),
      options,
      productIds: selectedProductIds,
    });
    if (res?.group) {
      setGroups((prev) => [...prev, res.group]);
      setGroupName('');
      setSelectedProductIds([]);
      showToast('Customization group created');
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTitle.trim()) return;
    const res = await shopkeeperApi.createOffer({
      branchId: activeBranchId,
      title: offerTitle.trim(),
      offerType,
      discountType: offerDiscountType,
      discountValue: Number(offerValue || 0),
      minOrderAmount: Number(offerMinOrder || 0),
      maxDiscount: offerMaxDiscount ? Number(offerMaxDiscount) : null,
      maxUsageCount: offerMaxCustomers ? Number(offerMaxCustomers) : null,
      validDays: offerDays,
      isActive: true,
    });
    if (res?.offer) {
      setOffers((prev) => [res.offer, ...prev]);
      setOfferTitle('');
      showToast('Offer created');
    }
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'BRANCHES', label: 'Branches', icon: Building2 },
          { key: 'CUSTOMIZATIONS', label: 'Customizations', icon: Sliders },
          { key: 'PACKING', label: 'Packing Charges', icon: Package },
          { key: 'TABLES', label: 'Table Photos & Deposit', icon: ImageIcon },
          { key: 'OFFERS', label: 'Offers & Discounts', icon: Tag },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSubTab(item.key as any)}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer transition ${
                subTab === item.key
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-stone-700 border-[#E8DFC8] hover:border-emerald-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
          <span>Loading branch configuration...</span>
        </div>
      )}

      {/* 1. BRANCHES */}
      {subTab === 'BRANCHES' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#E8DFC8] p-5 space-y-3">
            <h3 className="text-sm font-black text-stone-900">Your Branches ({branches.length})</h3>
            <div className="space-y-2.5">
              {branches.map((br) => (
                <div
                  key={br.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                    br.id === activeBranchId ? 'border-emerald-600 bg-emerald-50/40' : 'border-[#E8DFC8]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-black text-stone-900">
                      {br.name}{' '}
                      {br.isDefault && (
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full ml-1">
                          Default
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-stone-500">{br.address || 'No address set'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectBranch(br.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      br.id === activeBranchId
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {br.id === activeBranchId ? 'Active' : 'Switch'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateBranch} className="bg-white rounded-2xl border border-[#E8DFC8] p-5 space-y-3">
            <h3 className="text-sm font-black text-stone-900">Add New Branch</h3>
            <input
              type="text"
              required
              value={newBranchName}
              onChange={(e) => setNewBranchName(e.target.value)}
              placeholder="Branch Name (e.g. Anna Nagar Branch) *"
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
            />
            <input
              type="text"
              value={newBranchAddress}
              onChange={(e) => setNewBranchAddress(e.target.value)}
              placeholder="Branch Address"
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
            />
            <input
              type="text"
              value={newBranchPhone}
              onChange={(e) => setNewBranchPhone(e.target.value)}
              placeholder="Branch Phone"
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
            />
            <select
              value={cloneFromId}
              onChange={(e) => setCloneFromId(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-white"
            >
              <option value="">Start with empty menu</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  Clone menu from {b.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full h-11 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Branch</span>
            </button>
          </form>
        </div>
      )}

      {/* 2. CUSTOMIZATIONS */}
      {subTab === 'CUSTOMIZATIONS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleCreateGroup} className="bg-white rounded-2xl border border-[#E8DFC8] p-5 space-y-3">
            <h3 className="text-sm font-black text-stone-900">Create Customization Group</h3>
            <input
              type="text"
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group Name (e.g. Size, Add-ons)"
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={groupType}
                onChange={(e) => setGroupType(e.target.value as 'SINGLE' | 'MULTIPLE')}
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-white"
              >
                <option value="SINGLE">Single Choice (Radio)</option>
                <option value="MULTIPLE">Multiple Choice (Checkbox)</option>
              </select>
              <label className="flex items-center gap-2 text-xs font-bold text-stone-700 px-3 border border-[#E8DFC8] rounded-xl">
                <input
                  type="checkbox"
                  checked={groupMandatory}
                  onChange={(e) => setGroupMandatory(e.target.checked)}
                />
                <span>Mandatory</span>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={0}
                value={groupMin}
                onChange={(e) => setGroupMin(e.target.value)}
                placeholder="Min select"
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
              <input
                type="number"
                min={1}
                value={groupMax}
                onChange={(e) => setGroupMax(e.target.value)}
                placeholder="Max select"
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Options (Name:ExtraPrice, comma-separated)
              </label>
              <input
                type="text"
                value={groupOptionsText}
                onChange={(e) => setGroupOptionsText(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Apply to Menu Items
              </label>
              <div className="max-h-32 overflow-y-auto border border-[#E8DFC8] rounded-xl p-2 space-y-1">
                {products.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-xs text-stone-700">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.includes(p.id)}
                      onChange={(e) =>
                        setSelectedProductIds((prev) =>
                          e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                        )
                      }
                    />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Save Customization Group
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-[#E8DFC8] p-5 space-y-3">
            <h3 className="text-sm font-black text-stone-900">Active Groups ({groups.length})</h3>
            {groups.map((g) => (
              <div key={g.id} className="p-3.5 rounded-xl border border-[#E8DFC8] space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black text-stone-900">
                    {g.name} ({g.type}, {g.isMandatory ? 'Required' : 'Optional'})
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await shopkeeperApi.deleteCustomizationGroup(g.id);
                      setGroups((prev) => prev.filter((x) => x.id !== g.id));
                    }}
                    className="text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(g.options || []).map((opt: any) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={async () => {
                        const res = await shopkeeperApi.toggleCustomizationOption(opt.id, !opt.isAvailable);
                        if (res?.option) {
                          setGroups((prev) =>
                            prev.map((grp) =>
                              grp.id === g.id
                                ? {
                                    ...grp,
                                    options: grp.options.map((o: any) =>
                                      o.id === opt.id ? res.option : o
                                    ),
                                  }
                                : grp
                            )
                          );
                        }
                      }}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer ${
                        opt.isAvailable
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-stone-100 border-stone-200 text-stone-400 line-through'
                      }`}
                    >
                      {opt.name} (+₹{Number(opt.extraPrice)})
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. PACKING CHARGES */}
      {subTab === 'PACKING' && (
        <div className="bg-white rounded-2xl border border-[#E8DFC8] p-5 max-w-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-stone-900">Takeaway Packing Charges</h3>
              <p className="text-xs text-stone-500">Auto-added on takeaway only; dine-in never shows packing.</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={packingEnabled}
                onChange={(e) => setPackingEnabled(e.target.checked)}
              />
              <span>Enabled</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Mode</label>
              <select
                value={packingMode}
                onChange={(e) => setPackingMode(e.target.value as 'FIXED' | 'ITEM_WISE')}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-white"
              >
                <option value="FIXED">Fixed per order</option>
                <option value="ITEM_WISE">Item-wise</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                min={0}
                value={packingAmount}
                onChange={(e) => setPackingAmount(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
            </div>
          </div>

          {packingMode === 'ITEM_WISE' && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Quantity Rule</label>
              <select
                value={packingQtyRule}
                onChange={(e) => setPackingQtyRule(e.target.value as any)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-white"
              >
                <option value="PER_UNIT">Charge per unit</option>
                <option value="PER_LINE">Once per cart line</option>
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleSavePacking}
            className="h-11 px-5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
          >
            Save Packing Settings
          </button>
        </div>
      )}

      {/* 4. TABLE PHOTOS & PRE-BOOKING DEPOSIT */}
      {subTab === 'TABLES' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E8DFC8] p-5 max-w-2xl space-y-3">
            <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span>Table Pre-Booking Amount &amp; Refund Policy</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Minimum Amount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={minBookingAmount}
                  onChange={(e) => setMinBookingAmount(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Refund Policy</label>
                <select
                  value={refundPolicy}
                  onChange={(e) => setRefundPolicy(e.target.value as any)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-white"
                >
                  <option value="FULL">Full Refund</option>
                  <option value="PARTIAL">Partial (50%)</option>
                  <option value="NONE">Non-refundable</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Cutoff (Hours)</label>
                <input
                  type="number"
                  min={0}
                  value={refundCutoffHours}
                  onChange={(e) => setRefundCutoffHours(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveBookingSettings}
              className="h-10 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Save Booking Settings
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tables.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-[#E8DFC8] overflow-hidden">
                <div className="h-36 bg-emerald-50 relative">
                  <img
                    src={t.photoUrl || '/default-table.svg'}
                    alt={t.label}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/default-table.svg';
                    }}
                  />
                </div>
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-900">{t.label}</span>
                    <span className="text-[11px] font-semibold text-stone-500">{t.seats} seats</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 h-9 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t.photoUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadTablePhoto(t.id, f);
                        }}
                      />
                    </label>
                    {t.photoUrl && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTablePhoto(t.id)}
                        className="h-9 px-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. OFFERS & DISCOUNTS */}
      {subTab === 'OFFERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleCreateOffer} className="bg-white rounded-2xl border border-[#E8DFC8] p-5 space-y-3">
            <h3 className="text-sm font-black text-stone-900">Create Offer</h3>
            <input
              type="text"
              required
              value={offerTitle}
              onChange={(e) => setOfferTitle(e.target.value)}
              placeholder="Offer Title (e.g. First 50 Customers 15% Off)"
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={offerType}
                onChange={(e) => setOfferType(e.target.value)}
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-white"
              >
                <option value="DAILY">Daily Offer</option>
                <option value="WEEKLY">Weekly Offer</option>
                <option value="CUSTOMER_COUNT">First N Customers</option>
                <option value="MIN_ORDER">Min Order Value</option>
              </select>
              <select
                value={offerDiscountType}
                onChange={(e) => setOfferDiscountType(e.target.value as 'PERCENT' | 'FIXED')}
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] bg-white"
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FIXED">Fixed (₹)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={1}
                value={offerValue}
                onChange={(e) => setOfferValue(e.target.value)}
                placeholder="Discount Value"
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
              <input
                type="number"
                min={0}
                value={offerMinOrder}
                onChange={(e) => setOfferMinOrder(e.target.value)}
                placeholder="Min Order (₹)"
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={0}
                value={offerMaxDiscount}
                onChange={(e) => setOfferMaxDiscount(e.target.value)}
                placeholder="Max Discount Cap (₹)"
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
              <input
                type="number"
                min={1}
                value={offerMaxCustomers}
                onChange={(e) => setOfferMaxCustomers(e.target.value)}
                placeholder="Max Customer Limit (e.g. 50)"
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    setOfferDays((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    )
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    offerDays.includes(idx)
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-stone-700 border-[#E8DFC8]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="w-full h-11 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Create Offer
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-[#E8DFC8] p-5 space-y-3">
            <h3 className="text-sm font-black text-stone-900">Active &amp; Scheduled Offers ({offers.length})</h3>
            {offers.map((o) => (
              <div key={o.id} className="p-3.5 rounded-xl border border-[#E8DFC8] flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black text-stone-900">{o.title}</p>
                  <p className="text-[11px] text-stone-500">
                    {o.offerType} • {o.discountType === 'PERCENT' ? `${o.discountValue}%` : `₹${o.discountValue}`} off
                    {o.maxUsageCount ? ` • Used ${o.usageCount}/${o.maxUsageCount}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await shopkeeperApi.updateOffer(o.id, { isActive: !o.isActive });
                      if (res?.offer) {
                        setOffers((prev) => prev.map((x) => (x.id === o.id ? res.offer : x)));
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      o.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {o.isActive ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await shopkeeperApi.deleteOffer(o.id);
                      setOffers((prev) => prev.filter((x) => x.id !== o.id));
                    }}
                    className="text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
