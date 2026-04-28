"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { QRCodeSVG } from "qrcode.react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID;
const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME;

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const STATE_CITIES = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Kurnool", "Tirupati", "Rajahmundry", "Kakinada", "Anantapur", "Eluru"],
  "Arunachal Pradesh": ["Itanagar", "Naharlagun", "Pasighat", "Tawang", "Ziro", "Bomdila", "Along", "Tezu", "Roing", "Changlang"],
  "Assam": ["Guwahati", "Silchar", "Dibrugarh", "Jorhat", "Nagaon", "Tinsukia", "Tezpur", "Bongaigaon", "Karimganj", "Goalpara"],
  "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Purnia", "Darbhanga", "Arrah", "Begusarai", "Katihar", "Munger"],
  "Chhattisgarh": ["Raipur", "Bhilai", "Bilaspur", "Korba", "Durg", "Rajnandgaon", "Jagdalpur", "Raigarh", "Ambikapur", "Mahasamund"],
  "Delhi": ["New Delhi", "North Delhi", "South Delhi", "East Delhi", "West Delhi", "Central Delhi", "Dwarka", "Rohini", "Shahdara", "Najafgarh"],
  "Goa": ["Panaji", "Margao", "Vasco da Gama", "Mapusa", "Ponda", "Bicholim", "Curchorem", "Canacona", "Quepem", "Sanguem"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar", "Jamnagar", "Junagadh", "Gandhinagar", "Anand", "Nadiad"],
  "Haryana": ["Gurgaon", "Faridabad", "Panipat", "Ambala", "Karnal", "Hisar", "Rohtak", "Sonipat", "Yamunanagar", "Panchkula"],
  "Himachal Pradesh": ["Shimla", "Manali", "Dharamshala", "Solan", "Mandi", "Kullu", "Bilaspur", "Hamirpur", "Nahan", "Palampur"],
  "Jharkhand": ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro", "Hazaribagh", "Deoghar", "Giridih", "Ramgarh", "Dumka", "Phusro"],
  "Karnataka": ["Bengaluru", "Mysuru", "Hubli", "Mangaluru", "Belgaum", "Davangere", "Ballari", "Shimoga", "Tumkur", "Udupi"],
  "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam", "Palakkad", "Alappuzha", "Kannur", "Kottayam", "Malappuram"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Sagar", "Dewas", "Satna", "Ratlam", "Rewa"],
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Thane", "Nashik", "Aurangabad", "Solapur", "Kolhapur", "Navi Mumbai", "Amravati"],
  "Manipur": ["Imphal", "Thoubal", "Bishnupur", "Churachandpur", "Kakching", "Ukhrul", "Senapati", "Tamenglong", "Chandel", "Jiribam"],
  "Meghalaya": ["Shillong", "Tura", "Jowai", "Nongstoin", "Williamnagar", "Baghmara", "Resubelpara", "Mairang", "Nongpoh", "Khliehriat"],
  "Mizoram": ["Aizawl", "Lunglei", "Champhai", "Serchhip", "Kolasib", "Lawngtlai", "Mamit", "Saiha"],
  "Nagaland": ["Kohima", "Dimapur", "Mokokchung", "Tuensang", "Wokha", "Zunheboto", "Mon", "Phek"],
  "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Berhampur", "Sambalpur", "Puri", "Balasore", "Baripada", "Bhadrak", "Jharsuguda"],
  "Punjab": ["Chandigarh", "Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Bathinda", "Mohali", "Hoshiarpur", "Pathankot", "Moga"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer", "Bikaner", "Alwar", "Bhilwara", "Sikar", "Bharatpur"],
  "Sikkim": ["Gangtok", "Namchi", "Gyalshing", "Mangan", "Rangpo", "Singtam", "Jorethang", "Ravangla"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Erode", "Vellore", "Thoothukudi", "Thanjavur"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam", "Mahbubnagar", "Ramagundam", "Nalgonda", "Adilabad", "Suryapet"],
  "Tripura": ["Agartala", "Udaipur", "Dharmanagar", "Kailashahar", "Ambassa", "Belonia", "Khowai", "Sabroom"],
  "Uttar Pradesh": ["Lucknow", "Noida", "Kanpur", "Agra", "Varanasi", "Meerut", "Prayagraj", "Ghaziabad", "Bareilly", "Aligarh"],
  "Uttarakhand": ["Dehradun", "Haridwar", "Rishikesh", "Haldwani", "Roorkee", "Kashipur", "Rudrapur", "Nainital", "Mussoorie", "Pithoragarh"],
  "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Asansol", "Siliguri", "Bardhaman", "Malda", "Baharampur", "Habra", "Kharagpur"],
};

