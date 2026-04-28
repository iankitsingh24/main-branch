"use client";

import { useState } from "react";
import Link from "next/link";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await axios.post(`${API_URL}/api/contact`, {
        Name: name,
        Email: email,
        Subject: subject,
        Message: message,
      });
      setSubmitted(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to send message. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <Link href="/" className="text-purple-600 hover:underline text-sm">← Back to Home</Link>
      <h1 className="text-3xl font-bold text-gray-900 mt-4 mb-2">Contact Us</h1>
      <p className="text-gray-500 mb-8">Have a question or need help? We'd love to hear from you.</p>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Contact Form */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {submitted ? (
            <div className="text-center py-12">
              <span className="text-5xl">✅</span>
              <h2 className="text-xl font-bold text-gray-900 mt-4">Message Sent!</h2>
              <p className="text-gray-500 mt-2">We'll get back to you within 24 hours.</p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-6 bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 font-medium"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Your Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                  placeholder="Ankit Kumar"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                  placeholder="ankit@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject <span className="text-red-500">*</span></label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white"
                >
                  <option value="">Select a topic</option>
                  <option value="Order Issue">Order Issue</option>
                  <option value="Return/Refund">Return / Refund</option>
                  <option value="Product Query">Product Query</option>
                  <option value="Payment Issue">Payment Issue</option>
                  <option value="Feedback">Feedback</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message <span className="text-red-500">*</span></label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={5}
                  minLength={10}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
                  placeholder="Describe your issue or question..."
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50"
              >
                {loading ? "Sending..." : "Send Message"}
              </button>
              {error && <p className="text-red-500 text-sm text-center mt-2">{error}</p>}
            </form>
          )}
        </div>

        {/* Contact Info */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Get in Touch</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <span className="text-2xl">📧</span>
                <div>
                  <p className="font-medium text-gray-900">Email</p>
                  <p className="text-sm text-gray-500">myapnastoresupport@gmail.com</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="text-2xl">📞</span>
                <div>
                  <p className="font-medium text-gray-900">Phone</p>
                  <p className="text-sm text-gray-500">+91 98765 43210</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="text-2xl">📍</span>
                <div>
                  <p className="font-medium text-gray-900">Address</p>
                  <p className="text-sm text-gray-500">AnkitStore HQ, Mumbai, Maharashtra 400001</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="text-2xl">⏰</span>
                <div>
                  <p className="font-medium text-gray-900">Working Hours</p>
                  <p className="text-sm text-gray-500">Mon - Sat, 10:00 AM - 7:00 PM IST</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-purple-50 rounded-2xl p-6 border border-purple-100">
            <h3 className="font-bold text-purple-900 mb-2">Quick Help</h3>
            <ul className="text-sm text-purple-700 space-y-2">
              <li>🔄 For returns, go to <Link href="/orders" className="underline font-medium">My Orders</Link> and cancel within 24hrs</li>
              <li>📦 Track your order status in <Link href="/orders" className="underline font-medium">My Orders</Link></li>
              <li>🔒 Update your password from <Link href="/profile" className="underline font-medium">My Profile</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
