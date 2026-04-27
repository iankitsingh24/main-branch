"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function LogoutSuccess() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown <= 0) {
      router.push("/");
      return;
    }
    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, router]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
        {/* Checkmark Icon */}
        <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <svg
            className="w-10 h-10 text-green-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          You have been successfully logged out
        </h1>
        <p className="text-gray-500 mb-6">
          Thank you for visiting <span className="font-semibold text-purple-600">ApnaStore</span>. We hope to see you again soon!
        </p>

        <p className="text-sm text-gray-400 mb-6">
          Redirecting to home in <span className="font-semibold text-purple-600">{countdown}</span> seconds...
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="bg-purple-600 text-white px-6 py-2.5 rounded-full hover:bg-purple-700 transition-all font-semibold"
          >
            Go to Home
          </Link>
          <Link
            href="/login"
            className="border border-purple-600 text-purple-600 px-6 py-2.5 rounded-full hover:bg-purple-50 transition-all font-semibold"
          >
            Login Again
          </Link>
        </div>
      </div>
    </div>
  );
}
