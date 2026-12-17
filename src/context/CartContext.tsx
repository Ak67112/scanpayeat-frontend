'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem, SelectedCustomizationOption } from '../types';

export function buildCartLineKey(
  productId: number,
  selectedOptions?: SelectedCustomizationOption[],
  notes?: string | null
): string {
  const optIds = (selectedOptions || [])
    .map((o) => o.optionId)
    .sort((a, b) => a - b)
    .join(',');
  const cleanNote = (notes || '').trim().toLowerCase();
  return `${productId}::${optIds}::${cleanNote}`;
}

export function getCartItemUnitPrice(item: CartItem): number {
  const base = Number(item.product.price || 0);
  const extras = (item.selectedOptions || []).reduce(
    (sum, opt) => sum + Number(opt.extraPrice || 0),
    0
  );
  return Math.round((base + extras) * 100) / 100;
}

interface CartContextType {
  items: CartItem[];
  shopId: number | null;
  shopSlug: string | null;
  branchId: number | null;
  branchName: string | null;
  setBranch: (branchId: number | null, branchName?: string | null) => void;
  tableNumber: string | null;
  tableShopSlug: string | null;
  setTableNumber: (table: string | null, forShopSlug?: string | null) => void;
  orderType: 'DINE_IN' | 'TAKEAWAY';
  setOrderType: (type: 'DINE_IN' | 'TAKEAWAY') => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    shopId: number,
    shopSlug: string,
    selectedOptions?: SelectedCustomizationOption[],
    notes?: string | null,
    quantity?: number,
    branchId?: number | null,
    branchName?: string | null
  ) => void;
  removeFromCart: (productIdOrLineKey: number | string) => void;
  updateQuantity: (productIdOrLineKey: number | string, quantity: number) => void;
  clearCart: () => void;
  getItemQuantity: (productId: number) => number;
  subtotal: number;
  totalItems: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [shopId, setShopId] = useState<number | null>(null);
  const [shopSlug, setShopSlug] = useState<string | null>(null);
  const [branchId, setBranchId] = useState<number | null>(null);
  const [branchName, setBranchName] = useState<string | null>(null);
  const [tableNumber, setTableNumber] = useState<string | null>(null);
  const [tableShopSlug, setTableShopSlug] = useState<string | null>(null);
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('hotelkada_cart') || localStorage.getItem('scanpayeat_cart');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.items && Array.isArray(parsed.items)) {
          setItems(
            parsed.items.map((it: CartItem) => ({
              ...it,
              lineKey:
                it.lineKey ||
                buildCartLineKey(it.product.id, it.selectedOptions, it.notes),
            }))
          );
          setShopId(parsed.shopId ?? null);
          setShopSlug(parsed.shopSlug ?? null);
          setBranchId(parsed.branchId ?? null);
          setBranchName(parsed.branchName ?? null);
          if (parsed.tableNumber) setTableNumber(String(parsed.tableNumber));
          if (parsed.tableShopSlug) setTableShopSlug(String(parsed.tableShopSlug));
          if (parsed.orderType === 'TAKEAWAY' || parsed.orderType === 'DINE_IN') {
            setOrderType(parsed.orderType);
          }
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const saveCart = (
    newItems: CartItem[],
    newShopId: number | null,
    newShopSlug: string | null,
    newTable: string | null = tableNumber,
    newOrderType: 'DINE_IN' | 'TAKEAWAY' = orderType,
    newTableShopSlug: string | null = tableShopSlug,
    newBranchId: number | null = branchId,
    newBranchName: string | null = branchName
  ) => {
    setItems(newItems);
    setShopId(newShopId);
    setShopSlug(newShopSlug);
    setTableNumber(newTable);
    setTableShopSlug(newTableShopSlug);
    setOrderType(newOrderType);
    setBranchId(newBranchId);
    setBranchName(newBranchName);
    localStorage.setItem(
      'hotelkada_cart',
      JSON.stringify({
        items: newItems,
        shopId: newShopId,
        shopSlug: newShopSlug,
        branchId: newBranchId,
        branchName: newBranchName,
        tableNumber: newTable,
        tableShopSlug: newTableShopSlug,
        orderType: newOrderType,
      })
    );
  };

  const setBranch = (nextBranchId: number | null, nextBranchName?: string | null) => {
    saveCart(
      items,
      shopId,
      shopSlug,
      tableNumber,
      orderType,
      tableShopSlug,
      nextBranchId,
      nextBranchName ?? null
    );
  };

  const updateTableNumber = (table: string | null, forShopSlug?: string | null) => {
    const resolvedSlug = table === null ? null : forShopSlug !== undefined ? forShopSlug : tableShopSlug;
    saveCart(items, shopId, shopSlug, table, orderType, resolvedSlug, branchId, branchName);
  };

  const updateOrderType = (nextType: 'DINE_IN' | 'TAKEAWAY') => {
    saveCart(items, shopId, shopSlug, tableNumber, nextType, tableShopSlug, branchId, branchName);
  };

  const addToCart = (
    product: Product,
    targetShopId: number,
    targetShopSlug: string,
    selectedOptions: SelectedCustomizationOption[] = [],
    notes: string | null = null,
    qty = 1,
    targetBranchId: number | null = branchId,
    targetBranchName: string | null = branchName
  ) => {
    const lineKey = buildCartLineKey(product.id, selectedOptions, notes);
    const isDifferentShop = shopId !== null && shopId !== targetShopId && items.length > 0;
    const isDifferentBranch =
      !isDifferentShop &&
      branchId !== null &&
      targetBranchId !== null &&
      branchId !== targetBranchId &&
      items.length > 0;

    if (isDifferentShop || isDifferentBranch) {
      const msg = isDifferentShop
        ? 'Your cart contains items from another shop. Clear your cart and start a new order here?'
        : 'Your cart contains items from another branch. Clear your cart and switch to this branch?';
      const confirmReplace = window.confirm(msg);
      if (!confirmReplace) return;
      saveCart(
        [{ lineKey, product, quantity: qty, selectedOptions, notes }],
        targetShopId,
        targetShopSlug,
        isDifferentShop ? null : tableNumber,
        orderType,
        isDifferentShop ? null : tableShopSlug,
        targetBranchId,
        targetBranchName
      );
      setIsCartOpen(true);
      return;
    }

    const existingIndex = items.findIndex(
      (i) => (i.lineKey || buildCartLineKey(i.product.id, i.selectedOptions, i.notes)) === lineKey
    );
    let nextItems: CartItem[];

    if (existingIndex > -1) {
      nextItems = items.map((item, idx) =>
        idx === existingIndex ? { ...item, quantity: item.quantity + qty } : item
      );
    } else {
      nextItems = [...items, { lineKey, product, quantity: qty, selectedOptions, notes }];
    }

    saveCart(
      nextItems,
      targetShopId,
      targetShopSlug,
      tableNumber,
      orderType,
      tableShopSlug,
      targetBranchId,
      targetBranchName
    );
  };

  const matchLine = (item: CartItem, productIdOrLineKey: number | string) => {
    if (typeof productIdOrLineKey === 'string') {
      return (item.lineKey || buildCartLineKey(item.product.id, item.selectedOptions, item.notes)) === productIdOrLineKey;
    }
    return item.product.id === productIdOrLineKey;
  };

  const removeFromCart = (productIdOrLineKey: number | string) => {
    const nextItems = items.filter((i) => !matchLine(i, productIdOrLineKey));
    if (nextItems.length === 0) {
      saveCart([], null, null, tableNumber, orderType, tableShopSlug, branchId, branchName);
    } else {
      saveCart(nextItems, shopId, shopSlug);
    }
  };

  const updateQuantity = (productIdOrLineKey: number | string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productIdOrLineKey);
      return;
    }
    const nextItems = items.map((i) =>
      matchLine(i, productIdOrLineKey) ? { ...i, quantity } : i
    );
    saveCart(nextItems, shopId, shopSlug);
  };

  const clearCart = () => {
    saveCart([], null, null, null, 'DINE_IN', null, branchId, branchName);
    setIsCartOpen(false);
  };

  const getItemQuantity = (productId: number) => {
    return items
      .filter((i) => i.product.id === productId)
      .reduce((sum, i) => sum + i.quantity, 0);
  };

  const subtotal = items.reduce(
    (sum, item) => sum + getCartItemUnitPrice(item) * item.quantity,
    0
  );

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        shopId,
        shopSlug,
        branchId,
        branchName,
        setBranch,
        tableNumber,
        tableShopSlug,
        setTableNumber: updateTableNumber,
        orderType,
        setOrderType: updateOrderType,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getItemQuantity,
        subtotal,
        totalItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
