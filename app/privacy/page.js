export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPolicy() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Privacy Policy</h1>

      <div className="prose prose-gray max-w-none space-y-6 text-gray-600 text-sm leading-relaxed">
        <p><strong>Last updated:</strong> April 2026</p>

        <h2 className="text-lg font-bold text-gray-900 mt-8">1. Information We Collect</h2>
        <p>We collect the following information when you use ApnaStore:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>Account Information:</strong> Email address, full name, phone number</li>
          <li><strong>Order Information:</strong> Delivery address, payment method, order history</li>
          <li><strong>Usage Data:</strong> Pages visited, products viewed (for improving your experience)</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">2. How We Use Your Information</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>To process and deliver your orders</li>
          <li>To send order status updates via email</li>
          <li>To verify your identity during login and signup (OTP verification)</li>
          <li>To provide customer support</li>
          <li>To improve our products and services</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">3. Data Security</h2>
        <p>We take your data security seriously:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Passwords are encrypted using industry-standard bcrypt hashing</li>
          <li>All communications are secured via HTTPS</li>
          <li>We never store your payment card details</li>
          <li>OTPs expire after 10 minutes and are single-use</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">4. Data Sharing</h2>
        <p>We do <strong>not</strong> sell or share your personal data with third parties, except:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Delivery partners (only your address and phone for shipping)</li>
          <li>Payment processors (for UPI transactions)</li>
          <li>When required by law</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">5. Your Rights</h2>
        <p>You can update or delete your personal information at any time from your Profile page. To request full account deletion, contact us at <strong>support@apnastore.in</strong>.</p>

        <h2 className="text-lg font-bold text-gray-900 mt-8">6. Contact</h2>
        <p>For any privacy-related questions, email us at <strong>support@apnastore.in</strong>.</p>
      </div>
    </main>
  );
}
