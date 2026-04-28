"use client";

import { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  // Reload cart from localStorage on page refresh
  useEffect(() => {
    const saved = localStorage.getItem("cart");
    if (saved) setCart(JSON.parse(saved));
  }, []);

  // Save to localStorage whenever cart changes
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product, size = "", maxStock = 0) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.ID === product.ID && item.size === size);
      if (existing) {
        if (maxStock > 0 && existing.qty >= maxStock) return prev;
        return prev.map((item) =>
          item.ID === product.ID && item.size === size ? { ...item, qty: item.qty + 1, maxStock } : item
        );
      }
      return [...prev, { ...product, size, qty: 1, maxStock }];
    });
  };

  const removeFromCart = (productId, size = "") => {
    setCart((prev) => prev.filter((item) => !(item.ID === productId && item.size === size)));
  };

  const updateQty = (productId, size, qty) => {
    if (qty <= 0) {
      removeFromCart(productId, size);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.ID === productId && item.size === size) {
          const max = item.maxStock || 0;
          const newQty = max > 0 ? Math.min(qty, max) : qty;
          return { ...item, qty: newQty };
        }
        return item;
      })
    );
  };

  const clearCart = () => setCart([]);

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + Number(item.BasePrice) * item.qty,
    0
  );

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, updateQty, clearCart, totalItems, totalPrice }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
