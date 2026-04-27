"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import axios from "axios";
import Link from "next/link";
import { useCart } from "../../../context/CartContext";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToCart, removeFromCart, cart } = useCart();
  const [removed, setRemoved] = useState(false);
  const [cartToast, setCartToast] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const router = useRouter();

  const variants = product?.Variants || [];
  const availableSizes = [...new Set(variants.map((v) => v.Size))];
  const selectedVariant = variants.find((v) => v.Size === selectedSize);

  const isInCart = product && cart.find(
    (item) => item.ID === product.ID && item.size === selectedSize
  );

  useEffect(() => {
    axios
      .get(`${API_URL}/api/products/${id}`)
      .then((res) => {
        setProduct(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin inline-block w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full"></div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">Product not found!</h1>
        <Link href="/" className="mt-4 inline-block text-purple-600 hover:underline">
          ← Back to Home
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <Link href="/" className="text-purple-600 hover:underline text-sm">
        ← Back to Products
      </Link>

      <div className="mt-6 grid md:grid-cols-2 gap-10">
        {/* Image */}
        <div className="rounded-2xl overflow-hidden bg-gray-100">
          <img
            src={product.ThumbnailURL}
            alt={product.Name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Details */}
        <div className="flex flex-col justify-center">
          <span className="text-sm font-semibold text-purple-600 uppercase tracking-wider">
            {product.Category}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">{product.Name}</h1>
          <p className="mt-4 text-gray-500 leading-relaxed">{product.Description}</p>
          <p className="mt-6 text-4xl font-extrabold text-gray-900">
            ₹{Number(product.BasePrice).toLocaleString("en-IN")}
          </p>

          {/* Size Selector */}
          {availableSizes.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-semibold text-gray-700 mb-2">Select Size</p>
              <div className="flex gap-2 flex-wrap">
                {availableSizes.map((size) => {
                  const v = variants.find((vr) => vr.Size === size);
                  const outOfStock = v && v.Stock === 0;
                  return (
                    <button
                      key={size}
                      onClick={() => !outOfStock && setSelectedSize(size)}
                      disabled={outOfStock}
                      className={`px-4 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                        outOfStock
                          ? "bg-gray-100 text-gray-300 border-gray-200 cursor-not-allowed line-through"
                          : selectedSize === size
                          ? "bg-purple-600 text-white border-purple-600"
                          : "bg-white text-gray-700 border-gray-300 hover:border-purple-400"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
              {!selectedSize && (
                <p className="text-xs text-red-500 mt-1">Please select a size</p>
              )}
            </div>
          )}

          {/* Selected variant details */}
          {selectedVariant && (
            <div className="mt-3 flex gap-4 text-sm text-gray-500">
              {selectedVariant.Color && <span>Color: <span className="font-medium text-gray-700">{selectedVariant.Color}</span></span>}
              <span>Stock: <span className={`font-medium ${selectedVariant.Stock > 0 ? "text-green-600" : "text-red-500"}`}>{selectedVariant.Stock > 0 ? `${selectedVariant.Stock} left` : "Out of stock"}</span></span>
            </div>
          )}

          {removed ? (
            <span className="mt-8 bg-red-100 text-red-600 px-8 py-3 rounded-full font-semibold w-fit">
              Removed from Cart!
            </span>
          ) : isInCart ? (
            <button
              onClick={() => {
                removeFromCart(product.ID, selectedSize);
                setRemoved(true);
                setTimeout(() => setRemoved(false), 1500);
              }}
              className="mt-8 bg-green-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-red-500 transition-colors w-fit"
            >
              ✓ Added — Click to Remove
            </button>
          ) : (
            <button
              onClick={() => {
                if (availableSizes.length > 0 && !selectedSize) return;
                const stock = selectedVariant ? selectedVariant.Stock : 0;
                addToCart(product, selectedSize, stock);
                setCartToast(true);
                setTimeout(() => setCartToast(false), 4000);
              }}
              disabled={(availableSizes.length > 0 && !selectedSize) || (selectedVariant && selectedVariant.Stock === 0)}
              className={`mt-8 px-8 py-3 rounded-full font-semibold transition-colors w-fit ${
                (availableSizes.length > 0 && !selectedSize) || (selectedVariant && selectedVariant.Stock === 0)
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-purple-600 text-white hover:bg-purple-700"
              }`}
            >
              {selectedVariant && selectedVariant.Stock === 0 ? "Out of Stock" : "Add to Cart"}
            </button>
          )}
        </div>
      </div>

      {/* Cart Toast Notification */}
      {cartToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-[slideUp_0.3s_ease-out]">
          <div className="bg-gray-900 text-white px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-4 max-w-md">
            <span className="text-green-400 text-lg">✓</span>
            <div className="flex-1">
              <p className="text-sm font-medium">Item added to cart!</p>
              <p className="text-xs text-gray-400 mt-0.5">Go to cart to proceed for checkout & payment</p>
            </div>
            <button
              onClick={() => { setCartToast(false); router.push("/cart"); }}
              className="bg-purple-600 text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors whitespace-nowrap"
            >
              Go to Cart →
            </button>
            <button onClick={() => setCartToast(false)} className="text-gray-500 hover:text-white text-sm ml-1">✕</button>
          </div>
        </div>
      )}
    </main>
  );
}
