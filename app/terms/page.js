export const metadata = { title: 'Terms of Service' };

export default function Terms() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Terms of Service</h1>

      <div className="prose prose-gray max-w-none space-y-6 text-gray-600 text-sm leading-relaxed">
        <p><strong>Last updated:</strong> April 2026</p>

        <h2 className="text-lg font-bold text-gray-900 mt-8">1. Acceptance of Terms</h2>
        <p>By using ApnaStore, you agree to these Terms of Service. If you do not agree, please do not use our platform.</p>

        <h2 className="text-lg font-bold text-gray-900 mt-8">2. Account</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>You must provide a valid email address to create an account</li>
          <li>You are responsible for keeping your password secure</li>
          <li>One account per person — duplicate accounts may be suspended</li>
          <li>You must be 18+ or have parental consent to make purchases</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">3. Orders & Pricing</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>All prices are listed in Indian Rupees (₹) and include applicable taxes</li>
          <li>We reserve the right to update prices at any time</li>
          <li>Orders are confirmed only after successful stock verification</li>
          <li>We may cancel orders due to stock unavailability or pricing errors</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">4. Payment</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>Cash on Delivery (COD):</strong> Pay upon delivery</li>
          <li><strong>UPI:</strong> Pay via any UPI app before order confirmation</li>
          <li>We do not store any card or bank details</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">5. Shipping & Delivery</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Free shipping on orders above ₹500</li>
          <li>Delivery timelines depend on your location</li>
          <li>We are not responsible for delays caused by delivery partners</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">6. Cancellations</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>You can cancel an order before it is shipped</li>
          <li>Once shipped, cancellation is not possible — you can request a return after delivery</li>
          <li>Cancelled orders will have their stock restored automatically</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">7. Prohibited Actions</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Placing fraudulent or fake orders</li>
          <li>Attempting to exploit or hack the platform</li>
          <li>Using the platform for illegal or commercial scraping</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">8. Contact</h2>
        <p>Questions? Email us at <strong>support@apnastore.in</strong>.</p>
      </div>
    </main>
  );
}
