export const metadata = { title: 'Refund Policy' };

export default function RefundPolicy() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Refund & Return Policy</h1>

      <div className="prose prose-gray max-w-none space-y-6 text-gray-600 text-sm leading-relaxed">
        <p><strong>Last updated:</strong> April 2026</p>

        <h2 className="text-lg font-bold text-gray-900 mt-8">1. Return Eligibility</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Returns are accepted within <strong>7 days</strong> of delivery</li>
          <li>The product must be unused, unwashed, and in its original packaging</li>
          <li>Items marked as "non-returnable" cannot be returned</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">2. How to Request a Return</h2>
        <ol className="list-decimal pl-6 space-y-1">
          <li>Go to <strong>My Orders</strong> page</li>
          <li>Click <strong>"Return"</strong> on the delivered order</li>
          <li>Your return request will be reviewed within 24-48 hours</li>
          <li>Once approved, we'll arrange a pickup or provide return instructions</li>
        </ol>

        <h2 className="text-lg font-bold text-gray-900 mt-8">3. Refund Process</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>UPI Orders:</strong> Refund will be credited to the original UPI ID within 5-7 business days</li>
          <li><strong>COD Orders:</strong> Refund will be initiated via bank transfer — you'll be contacted for your bank details</li>
          <li>You'll receive an email confirmation once the refund is processed</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">4. Cancellations</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Orders can be cancelled anytime <strong>before shipping</strong></li>
          <li>Stock is automatically restored upon cancellation</li>
          <li>If payment was already made, a full refund will be processed</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">5. Damaged or Wrong Items</h2>
        <p>If you received a damaged or incorrect product:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Contact us immediately via the <strong>Contact Us</strong> page</li>
          <li>Include your Order ID and photos of the issue</li>
          <li>We'll arrange a free replacement or full refund</li>
        </ul>

        <h2 className="text-lg font-bold text-gray-900 mt-8">6. Contact</h2>
        <p>For refund queries, email us at <strong>support@apnastore.in</strong> with your Order ID.</p>
      </div>
    </main>
  );
}
