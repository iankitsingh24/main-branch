"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { useAuth } from "../../../context/AuthContext";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const STATUS_FLOW = ["Payment Pending", "Placed", "Confirmed", "Shipped", "Out for Delivery", "Delivered"];
const STATUS_COLORS = {
  "Payment Pending": "bg-amber-100 text-amber-700",
  Placed: "bg-blue-100 text-blue-700",
  Confirmed: "bg-indigo-100 text-indigo-700",
  Shipped: "bg-yellow-100 text-yellow-700",
  "Out for Delivery": "bg-orange-100 text-orange-700",
  Delivered: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
  "Return Requested": "bg-orange-100 text-orange-700",
  Returned: "bg-purple-100 text-purple-700",
};

export default function AdminOrdersPage() {
  const { token, isAdmin, authLoading } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!token || !isAdmin) {
      router.push("/");
      return;
    }
    fetchOrders();
  }, [token, isAdmin, authLoading]);

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(res.data);
    } catch (err) {
      console.error("Failed to fetch orders:", err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      await axios.put(
        `${API_URL}/api/admin/orders/${orderId}/status`,
        { Status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrders((prev) =>
        prev.map((o) => (o.ID === orderId ? { ...o, Status: newStatus } : o))
      );
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders =
    filter === "All" ? orders : orders.filter((o) => o.Status === filter);

  const statusCounts = orders.reduce((acc, o) => {
    acc[o.Status] = (acc[o.Status] || 0) + 1;
    return acc;
  }, {});

  if (authLoading || loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-16 text-center text-gray-500">
        Loading orders...
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <Link href="/admin" className="text-purple-600 hover:underline text-sm">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-1">Order Management</h1>
          <p className="text-sm text-gray-500 mt-1">{orders.length} total orders</p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {["All", ...STATUS_FLOW, "Cancelled", "Return Requested", "Returned"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              filter === s
                ? "bg-purple-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {s} {s === "All" ? `(${orders.length})` : statusCounts[s] ? `(${statusCounts[s]})` : ""}
          </button>
        ))}
      </div>

      {/* Orders */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          No {filter === "All" ? "" : `"${filter}"`} orders found.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div
              key={order.ID}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
            >
              {/* Order Header */}
              <div
                className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() =>
                  setExpandedId(expandedId === order.ID ? null : order.ID)
                }
              >
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <span className="text-gray-400">#</span>
                    <span className="font-bold text-gray-900 text-lg">{order.ID}</span>
                  </div>
                  <div className="hidden sm:block">
                    <p className="font-semibold text-gray-900">{order.FullName}</p>
                    <p className="text-xs text-gray-500">{order.UserEmail}</p>
                  </div>
                  <div className="hidden md:block text-xs text-gray-500">
                    {new Date(order.CreatedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-bold text-gray-900">
                    ₹{Number(order.TotalAmount).toLocaleString("en-IN")}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      STATUS_COLORS[order.Status] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {order.Status}
                  </span>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${
                      expandedId === order.ID ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>

              {/* Expanded Details */}
              {expandedId === order.ID && (
                <div className="border-t border-gray-100">
                  {/* Customer & Delivery Info */}
                  <div className="px-6 py-4 bg-gray-50 grid sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Customer</p>
                      <p className="text-gray-900 font-medium">{order.FullName}</p>
                      <p className="text-gray-500">{order.UserEmail}</p>
                      <p className="text-gray-500">📞 {order.Phone}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Delivery Address</p>
                      <p className="text-gray-900">{order.Address}</p>
                      <p className="text-gray-500">
                        {order.City}, {order.State} - {order.Pincode}
                      </p>
                      <p className={`text-gray-500 mt-1 ${order.PaymentMethod === "UPI" && order.Status === "Payment Pending" ? "text-amber-600 font-semibold" : ""}`}>
                        {order.PaymentMethod === "UPI" ? "📱" : "💵"} {order.PaymentMethod || "COD"}
                        {order.PaymentMethod === "UPI" && order.Status === "Payment Pending" && (
                          <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">⏳ Verification Pending</span>
                        )}
                        {order.PaymentMethod === "UPI" && order.Status !== "Payment Pending" && order.Status !== "Cancelled" && (
                          <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✅ Verified</span>
                        )}
                      </p>
                      {order.PaymentMethod === "UPI" && order.PaymentRef && (
                        <div className="mt-2 p-2 bg-white border border-gray-200 rounded-lg">
                          <p className="text-xs text-gray-400">UTR / Transaction ID</p>
                          <p className="font-mono font-bold text-gray-900 text-sm tracking-wider">{order.PaymentRef}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Items */}
                  <div className="px-6 py-4 space-y-3">
                    <p className="text-xs font-semibold text-gray-400 uppercase">
                      Items ({order.Items.length})
                    </p>
                    {order.Items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-4">
                        {item.ThumbnailURL && (
                          <img
                            src={item.ThumbnailURL}
                            alt={item.ProductName}
                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                          />
                        )}
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 text-sm">
                            {item.ProductName}
                          </p>
                          {item.Size && (
                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                              {item.Size}
                            </span>
                          )}
                        </div>
                        <div className="text-right text-sm">
                          <p className="text-gray-500">× {item.Qty}</p>
                          <p className="font-bold text-gray-900">
                            ₹{(Number(item.Price) * item.Qty).toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Status Update */}
                  <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
                    <p className="text-xs font-semibold text-gray-400 uppercase mb-3">
                      Update Status
                    </p>

                    {order.Status === "Payment Pending" ? (
                      <div className="space-y-3">
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <p className="text-sm text-amber-800 font-medium">⏳ UPI Payment Verification Required</p>
                          <p className="text-xs text-amber-600 mt-1">Apne UPI app (PhonePe/GPay/Paytm) mein check karo ki ₹{Number(order.TotalAmount).toLocaleString("en-IN")} ka payment aaya hai ya nahi.</p>
                          {order.PaymentRef && (
                            <div className="mt-2 p-2 bg-white border border-amber-300 rounded">
                              <p className="text-xs text-gray-500">Customer ka UTR / Transaction ID:</p>
                              <p className="font-mono font-bold text-lg text-gray-900 tracking-wider">{order.PaymentRef}</p>
                              <p className="text-xs text-gray-400 mt-1">👆 Yeh number apne UPI app mein search karo</p>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateStatus(order.ID, "Confirmed")}
                            disabled={updatingId === order.ID}
                            className="flex-1 px-4 py-3 rounded-lg text-sm font-bold bg-green-500 text-white hover:bg-green-600 transition-colors animate-pulse disabled:opacity-60"
                          >
                            {updatingId === order.ID ? "..." : "✅ Payment Received — Confirm Order"}
                          </button>
                          <button
                            onClick={() => updateStatus(order.ID, "Cancelled")}
                            disabled={updatingId === order.ID}
                            className="px-4 py-3 rounded-lg text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-60"
                          >
                            ❌ Reject
                          </button>
                        </div>
                      </div>
                    ) : order.Status === "Cancelled" ? (
                      <p className="text-red-500 text-sm font-medium">
                        This order has been cancelled.
                      </p>
                    ) : order.Status === "Delivered" ? (
                      <p className="text-green-600 text-sm font-medium">
                        ✅ This order has been delivered.
                      </p>
                    ) : order.Status === "Return Requested" ? (
                      <div className="space-y-3">
                        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                          <p className="text-sm text-orange-800 font-medium">🔄 Customer ne return request ki hai</p>
                          <p className="text-xs text-orange-600 mt-1">Order #{order.ID} — ₹{Number(order.TotalAmount).toLocaleString("en-IN")}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateStatus(order.ID, "Returned")}
                            disabled={updatingId === order.ID}
                            className="flex-1 px-4 py-3 rounded-lg text-sm font-bold bg-purple-500 text-white hover:bg-purple-600 transition-colors disabled:opacity-60"
                          >
                            {updatingId === order.ID ? "..." : "↩️ Approve Return & Refund"}
                          </button>
                          <button
                            onClick={() => updateStatus(order.ID, "Delivered")}
                            disabled={updatingId === order.ID}
                            className="px-4 py-3 rounded-lg text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-60"
                          >
                            ❌ Reject Return
                          </button>
                        </div>
                      </div>
                    ) : order.Status === "Returned" ? (
                      <p className="text-purple-600 text-sm font-medium">
                        ↩️ Return processed. Stock restored.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {STATUS_FLOW.map((s) => {
                          const currentIdx = STATUS_FLOW.indexOf(order.Status);
                          const targetIdx = STATUS_FLOW.indexOf(s);
                          const isNext = targetIdx === currentIdx + 1;
                          const isCurrent = s === order.Status;
                          const isPast = targetIdx < currentIdx;

                          return (
                            <button
                              key={s}
                              onClick={() => {
                                if (!isCurrent && !isPast) updateStatus(order.ID, s);
                              }}
                              disabled={updatingId === order.ID || isCurrent || isPast}
                              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                isCurrent
                                  ? "bg-purple-600 text-white cursor-default"
                                  : isPast
                                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                  : isNext
                                  ? "bg-green-500 text-white hover:bg-green-600 animate-pulse"
                                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                              } disabled:opacity-60`}
                            >
                              {updatingId === order.ID ? "..." : s}
                            </button>
                          );
                        })}
                        <button
                          onClick={() => updateStatus(order.ID, "Cancelled")}
                          disabled={updatingId === order.ID}
                          className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors ml-auto"
                        >
                          Cancel Order
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
