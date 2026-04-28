"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function WishlistPage() {
  const { token, authLoading } = useAuth();
  const { addToCart, cart } = useCart();
  const router = useRouter();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      router.push("/login");
      return;
    }
    fetchWishlist();
  }, [token, authLoading]);

  const fetchWishlist = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setWishlist(res.data);
    } catch (err) {
      console.error("Failed to fetch wishlist:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId) => {
    setRemovingId(productId);
    try {
      await axios.delete(`${API_URL}/api/wishlist/${productId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setWishlist((prev) => prev.filter((item) => item.ProductID !== productId));
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to remove");
    } finally {
      setRemovingId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin inline-block w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full"></div>
        <p className="mt-4 text-gray-500">Loading wishlist...</p>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8 flex items-center gap-2">
        ❤️ My Wishlist
        {wishlist.length > 0 && (
          <span className="text-base font-normal text-gray-500">({wishlist.length} items)</span>
        )}
      </h1>

      {wishlist.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-6xl mb-4">💔</p>
          <p className="text-gray-500 mb-6">Your wishlist is empty.</p>
          <Link href="/" className="inline-block bg-purple-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-purple-700">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {wishlist.map((item) => {
            const isInCart = cart.find((c) => c.ID === item.ProductID);
            return (
              <div key={item.ID} className="group bg-white rounded-lg hover:shadow-md transition-shadow duration-200 overflow-hidden border border-gray-100 relative">
                {/* Remove button */}
                <button
                  onClick={() => handleRemove(item.ProductID)}
                  disabled={removingId === item.ProductID}
                  className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-white/90 shadow flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors"
                  title="Remove from wishlist"
                >
                  {removingId === item.ProductID ? (
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-red-500 rounded-full animate-spin"></div>
                  ) : (
                    "❤️"
                  )}
                </button>

                {/* Product Image */}
                <Link href={`/products/${item.ProductID}`}>
                  <div className="aspect-square overflow-hidden bg-white p-4">
                    <img
                      src={item.ThumbnailURL}
                      alt={item.Name}
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-110"
                    />
                  </div>
                </Link>

                {/* Product Info */}
                <div className="p-3 border-t border-gray-50">
                  <Link href={`/products/${item.ProductID}`}>
                    <h2 className="text-sm text-gray-800 truncate hover:text-purple-600">{item.Name}</h2>
                  </Link>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-lg font-bold text-gray-900">
                      ₹{Number(item.BasePrice).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 mt-1 block">{item.Category}</span>
                  <div className="mt-2">
                    <button
                      onClick={() => router.push(`/products/${item.ProductID}`)}
                      className="w-full bg-purple-600 text-white text-xs py-1.5 rounded font-medium hover:bg-purple-700 transition-colors"
                    >
                      {isInCart ? "✓ In Cart — View" : "View Product"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
