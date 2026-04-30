"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedGender, setSelectedGender] = useState("All");
  const [priceFilter, setPriceFilter] = useState("All");
  const { addToCart, removeFromCart, cart } = useCart();
  const { isAdmin, token } = useAuth();
  const [removedId, setRemovedId] = useState(null);
  const [cartToast, setCartToast] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const router = useRouter();

  const handleAddToCart = (product) => {
    addToCart(product);
    setCartToast(true);
    setTimeout(() => setCartToast(false), 4000);
  };

  useEffect(() => {
    axios
      .get(`${API_URL}/api/products`)
      .then((res) => {
        setProducts(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Products fetch error:", err.response?.data || err.message);
        setError("Unable to load products. Please try again later.");
        setLoading(false);
      });
  }, []);

  // Fetch wishlist if logged in
  useEffect(() => {
    if (!token) return;
    axios.get(`${API_URL}/api/wishlist`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setWishlist(res.data.map((w) => w.ProductID)))
      .catch(() => {});
  }, [token]);

  const toggleWishlist = async (productId) => {
    if (!token) { router.push("/login"); return; }
    if (wishlist.includes(productId)) {
      try {
        await axios.delete(`${API_URL}/api/wishlist/${productId}`, { headers: { Authorization: `Bearer ${token}` } });
        setWishlist((prev) => prev.filter((id) => id !== productId));
      } catch {}
    } else {
      try {
        await axios.post(`${API_URL}/api/wishlist`, { ProductID: productId }, { headers: { Authorization: `Bearer ${token}` } });
        setWishlist((prev) => [...prev, productId]);
      } catch {}
    }
  };

  // Get unique categories (filtered by selected gender)
  const categories = ["All", ...new Set(
    products
      .filter((p) => selectedGender === "All" || (p.Gender || "Unisex") === selectedGender)
      .map((p) => p.Category)
      .filter(Boolean)
  )];

  // Get unique genders
  const genders = ["All", ...new Set(products.map((p) => p.Gender || "Unisex").filter(Boolean))];

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.Name?.toLowerCase().includes(search.toLowerCase()) ||
      p.Description?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || p.Category === selectedCategory;
    const matchesGender = selectedGender === "All" || (p.Gender || "Unisex") === selectedGender;
    const price = Number(p.BasePrice);
    const matchesPrice =
      priceFilter === "All" ||
      (priceFilter === "under500" && price < 500) ||
      (priceFilter === "500to1000" && price >= 500 && price <= 1000) ||
      (priceFilter === "above1000" && price > 1000);
    return matchesSearch && matchesCategory && matchesGender && matchesPrice;
  });

  // Group filtered products by Gender -> Category
  const groupedByGender = {};
  filteredProducts.forEach((p) => {
    const gender = p.Gender || "Unisex";
    if (!groupedByGender[gender]) groupedByGender[gender] = {};
    const cat = p.Category || "Other";
    if (!groupedByGender[gender][cat]) groupedByGender[gender][cat] = [];
    groupedByGender[gender][cat].push(p);
  });

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin inline-block w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full"></div>
        <p className="mt-4 text-gray-500">Loading products...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-red-500 text-lg">{error}</p>
      </main>
    );
  }

  return (
    <main className="bg-gray-50 min-h-screen">
      {/* Flipkart-style Search Bar */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="relative max-w-2xl mx-auto">
            <input
              type="text"
              placeholder="Search for products, brands and more"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-lg bg-gray-100 focus:bg-white border border-transparent focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all text-sm"
            />
            <svg className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Gender Strip */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-2 py-3 overflow-x-auto scrollbar-hide">
            {genders.map((g) => {
              const genderEmoji = { All: "🛍️", Men: "👔", Women: "👗", Kids: "🧒", Unisex: "✨" }[g] || "🏷️";
              return (
                <button
                  key={g}
                  onClick={() => { setSelectedGender(g); setSelectedCategory("All"); }}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
                    selectedGender === g
                      ? "bg-purple-600 text-white shadow-md shadow-purple-200"
                      : "bg-gray-100 text-gray-600 hover:bg-purple-50 hover:text-purple-600"
                  }`}
                >
                  <span>{genderEmoji}</span>
                  {g}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Flipkart-style Category Strip */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-8 overflow-x-auto py-4 scrollbar-hide">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex flex-col items-center gap-1.5 min-w-fit group transition-all ${
                  selectedCategory === cat ? "scale-105" : ""
                }`}
              >
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl transition-all ${
                  selectedCategory === cat
                    ? "bg-purple-100 ring-2 ring-purple-500"
                    : "bg-gray-100 group-hover:bg-purple-50"
                }`}>
                  {cat === "All" ? "🛍️" :
                   cat.toLowerCase().includes("shirt") || cat.toLowerCase().includes("cloth") ? "👕" :
                   cat.toLowerCase().includes("shoe") || cat.toLowerCase().includes("foot") ? "👟" :
                   cat.toLowerCase().includes("electronic") || cat.toLowerCase().includes("phone") ? "📱" :
                   cat.toLowerCase().includes("book") ? "📚" :
                   cat.toLowerCase().includes("watch") ? "⌚" :
                   cat.toLowerCase().includes("bag") ? "👜" :
                   cat.toLowerCase().includes("food") || cat.toLowerCase().includes("grocery") ? "🍎" :
                   "📦"}
                </div>
                <span className={`text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? "text-purple-700"
                    : "text-gray-600 group-hover:text-purple-600"
                }`}>
                  {cat}
                </span>
                {selectedCategory === cat && (
                  <div className="w-full h-0.5 bg-purple-600 rounded-full"></div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Products Section */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Price Filter + Results count */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-500">Price:</span>
            {[
              { key: "All", label: "All" },
              { key: "under500", label: "Under ₹500" },
              { key: "500to1000", label: "₹500 – ₹1000" },
              { key: "above1000", label: "Above ₹1000" },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setPriceFilter(f.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  priceFilter === f.key
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-gray-500">
            Showing <span className="font-semibold text-gray-900">{filteredProducts.length}</span> products
            {selectedCategory !== "All" && <> in <span className="font-semibold text-purple-600">{selectedCategory}</span></>}
          </p>
        </div>

        {/* Products grouped by Gender → Category */}
        {filteredProducts.length === 0 ? (
          <p className="text-center text-gray-400 text-lg py-12">
            {products.length === 0
              ? isAdmin
                ? "No products available yet. Add some from the Admin Dashboard!"
                : "No products available right now. Please check back soon!"
              : "No products match your search."}
          </p>
        ) : (
          <div className="space-y-10">
            {Object.entries(groupedByGender).map(([gender, categories]) => (
              <div key={gender}>
                {/* Gender Section Header */}
                {selectedGender === "All" && (
                  <div className="flex items-center gap-3 mb-5">
                    <span className="text-2xl">
                      {gender === "Men" ? "👔" : gender === "Women" ? "👗" : gender === "Kids" ? "🧒" : "✨"}
                    </span>
                    <h2 className="text-xl font-bold text-gray-900">{gender}</h2>
                    <div className="flex-1 h-px bg-gray-200"></div>
                  </div>
                )}

                {/* Categories within this gender */}
                <div className="space-y-8">
                  {Object.entries(categories).map(([cat, catProducts]) => (
                    <div key={cat}>
                      {/* Category Sub-header */}
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base font-semibold text-gray-700 flex items-center gap-2">
                          <span className="w-1.5 h-5 bg-purple-600 rounded-full inline-block"></span>
                          {cat}
                          <span className="text-xs text-gray-400 font-normal">({catProducts.length})</span>
                        </h3>
                      </div>

                      {/* Products Grid */}
                      <div className="product-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
                        {catProducts.map((product, idx) => {
              const totalStock = product.Variants?.reduce((sum, v) => sum + (v.Stock || 0), 0) || 0;
              const isOutOfStock = product.Variants && product.Variants.length > 0 && totalStock === 0;
              const isLowStock = !isOutOfStock && totalStock > 0 && totalStock <= 5;

              return (
              <div
                key={product.ID}
                className={`group bg-white rounded-lg hover:shadow-md transition-shadow duration-200 overflow-hidden border border-gray-100 ${isOutOfStock ? "opacity-75" : ""}`}
              >
                {/* Product Image */}
                <div className="relative">
                  {/* Wishlist Heart */}
                  <button
                    onClick={(e) => { e.preventDefault(); toggleWishlist(product.ID); }}
                    className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-white/90 shadow flex items-center justify-center hover:scale-110 transition-transform"
                    title={wishlist.includes(product.ID) ? "Remove from Wishlist" : "Add to Wishlist"}
                  >
                    <span className="text-sm">{wishlist.includes(product.ID) ? "❤️" : "🤍"}</span>
                  </button>
                <Link href={`/products/${product.ID}`}>
                  <div className="aspect-square overflow-hidden bg-white p-4 relative">
                    <Image
                      src={product.ThumbnailURL}
                      alt={product.Name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
                      className={`object-contain transition-transform duration-300 ${isOutOfStock ? "grayscale" : "group-hover:scale-110"}`}
                      loading={idx < 4 ? "eager" : "lazy"}
                      priority={idx < 4}
                    />
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded">
                        <span className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow">Out of Stock</span>
                      </div>
                    )}
                    {isLowStock && (
                      <span className="absolute top-2 left-2 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">Only {totalStock} left!</span>
                    )}
                  </div>
                </Link>
                </div>

                {/* Product Info - Flipkart style */}
                <div className="p-3 border-t border-gray-50">
                  <Link href={`/products/${product.ID}`}>
                    <h2 className="text-sm text-gray-800 truncate hover:text-purple-600">
                      {product.Name}
                    </h2>
                  </Link>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-lg font-bold text-gray-900">
                      ₹{Number(product.BasePrice).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 mt-1 block">
                    {product.Category}
                  </span>
                  <div className="mt-2">
                    {isOutOfStock ? (
                      <button
                        disabled
                        className="w-full bg-gray-300 text-gray-500 text-xs py-1.5 rounded font-medium cursor-not-allowed"
                      >
                        Out of Stock
                      </button>
                    ) : removedId === product.ID ? (
                      <span className="block text-center bg-red-50 text-red-500 text-xs py-1.5 rounded font-medium">
                        Removed!
                      </span>
                    ) : cart.find((item) => item.ID === product.ID) ? (
                      <button
                        onClick={() => {
                          cart.filter((item) => item.ID === product.ID).forEach((item) => removeFromCart(item.ID, item.size));
                          setRemovedId(product.ID);
                          setTimeout(() => setRemovedId(null), 1500);
                        }}
                        className="w-full bg-green-500 text-white text-xs py-1.5 rounded font-medium hover:bg-red-500 transition-colors"
                      >
                        ✓ Added
                      </button>
                    ) : product.Sizes && product.Sizes.length > 0 ? (
                      <button
                        onClick={() => router.push(`/products/${product.ID}`)}
                        className="w-full bg-purple-600 text-white text-xs py-1.5 rounded font-medium hover:bg-purple-700 transition-colors"
                      >
                        Select Size
                      </button>
                    ) : (
                      <button
                        onClick={() => handleAddToCart(product)}
                        className="w-full bg-purple-600 text-white text-xs py-1.5 rounded font-medium hover:bg-purple-700 transition-colors"
                      >
                        Add to Cart
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );})}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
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
