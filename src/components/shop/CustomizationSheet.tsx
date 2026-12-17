'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, Minus, Check, AlertCircle } from 'lucide-react';
import { Product, SelectedCustomizationOption } from '../../types';

interface CustomizationSheetProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    product: Product,
    selectedOptions: SelectedCustomizationOption[],
    notes: string,
    quantity: number
  ) => void;
}

export default function CustomizationSheet({
  product,
  isOpen,
  onClose,
  onConfirm,
}: CustomizationSheetProps) {
  const [selectedIds, setSelectedIds] = useState<Record<number, number[]>>({});
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  const groups = useMemo(() => product?.customizationGroups || [], [product]);

  useEffect(() => {
    if (!product || !isOpen) return;
    const defaults: Record<number, number[]> = {};
    for (const g of product.customizationGroups || []) {
      defaults[g.id] = [];
    }
    setSelectedIds(defaults);
    setNotes('');
    setQuantity(1);
  }, [product, isOpen]);

  const validation = useMemo(() => {
    for (const g of groups) {
      const chosen = selectedIds[g.id] || [];
      const minRequired = g.isMandatory ? Math.max(1, g.minSelect || 1) : g.minSelect || 0;
      if (chosen.length < minRequired) {
        return {
          valid: false,
          missingGroup: g.name,
        };
      }
    }
    return { valid: true, missingGroup: null };
  }, [groups, selectedIds]);

  const selectedOptions = useMemo(() => {
    const list: SelectedCustomizationOption[] = [];
    for (const g of groups) {
      const chosenSet = new Set(selectedIds[g.id] || []);
      for (const opt of g.options) {
        if (chosenSet.has(opt.id)) {
          list.push({
            groupId: g.id,
            groupName: g.name,
            optionId: opt.id,
            optionName: opt.name,
            extraPrice: Number(opt.extraPrice || 0),
          });
        }
      }
    }
    return list;
  }, [groups, selectedIds]);

  const unitTotal = useMemo(() => {
    if (!product) return 0;
    const extras = selectedOptions.reduce((sum, o) => sum + Number(o.extraPrice || 0), 0);
    return Math.round((Number(product.price) + extras) * 100) / 100;
  }, [product, selectedOptions]);

  const lineTotal = Math.round(unitTotal * quantity * 100) / 100;

  if (!isOpen || !product) return null;

  const handleToggleOption = (groupId: number, optionId: number, type: 'SINGLE' | 'MULTIPLE', maxSelect: number) => {
    setSelectedIds((prev) => {
      const current = prev[groupId] || [];
      if (type === 'SINGLE') {
        return { ...prev, [groupId]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      const effectiveMax = Math.max(1, maxSelect || 10);
      if (current.length >= effectiveMax) {
        return prev; // Max enforced in UI
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FAF7F2] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E8DFC8] max-h-[88vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-white border-b border-[#E8DFC8]">
          <div className="flex items-center gap-3 min-w-0">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#E8DFC8]"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 font-black flex items-center justify-center shrink-0">
                {product.name.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-base font-black text-stone-900 truncate">{product.name}</h3>
              <p className="text-xs font-semibold text-emerald-800">Base price ₹{Number(product.price)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Close customization"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {groups.map((group) => {
            const chosen = selectedIds[group.id] || [];
            const maxLimit = group.type === 'SINGLE' ? 1 : Math.max(1, group.maxSelect || group.options.length);
            const helperText =
              group.type === 'SINGLE'
                ? 'Choose 1'
                : `Select up to ${maxLimit}`;

            return (
              <div
                key={group.id}
                className="bg-white rounded-2xl border border-[#E8DFC8] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-stone-900">
                      {group.name}{' '}
                      {group.isMandatory && (
                        <span className="text-[11px] font-bold text-rose-600">(Required)</span>
                      )}
                    </h4>
                    <p className="text-[11px] text-stone-500 font-medium">{helperText}</p>
                  </div>
                  {group.type === 'MULTIPLE' && (
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      {chosen.length}/{maxLimit}
                    </span>
                  )}
                </div>

                <div className="divide-y divide-[#F3EDE0]">
                  {group.options.map((opt) => {
                    const isSelected = chosen.includes(opt.id);
                    const isMaxBlocked =
                      group.type === 'MULTIPLE' && !isSelected && chosen.length >= maxLimit;
                    const disabled = !opt.isAvailable || isMaxBlocked;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          handleToggleOption(group.id, opt.id, group.type, group.maxSelect)
                        }
                        className={`w-full min-h-[44px] py-2.5 flex items-center justify-between gap-3 text-left transition ${
                          !opt.isAvailable
                            ? 'opacity-50 cursor-not-allowed'
                            : isMaxBlocked
                            ? 'opacity-60 cursor-not-allowed'
                            : 'cursor-pointer hover:bg-[#FAF7F2]/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-stone-800 block truncate">
                            {opt.name}
                          </span>
                          {!opt.isAvailable && (
                            <span className="text-[11px] font-medium text-stone-400">
                              Unavailable at the moment
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-bold text-stone-700">
                            + ₹{Number(opt.extraPrice || 0)}
                          </span>
                          <span
                            className={`w-5 h-5 flex items-center justify-center border-2 transition ${
                              group.type === 'SINGLE' ? 'rounded-full' : 'rounded-md'
                            } ${
                              isSelected
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'border-stone-300 bg-white'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Special Instructions */}
          <div className="bg-white rounded-2xl border border-[#E8DFC8] p-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-stone-800">
                Special instructions (optional)
              </label>
              <span className="text-[10px] text-stone-400">{notes.length}/200</span>
            </div>
            <input
              type="text"
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Less spicy, no onion, extra sauce..."
              className="w-full min-h-[44px] text-xs px-3 py-2.5 rounded-xl border border-[#E8DFC8] focus:outline-hidden focus:ring-2 focus:ring-emerald-600 bg-[#FAF7F2] text-stone-900 placeholder:text-stone-400"
            />
          </div>

          {!validation.valid && (
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Please select required option for {validation.missingGroup}</span>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="p-4 bg-white border-t border-[#E8DFC8] flex items-center gap-3">
          <div className="flex items-center border border-[#E8DFC8] rounded-xl bg-[#FAF7F2] h-11">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-11 h-11 flex items-center justify-center text-stone-700 hover:text-emerald-800 cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-7 text-center text-sm font-black text-stone-900">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-11 h-11 flex items-center justify-center text-stone-700 hover:text-emerald-800 cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!validation.valid}
            onClick={() => {
              onConfirm(product, selectedOptions, notes.trim(), quantity);
              onClose();
            }}
            className="flex-1 h-11 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-black text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Add Item</span>
            <span>|</span>
            <span>₹{lineTotal}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
