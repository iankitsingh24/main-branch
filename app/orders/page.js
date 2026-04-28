"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function OrdersPage() {
  const { token, authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const justPlaced = searchParams.get("success") === "1";

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [returningId, setReturningId] = useState(null);
  const [reviewModal, setReviewModal] = useState(null); // { orderId, productId, productName }
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewedItems, setReviewedItems] = useState({}); // { "orderId-productId": true }

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      router.push("/login");
      return;
    }
    fetchOrders();
  }, [token, authLoading]);

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(res.data);
      // Fetch existing reviews for delivered orders
      const reviewed = {};
      for (const order of res.data) {
        if (["Delivered", "Return Requested", "Returned"].includes(order.Status)) {
          try {
            const revRes = await axios.get(`${API_URL}/api/orders/${order.ID}/reviews`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            revRes.data.forEach((r) => {
              reviewed[`${order.ID}-${r.ProductID}`] = true;
            });
          } catch {}
        }
      }
      setReviewedItems(reviewed);
    } catch (err) {
      console.error("Failed to fetch orders:", err.response?.status, err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewModal || reviewRating < 1) return;
    setReviewSubmitting(true);
    try {
      await axios.post(`${API_URL}/api/reviews`, {
        ProductID: reviewModal.productId,
        OrderID: reviewModal.orderId,
        Rating: reviewRating,
        Comment: reviewComment.trim(),
      }, { headers: { Authorization: `Bearer ${token}` } });
      setReviewedItems((prev) => ({ ...prev, [`${reviewModal.orderId}-${reviewModal.productId}`]: true }));
      setReviewModal(null);
      setReviewRating(0);
      setReviewComment("");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to submit review");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleCancel = async (orderId) => {
    if (!confirm("Are you sure you want to cancel this order?")) return;
    setCancellingId(orderId);
    try {
      await axios.put(`${API_URL}/api/orders/${orderId}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders((prev) =>
        prev.map((o) => (o.ID === orderId ? { ...o, Status: "Cancelled" } : o))
      );
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to cancel order");
    } finally {
      setCancellingId(null);
    }
  };

  const handleReturn = async (orderId) => {
    if (!confirm("Are you sure you want to return this order?")) return;
    setReturningId(orderId);
    try {
      await axios.put(`${API_URL}/api/orders/${orderId}/return`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders((prev) =>
        prev.map((o) => (o.ID === orderId ? { ...o, Status: "Return Requested" } : o))
      );
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to request return");
    } finally {
      setReturningId(null);
    }
  };

  if (authLoading || loading) {
    return <main className="max-w-5xl mx-auto px-4 py-16 text-center text-gray-500">Loading...</main>;
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      {justPlaced && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-6 py-4 rounded-xl mb-6 flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <div>
            <p className="font-bold">Order Placed Successfully!</p>
            <p className="text-sm">Your order has been confirmed and will be delivered soon.</p>
          </div>
        </div>
      )}

      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 mb-6">You haven't placed any orders yet.</p>
          <Link href="/" className="inline-block bg-purple-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-purple-700">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order.ID} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              {/* Order Header */}
              <div className="bg-gray-50 px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-6">
                  <div>
                    <span className="text-gray-500">Order #</span>
                    <span className="font-bold text-gray-900 ml-1">{order.ID}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Date:</span>
                    <span className="font-medium text-gray-900 ml-1">
                      {new Date(order.CreatedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      order.Status === "Payment Pending"
                        ? "bg-amber-100 text-amber-700"
                        : order.Status === "Placed"
                        ? "bg-blue-100 text-blue-700"
                        : order.Status === "Delivered"
                        ? "bg-green-100 text-green-700"
                        : order.Status === "Cancelled"
                        ? "bg-red-100 text-red-700"
                        : order.Status === "Return Requested"
                        ? "bg-orange-100 text-orange-700"
                        : order.Status === "Returned"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {order.Status}
                  </span>
                  <span className="font-bold text-gray-900">₹{Number(order.TotalAmount).toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Delivery Info */}
              <div className="px-6 py-3 border-b border-gray-100 text-xs text-gray-500 flex items-center justify-between">
                <span>📦 {order.FullName} · {order.Phone} · {order.Address}, {order.City}, {order.State} - {order.Pincode}</span>
                <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-semibold">{order.PaymentMethod === "UPI" ? "📱" : "💵"} {order.PaymentMethod || "COD"}</span>
              </div>

              {/* Payment Pending Info */}
              {order.Status === "Payment Pending" && (
                <div className="px-6 py-3 border-b border-gray-100 bg-amber-50">
                  <p className="text-sm text-amber-700">⏳ <span className="font-semibold">Payment verification pending.</span> Admin will verify your UPI payment and then confirm your order.</p>
                </div>
              )}

              {/* Cancel Button */}
              {(order.Status === "Placed" || order.Status === "Payment Pending") && (
                <div className="px-6 py-3 border-b border-gray-100">
                  <button
                    onClick={() => handleCancel(order.ID)}
                    disabled={cancellingId === order.ID}
                    className="text-sm font-semibold text-red-500 hover:text-red-700 border border-red-200 px-4 py-2 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    {cancellingId === order.ID ? "Cancelling..." : "Cancel Order"}
                  </button>
                </div>
              )}

              {/* Return Button */}
              {order.Status === "Delivered" && (
                <div className="px-6 py-3 border-b border-gray-100">
                  <button
                    onClick={() => handleReturn(order.ID)}
                    disabled={returningId === order.ID}
                    className="text-sm font-semibold text-orange-500 hover:text-orange-700 border border-orange-200 px-4 py-2 rounded-lg hover:bg-orange-50 transition-colors disabled:opacity-50"
                  >
                    {returningId === order.ID ? "Requesting..." : "🔄 Return Order"}
                  </button>
                </div>
              )}

              {/* Return Requested Info */}
              {order.Status === "Return Requested" && (
                <div className="px-6 py-3 border-b border-gray-100 bg-orange-50">
                  <p className="text-sm text-orange-700">🔄 <span className="font-semibold">Return request submitted.</span> We will process your return shortly.</p>
                </div>
              )}

              {/* Returned Info */}
              {order.Status === "Returned" && (
                <div className="px-6 py-3 border-b border-gray-100 bg-purple-50">
                  <p className="text-sm text-purple-700">↩️ <span className="font-semibold">Return processed.</span> Refund will be initiated shortly.</p>
                </div>
              )}

              {/* Order Items */}
              <div className="px-6 py-4 space-y-3">
                {order.Items.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-4">
                    {item.ThumbnailURL && (
                      <img
                        src={item.ThumbnailURL}
                        alt={item.ProductName}
                        className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                      />
                    )}
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{item.ProductName}</p>
                      {item.Size && (
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                          Size: {item.Size}
                        </span>
                      )}
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-gray-500">Qty: {item.Qty}</p>
                      <p className="font-bold text-gray-900">₹{(Number(item.Price) * item.Qty).toLocaleString("en-IN")}</p>
                      {["Delivered", "Return Requested", "Returned"].includes(order.Status) && (
                        reviewedItems[`${order.ID}-${item.ProductID}`] ? (
                          <span className="text-xs text-green-600 font-medium">✓ Reviewed</span>
                        ) : (
                          <button
                            onClick={() => {
                              setReviewModal({ orderId: order.ID, productId: item.ProductID, productName: item.ProductName });
                              setReviewRating(0);
                              setReviewComment("");
                            }}
                            className="text-xs text-purple-600 font-semibold hover:text-purple-800 mt-1"
                          >
                            ⭐ Rate & Review
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Rate & Review</h3>
            <p className="text-sm text-gray-500 mb-4">{reviewModal.productName}</p>

            {/* Star Rating */}
            <div className="flex gap-1 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setReviewRating(star)}
                  className="text-3xl transition-transform hover:scale-110"
                >
                  {star <= reviewRating ? "⭐" : "☆"}
                </button>
              ))}
              {reviewRating > 0 && (
                <span className="ml-2 text-sm text-gray-500 self-center">
                  {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][reviewRating]}
                </span>
              )}
            </div>

            {/* Comment */}
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Write your review (optional)..."
              maxLength={1000}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-200 focus:border-purple-500 outline-none resize-none"
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{reviewComment.length}/1000</p>

            {/* Actions */}
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setReviewModal(null)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReview}
                disabled={reviewRating < 1 || reviewSubmitting}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {reviewSubmitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
