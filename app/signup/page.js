"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
console.log("Signup page API_URL:", API_URL);

export default function SignupPage() {
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: Password
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Step 1: Send OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      console.log("Sending OTP to:", `${API_URL}/api/signup/send-otp`);
      await axios.post(`${API_URL}/api/signup/send-otp`, { Email: email });
      setStep(2);
    } catch (err) {
      console.error("Send OTP error:", err.response || err.message);
      setError(err.response?.data?.detail || err.message || "Failed to send OTP!");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP with backend
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("Enter a valid 6-digit OTP");
      return;
    }
    setError("");
    setLoading(true);
    try {
      console.log("Verifying OTP at:", `${API_URL}/api/signup/verify-otp`);
      await axios.post(`${API_URL}/api/signup/verify-otp`, { Email: email, OTP: otp });
      setStep(3);
    } catch (err) {
      console.error("Verify OTP error:", err.response || err.message);
      setError(err.response?.data?.detail || err.message || "Invalid OTP!");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Create Account
  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords don't match!");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters!");
      return;
    }
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must contain uppercase, lowercase, and a number!");
      return;
    }

    setLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append("email", email);
      formData.append("password", password);
      formData.append("otp", otp);

      console.log("Signup request to:", `${API_URL}/api/signup`);
      await axios.post(`${API_URL}/api/signup`, formData, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      setSuccess("Account created! Redirecting to login...");
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      console.error("Signup error full:", err);
      console.error("Signup error response:", err.response);
      const msg = err.response?.data?.detail || err.message || "Signup failed!";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  step > s
                    ? "bg-green-500 text-white"
                    : step === s
                    ? "bg-purple-600 text-white"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {step > s ? "✓" : s}
              </div>
              {s < 3 && (
                <div className={`w-12 h-0.5 ${step > s ? "bg-green-500" : "bg-gray-200"}`} />
              )}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>
          )}
          {success && (
            <div className="bg-green-50 text-green-600 px-4 py-3 rounded-lg mb-4 text-sm">{success}</div>
          )}

          {/* Step 1: Enter Email */}
          {step === 1 && (
            <>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Account</h1>
              <p className="text-gray-500 text-sm mb-6">Enter your email. We'll send a verification OTP.</p>
              <form onSubmit={handleSendOTP}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none mb-4"
                  placeholder="you@example.com"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {loading ? "Sending OTP..." : "Send Verification OTP"}
                </button>
              </form>
            </>
          )}

          {/* Step 2: Verify OTP */}
          {step === 2 && (
            <>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Verify Email</h1>
              <p className="text-gray-500 text-sm mb-6">
                Enter the 6-digit OTP sent to <span className="font-semibold text-gray-900">{email}</span>
              </p>
              <form onSubmit={handleVerifyOTP}>
                <label className="block text-sm font-medium text-gray-700 mb-1">6-Digit OTP</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none mb-4 text-center text-2xl font-mono tracking-[0.5em]"
                  placeholder="000000"
                />
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>
              </form>
              <button
                onClick={() => { setStep(1); setOtp(""); setError(""); }}
                className="w-full mt-3 text-purple-600 text-sm hover:underline"
              >
                ← Change email / Resend OTP
              </button>
            </>
          )}

          {/* Step 3: Set Password */}
          {step === 3 && (
            <>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Set Password</h1>
              <p className="text-gray-500 text-sm mb-6">
                Email verified! Now set your password for <span className="font-semibold text-gray-900">{email}</span>
              </p>
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                    placeholder="Min 6 characters"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                    placeholder="Re-enter password"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </button>
              </form>
            </>
          )}

          <p className="text-center text-gray-500 mt-6 text-sm">
            Already have an account?{" "}
            <Link href="/login" className="text-purple-600 font-semibold hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
