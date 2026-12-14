'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem } from '../types';

interface CartContextType {
  items: CartItem[];
  shopId: number | null;
  shopSlug: string | null;
  tableNumber: string | null;
  tableShopSlug: string | null;
  setTableNumber: (table: string | null, forShopSlug?: string | null) => void;
  orderType: 'DINE_IN' | 'TAKEAWAY';
  setOrderType: (type: 'DINE_IN' | 'TAKEAWAY') => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, shopId: number, shopSlug: string) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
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
  const [tableNumber, setTableNumber] = useState<string | null>(null);
  const [tableShopSlug, setTableShopSlug] = useState<string | null>(null);
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    // Restore cart from localStorage
    const saved = localStorage.getItem('hotelkada_cart') || localStorage.getItem('scanpayeat_cart');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.items && Array.isArray(parsed.items)) {
          setItems(parsed.items);
          setShopId(parsed.shopId ?? null);
          setShopSlug(parsed.shopSlug ?? null);
          if (parsed.tableNumber) {
            setTableNumber(String(parsed.tableNumber));
          }
          if (parsed.tableShopSlug) {
            setTableShopSlug(String(parsed.tableShopSlug));
          }
          if (parsed.orderType === 'TAKEAWAY' || parsed.orderType === 'DINE_IN') {
            setOrderType(parsed.orderType);
          }
        }
      } catch (e) {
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
    newTableShopSlug: string | null = tableShopSlug
  ) => {
    setItems(newItems);
    setShopId(newShopId);
    setShopSlug(newShopSlug);
    setTableNumber(newTable);
    setTableShopSlug(newTableShopSlug);
    setOrderType(newOrderType);
    localStorage.setItem(
      'hotelkada_cart',
      JSON.stringify({
        items: newItems,
        shopId: newShopId,
        shopSlug: newShopSlug,
        tableNumber: newTable,
        tableShopSlug: newTableShopSlug,
        orderType: newOrderType,
      })
    );
  };

  const updateTableNumber = (table: string | null, forShopSlug?: string | null) => {
    const resolvedSlug = table === null ? null : forShopSlug !== undefined ? forShopSlug : tableShopSlug;
    setTableNumber(table);
    setTableShopSlug(resolvedSlug);
    saveCart(items, shopId, shopSlug, table, orderType, resolvedSlug);
  };

  const updateOrderType = (nextType: 'DINE_IN' | 'TAKEAWAY') => {
    setOrderType(nextType);
    saveCart(items, shopId, shopSlug, tableNumber, nextType, tableShopSlug);
  };

  const addToCart = (product: Product, targetShopId: number, targetShopSlug: string) => {
    // If cart has items from another shop, confirm replace
    if (shopId !== null && shopId !== targetShopId && items.length > 0) {
      const confirmReplace = window.confirm(
        'Your cart contains items from another shop. Clear your cart and start a new order at this shop?'
      );
      if (!confirmReplace) return;
      saveCart([{ product, quantity: 1 }], targetShopId, targetShopSlug, null, orderType, null);
      setIsCartOpen(true);
      return;
    }

    const existingIndex = items.findIndex((i) => i.product.id === product.id);
    let nextItems: CartItem[];

    if (existingIndex > -1) {
      nextItems = items.map((item, idx) =>
        idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      nextItems = [...items, { product, quantity: 1 }];
    }

    saveCart(nextItems, targetShopId, targetShopSlug);
  };

  const removeFromCart = (productId: number) => {
    const nextItems = items.filter((i) => i.product.id !== productId);
    if (nextItems.length === 0) {
      saveCart([], null, null);
    } else {
      saveCart(nextItems, shopId, shopSlug);
    }
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const nextItems = items.map((i) =>
      i.product.id === productId ? { ...i, quantity } : i
    );
    saveCart(nextItems, shopId, shopSlug);
  };

  const clearCart = () => {
    saveCart([], null, null, null, 'DINE_IN', null);
    setIsCartOpen(false);
  };

  const getItemQuantity = (productId: number) => {
    const item = items.find((i) => i.product.id === productId);
    return item ? item.quantity : 0;
  };

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        shopId,
        shopSlug,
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