export default function CheckoutPage() {
  const { token, authLoading } = useAuth();
  const { cart, totalPrice, clearCart } = useCart();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");

  // Auto-select COD only if total >= 500
  useEffect(() => {
    if (totalPrice >= 500) setPaymentMethod("COD");
    else setPaymentMethod("UPI");
  }, [totalPrice]);
  const [paymentRef, setPaymentRef] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [codPopup, setCodPopup] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);

  useEffect(() => {
    if (!authLoading && !token) {
      router.push("/login");
    }
    if (token) {
      axios.get(`${API_URL}/api/addresses`, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          setSavedAddresses(res.data);
          // Auto-fill default address
          const def = res.data.find((a) => a.IsDefault);
          if (def) fillAddress(def);
        })
        .catch(() => {});
    }
  }, [authLoading, token, router]);

  const fillAddress = (a) => {
    setFullName(a.FullName);
    setPhone(a.Phone);
    setAddress(a.Address);
    setCity(a.City);
    setState(a.State);
    setPincode(a.Pincode);
  };

  if (!authLoading && !token) {
    return null;
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Nothing to Checkout</h1>
        <p className="text-gray-500 mb-6">Your cart is empty.</p>
        <Link href="/" className="inline-block bg-purple-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-purple-700">
          Browse Products
        </Link>
      </main>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");
    setPlacing(true);

    try {
      const items = cart.map((item) => ({
        ProductID: item.ID,
        ProductName: item.Name,
        Size: item.size || "",
        Qty: item.qty,
        Price: Number(item.BasePrice),
        ThumbnailURL: item.ThumbnailURL || "",
      }));

      await axios.post(
        `${API_URL}/api/orders`,
        { FullName: fullName, Phone: phone, Address: address, City: city, State: state, Pincode: pincode, PaymentMethod: paymentMethod, PaymentRef: paymentMethod === "UPI" ? paymentRef : "", Items: items },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      clearCart();
      router.push("/orders?success=1");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to place order!");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <Link href="/cart" className="text-purple-600 hover:underline text-sm">
        ← Back to Cart
      </Link>

      <h1 className="text-3xl font-bold text-gray-900 mt-4 mb-8">Checkout</h1>

      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-6 text-sm">{error}</div>
      )}

      <form onSubmit={handlePlaceOrder}>
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Address Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Delivery Address</h2>

              {/* Saved Address Picker */}
              {savedAddresses.length > 0 && (
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Use Saved Address</label>
                  <div className="flex gap-2 flex-wrap">
                    {savedAddresses.map((a) => (
                      <button
                        key={a.ID}
                        type="button"
                        onClick={() => fillAddress(a)}
                        className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                          fullName === a.FullName && phone === a.Phone && address === a.Address
                            ? "border-purple-500 bg-purple-50 text-purple-700"
                            : "border-gray-200 text-gray-600 hover:border-purple-300"
                        }`}
                      >
                        {a.IsDefault && "⭐ "}{a.Label}
                        <span className="text-xs text-gray-400 ml-1">({a.City})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    minLength={2}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                    placeholder="Ankit Kumar"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number <span className="text-red-500">*</span></label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    pattern="[6-9][0-9]{9}"
                    title="Enter a valid 10-digit Indian phone number"
                    maxLength={10}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                    placeholder="9876543210"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address <span className="text-red-500">*</span></label>
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                    minLength={10}
                    rows={3}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
                    placeholder="House No, Street, Landmark..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State <span className="text-red-500">*</span></label>
                  <select
                    value={state}
                    onChange={(e) => { setState(e.target.value); setCity(""); }}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white"
                  >
                    <option value="">Select State</option>
                    {Object.keys(STATE_CITIES).sort().map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City <span className="text-red-500">*</span></label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                    disabled={!state}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white disabled:bg-gray-100 disabled:text-gray-400"
                  >
                    <option value="">{state ? "Select City" : "Select state first"}</option>
                    {state && STATE_CITIES[state]?.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pincode <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    required
                    pattern="[0-9]{6}"
                    title="Enter a valid 6-digit pincode"
                    maxLength={6}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                    placeholder="400001"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Payment Method</h2>
              <div className="space-y-3">
                {/* COD Option */}
                <label
                  className={`flex items-center gap-4 p-4 border-2 rounded-xl transition-colors ${
                    totalPrice < 500
                      ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
                      : paymentMethod === "COD"
                      ? "border-purple-500 bg-purple-50 cursor-pointer"
                      : "border-gray-200 hover:border-gray-300 cursor-pointer"
                  }`}
                  onClick={() => {
                    if (totalPrice < 500) {
                      setCodPopup(true);
                      setTimeout(() => setCodPopup(false), 3000);
                    } else {
                      setPaymentMethod("COD");
                    }
                  }}
                >
                  <input type="radio" name="payment" value="COD" checked={paymentMethod === "COD"} onChange={() => totalPrice >= 500 && setPaymentMethod("COD")} disabled={totalPrice < 500} className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className={`font-semibold ${totalPrice < 500 ? "text-gray-400" : "text-gray-900"}`}>Cash on Delivery (COD)</p>
                    <p className="text-xs text-gray-500">
                      {totalPrice < 500
                        ? "COD available on orders above ₹500"
                        : "Pay when your order is delivered to your doorstep"}
                    </p>
                  </div>
                  <span className="ml-auto text-2xl">💵</span>
                </label>

                {/* UPI Option */}
                <label
                  className={`flex items-center gap-4 p-4 border-2 rounded-xl cursor-pointer transition-colors ${
                    paymentMethod === "UPI"
                      ? "border-purple-500 bg-purple-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setPaymentMethod("UPI")}
                >
                  <input type="radio" name="payment" value="UPI" checked={paymentMethod === "UPI"} onChange={() => setPaymentMethod("UPI")} className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="font-semibold text-gray-900">UPI Payment</p>
                    <p className="text-xs text-gray-500">Pay instantly via Google Pay, PhonePe, Paytm or any UPI app</p>
                  </div>
                  <span className="ml-auto text-2xl">📱</span>
                </label>

                {/* UPI QR Code */}
                {paymentMethod === "UPI" && (
                  <div className="mt-4 p-6 bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 rounded-xl">
                    <div className="text-center">
                      <p className="text-sm font-semibold text-gray-700 mb-1">Scan QR Code to Pay</p>
                      <p className="text-2xl font-bold text-purple-700 mb-4">₹{totalPrice.toLocaleString("en-IN")}</p>

                      <div className="inline-block p-4 bg-white rounded-2xl shadow-md">
                        <QRCodeSVG
                          value={`upi://pay?pa=${UPI_ID}&pn=${STORE_NAME}&am=${totalPrice}&cu=INR`}
                          size={200}
                          level="H"
                          includeMargin={true}
                        />
                      </div>

                      <p className="text-xs text-gray-500 mt-3">UPI ID: <span className="font-mono font-semibold text-gray-700">{UPI_ID}</span></p>

                      {/* Transaction ID Input */}
                      <div className="mt-4">
                        <label className="block text-sm font-semibold text-gray-700 mb-1">UTR / Transaction ID <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          required={paymentMethod === "UPI"}
                          placeholder="Enter 12-digit UTR number"
                          className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-center font-mono tracking-wider"
                        />
                        <p className="text-xs text-gray-400 mt-1">After payment, open your UPI app and copy the Transaction ID / UTR number</p>
                      </div>

                      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-xs text-yellow-800">
                          <span className="font-bold">⚠️ Important:</span> Scan the QR code to pay, enter the UTR number, then click "Place Order". Admin will verify the payment and confirm your order.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>

              <div className="space-y-3 text-sm max-h-60 overflow-y-auto">
                {cart.map((item) => (
                  <div key={`${item.ID}-${item.size}`} className="flex justify-between text-gray-600">
                    <span className="truncate mr-2">
                      {item.Name}{item.size ? ` (${item.size})` : ""} × {item.qty}
                    </span>
                    <span className="whitespace-nowrap">₹{(Number(item.BasePrice) * item.qty).toLocaleString("en-IN")}</span>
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
                type="submit"
                disabled={placing}
                className="w-full mt-6 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {placing ? "Placing Order..." : paymentMethod === "UPI" ? `✅ I have Paid — Place Order` : `Place Order — ₹${totalPrice.toLocaleString("en-IN")}`}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* COD Not Available Popup */}
      {codPopup && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-[slideUp_0.3s_ease-out]">
          <div className="bg-gray-900 text-white px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 max-w-md">
            <span className="text-yellow-400 text-lg">⚠️</span>
            <div>
              <p className="text-sm font-medium">Cash on Delivery is not available</p>
              <p className="text-xs text-gray-400 mt-0.5">COD is only available for orders above ₹500. Please use UPI or add more items to your cart.</p>
            </div>
            <button onClick={() => setCodPopup(false)} className="text-gray-500 hover:text-white text-sm ml-2">✕</button>
          </div>
        </div>
      )}
    </main>
  );
}
