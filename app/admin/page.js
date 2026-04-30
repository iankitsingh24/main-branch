"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminDashboard() {
  const { token, user, logout, authLoading } = useAuth();
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Product Form
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [sizes, setSizes] = useState("");
  const [stockMap, setStockMap] = useState({});
  const [gender, setGender] = useState("Unisex");
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  // Edit Mode
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");

  // Variant management
  const [variantProductId, setVariantProductId] = useState(null);
  const [variantSize, setVariantSize] = useState("");
  const [variantColor, setVariantColor] = useState("");
  const [variantStock, setVariantStock] = useState("");
  const [variantSKU, setVariantSKU] = useState("");

  const [isAdmin, setIsAdmin] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      router.push("/login");
      return;
    }
    // Check if user is admin
    axios
      .get(`${API_URL}/api/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setIsAdmin(res.data.IsAdmin);
        if (!res.data.IsAdmin) setLoading(false);
      })
      .catch(() => setLoading(false));

    fetchProducts();
  }, [token, authLoading]);

  const fetchProducts = () => {
    axios
      .get(`${API_URL}/api/products`)
      .then((res) => {
        setProducts(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  // ADD PRODUCT
  const handleAddProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("category", category);
      formData.append("gender", gender);
      formData.append("sizes", sizes);
      formData.append("stock_map", JSON.stringify(stockMap));
      for (let i = 0; i < files.length; i++) {
        formData.append("files", files[i]);
      }

      await axios.post(`${API_URL}/api/admin/add-product`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setMessage("Product added successfully!");
      setName("");
      setDescription("");
      setPrice("");
      setCategory("");
      setGender("Unisex");
      setSizes("");
      setStockMap({});
      setFiles([]);
      fetchProducts();
    } catch (err) {
      setMessage(err.response?.data?.detail || "Failed to add product!");
    } finally {
      setSubmitting(false);
    }
  };

  // DELETE PRODUCT
  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
      await axios.delete(`${API_URL}/api/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProducts(products.filter((p) => p.ID !== id));
    } catch (err) {
      alert("Delete failed!");
    }
  };

  // UPDATE PRODUCT
  const handleUpdate = async (id) => {
    try {
      const formData = new URLSearchParams();
      if (editName) formData.append("name", editName);
      if (editPrice) formData.append("price", editPrice);

      await axios.put(`${API_URL}/api/products/${id}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      setEditId(null);
      setEditName("");
      setEditPrice("");
      fetchProducts();
    } catch (err) {
      alert("Update failed!");
    }
  };

  // ADD VARIANT
  const handleAddVariant = async (productId) => {
    if (!variantSize) return alert("Size is required!");
    try {
      await axios.post(`${API_URL}/api/products/${productId}/variants`, {
        Size: variantSize,
        Color: variantColor,
        Stock: parseInt(variantStock) || 0,
        SKU: variantSKU,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVariantSize("");
      setVariantColor("");
      setVariantStock("");
      setVariantSKU("");
      setVariantProductId(null);
      fetchProducts();
    } catch (err) {
      alert("Failed to add variant!");
    }
  };

  // DELETE VARIANT
  const handleDeleteVariant = async (variantId) => {
    try {
      await axios.delete(`${API_URL}/api/variants/${variantId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchProducts();
    } catch (err) {
      alert("Failed to delete variant!");
    }
  };

  if (!token) return null;

  if (isAdmin === false) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold text-red-500 mb-4">Access Denied</h1>
        <p className="text-gray-500 mb-6">Sirf Admin users hi yahan access kar sakte hain.</p>
        <button
          onClick={() => router.push("/")}
          className="bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700"
        >
          Go to Home
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome, {user}</p>
        </div>
        <div className="flex gap-3">
          <a
            href="/admin/orders"
            className="bg-purple-600 text-white px-5 py-2 rounded-lg hover:bg-purple-700 transition-colors font-medium"
          >
            📦 Manage Orders
          </a>
          <button
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="bg-red-500 text-white px-5 py-2 rounded-lg hover:bg-red-600 transition-colors font-medium"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Add Product Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Add New Product</h2>

        {message && (
          <div className={`px-4 py-3 rounded-lg mb-4 text-sm ${message.includes("success") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleAddProduct} className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="iPhone 15"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="Electronics"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white"
            >
              <option value="Unisex">Unisex</option>
              <option value="Men">Men</option>
              <option value="Women">Women</option>
              <option value="Kids">Kids</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Available Sizes</label>
            <input
              type="text"
              value={sizes}
              onChange={(e) => setSizes(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="S,M,L,XL,XXL (comma separated, leave empty if not applicable)"
            />
          </div>

          {/* Per-size stock inputs */}
          {sizes && sizes.split(",").filter(s => s.trim()).length > 0 && (
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Stock per Size</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {[...new Set(sizes.split(",").map(s => s.trim()).filter(Boolean))].map((size) => (
                  <div key={size} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                    <span className="text-sm font-semibold text-purple-600 w-10">{size}</span>
                    <input
                      type="number"
                      value={stockMap[size] || ""}
                      onChange={(e) => setStockMap({ ...stockMap, [size]: e.target.value })}
                      className="flex-1 px-2 py-1.5 border rounded text-sm text-center"
                      placeholder="Qty"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="79999"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Images (select multiple)</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files))}
              required
              className="w-full px-4 py-3 rounded-lg border border-gray-300 file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:bg-purple-50 file:text-purple-700 file:font-semibold file:text-sm"
            />
            {files.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">{files.length} image(s) selected</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={3}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
              placeholder="Product description..."
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="bg-purple-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50"
            >
              {submitting ? "Adding..." : "Add Product"}
            </button>
          </div>
        </form>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          All Products ({products.length})
        </h2>

        {loading ? (
          <p className="text-gray-400">Loading...</p>
        ) : products.length === 0 ? (
          <p className="text-gray-400">No products yet. Add one above!</p>
        ) : (
          <div className="space-y-6">
            {products.map((p) => (
              <div key={p.ID} className="border border-gray-200 rounded-xl p-4">
                {/* Product Row */}
                <div className="flex items-center gap-4 mb-3">
                  <img src={p.ThumbnailURL} alt={p.Name} className="w-14 h-14 rounded-lg object-cover" />
                  <div className="flex-1">
                    {editId === p.ID ? (
                      <div className="flex gap-2 items-center">
                        <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="px-2 py-1 border rounded text-sm" placeholder={p.Name} />
                        <input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className="px-2 py-1 border rounded text-sm w-24" placeholder={String(p.BasePrice)} />
                        <button onClick={() => handleUpdate(p.ID)} className="text-green-600 text-sm font-medium">Save</button>
                        <button onClick={() => setEditId(null)} className="text-gray-400 text-sm">Cancel</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        <div>
                          <span className="font-semibold text-gray-900">{p.Name}</span>
                          <span className="text-xs text-gray-400 ml-2">{p.Category}</span>
                          {p.Gender && p.Gender !== "Unisex" && <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full ml-1">{p.Gender}</span>}
                        </div>
                        <span className="font-bold text-gray-900">₹{Number(p.BasePrice).toLocaleString("en-IN")}</span>
                        <button onClick={() => { setEditId(p.ID); setEditName(p.Name); setEditPrice(p.BasePrice); }} className="text-purple-600 text-sm font-medium ml-auto">Edit</button>
                        <button onClick={() => handleDelete(p.ID)} className="text-red-500 text-sm font-medium">Delete</button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Variants */}
                {p.Variants && p.Variants.length > 0 && (
                  <div className="ml-18 mt-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Variants</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-gray-400 text-xs">
                            <th className="text-left pb-1">Size</th>
                            <th className="text-left pb-1">Color</th>
                            <th className="text-left pb-1">Stock</th>
                            <th className="text-left pb-1">SKU</th>
                            <th className="pb-1"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {p.Variants.map((v) => (
                            <tr key={v.ID} className="border-t border-gray-100">
                              <td className="py-1.5 font-medium">{v.Size}</td>
                              <td className="py-1.5 text-gray-600">{v.Color || "—"}</td>
                              <td className="py-1.5 text-gray-600">{v.Stock}</td>
                              <td className="py-1.5 text-gray-400 text-xs">{v.SKU || "—"}</td>
                              <td className="py-1.5">
                                <button onClick={() => handleDeleteVariant(v.ID)} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Add Variant Form */}
                {variantProductId === p.ID ? (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-semibold text-gray-700 mb-2">Add Variant</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <input type="text" value={variantSize} onChange={(e) => setVariantSize(e.target.value)} placeholder="Size (e.g. M)" className="px-3 py-2 border rounded text-sm" />
                      <input type="text" value={variantColor} onChange={(e) => setVariantColor(e.target.value)} placeholder="Color" className="px-3 py-2 border rounded text-sm" />
                      <input type="number" value={variantStock} onChange={(e) => setVariantStock(e.target.value)} placeholder="Stock" className="px-3 py-2 border rounded text-sm" />
                      <input type="text" value={variantSKU} onChange={(e) => setVariantSKU(e.target.value)} placeholder="SKU" className="px-3 py-2 border rounded text-sm" />
                    </div>
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => handleAddVariant(p.ID)} className="bg-purple-600 text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-purple-700">Add</button>
                      <button onClick={() => setVariantProductId(null)} className="text-gray-400 text-sm">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setVariantProductId(p.ID)} className="mt-2 text-purple-600 text-xs font-medium hover:underline">
                    + Add Variant
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
