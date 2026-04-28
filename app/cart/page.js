"use client";

import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

export default function CartPage() {
  const { cart, removeFromCart, updateQty, clearCart, totalItems, totalPrice } = useCart();
  const { token } = useAuth();
  const router = useRouter();
  const [codWarning, setCodWarning] = useState(false);

  if (cart.length === 0) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Your Cart is Empty</h1>
        <p className="text-gray-500 mb-6">Looks like you haven't added anything yet.</p>
        <Link
          href="/"
          className="inline-block bg-purple-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-purple-700 transition-colors"
        >
          Browse Products
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Shopping Cart ({totalItems} items)</h1>
        <button
          onClick={clearCart}
          className="text-red-500 hover:text-red-700 text-sm font-medium"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cart.map((item) => (
            <div
              key={`${item.ID}-${item.size}`}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex gap-4"
            >
              {/* Image */}
              <img
                src={item.ThumbnailURL}
                alt={item.Name}
                className="w-24 h-24 rounded-lg object-cover flex-shrink-0"
              />

              {/* Details */}
              <div className="flex-1">
                <div className="flex justify-between">
                  <div>
                    <span className="text-xs font-semibold text-purple-600 uppercase">
                      {item.Category}
                    </span>
                    <h2 className="text-lg font-bold text-gray-900">{item.Name}</h2>
                    {item.size && (
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        Size: {item.size}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => removeFromCart(item.ID, item.size)}
                    className="text-red-400 hover:text-red-600 text-sm"
                  >
                    ✕
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  {/* Quantity Controls */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQty(item.ID, item.size, item.qty - 1)}
                      className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 text-lg"
                    >
                      −
                    </button>
                    <span className="font-semibold text-gray-900 w-6 text-center">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => updateQty(item.ID, item.size, item.qty + 1)}
                      disabled={item.maxStock > 0 && item.qty >= item.maxStock}
                      className={`w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-lg ${
                        item.maxStock > 0 && item.qty >= item.maxStock
                          ? "opacity-40 cursor-not-allowed"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      +
                    </button>
                    {item.maxStock > 0 && item.qty >= item.maxStock && (
                      <span className="text-xs text-red-500 ml-1">Max {item.maxStock}</span>
                    )}
                  </div>

                  {/* Price */}
                  <span className="text-lg font-extrabold text-gray-900">
                    ₹{(Number(item.BasePrice) * item.qty).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 h-fit sticky top-24">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>

          <div className="space-y-3 text-sm">
            {cart.map((item) => (
              <div key={`${item.ID}-${item.size}`} className="flex justify-between text-gray-600">
                <span>
                  {item.Name}{item.size ? ` (${item.size})` : ""} × {item.qty}
                </span>
                <span>₹{(Number(item.BasePrice) * item.qty).toLocaleString("en-IN")}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-200 mt-4 pt-4">
            <div className="flex justify-between text-lg font-bold text-gray-900">
              <span>Total</span>
              <span>₹{totalPrice.toLocaleString("en-IN")}</span>
            </div>
          </div>

          <button
            onClick={() => {
              if (!token) {
                router.push("/login");
              } else {
                if (totalPrice < 500) {
                  setCodWarning(true);
                  setTimeout(() => {
                    setCodWarning(false);
                    router.push("/checkout");
                  }, 3000);
                  return;
                }
                router.push("/checkout");
              }
            }}
            className="w-full mt-6 bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors"
          >
            Proceed to Checkout
          </button>

          <Link
            href="/"
            className="block text-center mt-3 text-purple-600 hover:underline text-sm"
          >
            ← Continue Shopping
          </Link>
        </div>
      </div>

      {/* COD Warning Popup */}
      {codWarning && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-[slideUp_0.3s_ease-out]">
          <div className="bg-gray-900 text-white px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 max-w-md">
            <span className="text-yellow-400 text-lg">💡</span>
            <div>
              <p className="text-sm font-medium">Cash on Delivery not available</p>
              <p className="text-xs text-gray-400 mt-0.5">Orders below ₹500 can only be paid via UPI. Add more items to unlock COD.</p>
            </div>
            <button
              onClick={() => { setCodWarning(false); router.push("/checkout"); }}
              className="bg-purple-600 text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors whitespace-nowrap"
            >
              Continue →
            </button>
            <button onClick={() => setCodWarning(false)} className="text-gray-500 hover:text-white text-sm ml-1">✕</button>
          </div>
        </div>
      )}
    </main>
  );
}
