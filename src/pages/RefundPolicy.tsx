import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const RefundPolicy = () => {
  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-24 lg:pb-8">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Refund & Cancellation Policy</CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Last updated: February 12, 2026
            </p>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <div className="space-y-6 text-sm leading-relaxed">
              <section>
                <h2 className="text-xl font-semibold mb-3">1. Introduction</h2>
                <p>
                  This Refund & Cancellation Policy applies to all orders placed through the Food Club platform, operated by <strong>Plattr Technologies LLP</strong> (GSTIN: 06ABIFP4220G1ZH). By placing an order, you agree to this policy. This policy forms an integral part of our <a href="/terms-of-service" className="text-primary hover:underline">Terms of Service</a>.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">2. Order Cancellation</h2>
                <h3 className="text-lg font-medium mb-2">2.1 Customer Cancellation</h3>
                <p>You may cancel your order under the following conditions:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Before Order Confirmation:</strong> You can cancel your order free of charge if the cafe has not yet confirmed/accepted it</li>
                  <li><strong>After Order Confirmation:</strong> Once the cafe confirms the order, cancellation is subject to the cafe's policy and may incur charges up to the full order value</li>
                  <li><strong>During Preparation:</strong> If the cafe has started preparing your order, cancellation is generally not possible. Refund eligibility will be determined on a case-by-case basis</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">2.2 How to Cancel</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Navigate to "My Orders" in your account</li>
                  <li>Select the order you wish to cancel</li>
                  <li>Tap "Cancel Order" if the option is available</li>
                  <li>If the cancel option is not available, contact support immediately at <a href="tel:+919625851220" className="text-primary hover:underline">+91 96258 51220</a> or <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a></li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">2.3 Cafe/Restaurant Cancellation</h3>
                <p>If a cafe cancels your order:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>You will be notified immediately via the app/email</li>
                  <li>A full refund will be processed automatically</li>
                  <li>You may receive a discount coupon as compensation (at our discretion)</li>
                  <li>Common reasons for cafe cancellation: item unavailability, cafe closing early, or operational issues</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">3. Refund Eligibility</h2>
                <h3 className="text-lg font-medium mb-2">3.1 Full Refund</h3>
                <p>You are eligible for a full refund in the following cases:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Order cancelled before confirmation by the cafe</li>
                  <li>Order cancelled by the cafe/restaurant</li>
                  <li>Order not delivered due to technical issues on our platform</li>
                  <li>Wrong order delivered (entirely different from what was ordered)</li>
                  <li>Food quality issues (spoiled, contaminated, or unsafe food) — with evidence</li>
                  <li>Order not delivered within a reasonable time and you no longer wish to accept it</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">3.2 Partial Refund</h3>
                <p>You may be eligible for a partial refund in the following cases:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Missing items from your order (refund for missing items only)</li>
                  <li>Minor quality issues affecting specific items (refund for affected items only)</li>
                  <li>Significant delay beyond the estimated delivery time (amount determined case-by-case)</li>
                  <li>Incorrect item received as part of a multi-item order (refund for incorrect item only)</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">3.3 No Refund</h3>
                <p>Refunds will <strong>not</strong> be provided in the following cases:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Order delivered successfully and as ordered</li>
                  <li>Change of mind or taste preference after the order is confirmed/prepared</li>
                  <li>Customer not available at the delivery location despite delivery partner's attempts to contact</li>
                  <li>Incorrect delivery address provided by the customer</li>
                  <li>Order cancelled after preparation has started (unless due to our error or the cafe's error)</li>
                  <li>Complaints raised more than 24 hours after delivery</li>
                  <li>Fraudulent or repeated unsubstantiated complaints</li>
                  <li>Items consumed before raising a complaint (unless for health/safety issues)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">4. Refund Process</h2>
                <h3 className="text-lg font-medium mb-2">4.1 Requesting a Refund</h3>
                <p>To request a refund:</p>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>Contact our support team at <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a> <strong>within 24 hours</strong> of order delivery or cancellation</li>
                  <li>Provide your order number and a clear description of the issue</li>
                  <li>Include photos or evidence where applicable (mandatory for quality-related complaints)</li>
                  <li>Our team will review your request and respond within 2-3 business days</li>
                </ol>

                <h3 className="text-lg font-medium mb-2 mt-4">4.2 Refund Processing Time</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Review Period:</strong> 2-3 business days from the date of request</li>
                  <li><strong>Approval Notification:</strong> You will be notified via email once a decision is made</li>
                  <li><strong>Processing Time:</strong> 5-7 business days after approval for the refund to reflect in your account</li>
                  <li><strong>Total Time:</strong> 7-10 business days from request to refund</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">4.3 Refund Method</h3>
                <p>Refunds will be processed through the same payment method used for the original order:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Online Payment (UPI/Card/Wallet/Net Banking):</strong> Refunded to the original payment source via Razorpay</li>
                  <li><strong>Cash on Delivery:</strong> Refund processed via bank transfer (you may be asked to provide bank account or UPI details)</li>
                  <li><strong>Food Club Points:</strong> If points were used, they will be credited back to your points balance</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">5. Special Cases</h2>
                <h3 className="text-lg font-medium mb-2">5.1 Delivery Issues</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>If delivery is delayed beyond 60 minutes from the estimated time, contact support at <a href="tel:+919625851220" className="text-primary hover:underline">+91 96258 51220</a> for resolution options</li>
                  <li>If an order is not delivered at all, a full refund will be processed</li>
                  <li>If the delivery partner cannot reach you, they will attempt to contact you via phone. Please respond within 15 minutes, or the order may be considered delivered/undeliverable</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">5.2 Food Quality & Safety Issues</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Report quality issues <strong>within 2 hours</strong> of delivery</li>
                  <li>Provide clear photographs of the issue as evidence</li>
                  <li>Our team will investigate with the Cafe Partner and provide an appropriate resolution</li>
                  <li>For serious food safety concerns, please also contact local food safety authorities</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">5.3 Table/Dine-In Orders</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>For dine-in/table orders, please raise any issues directly with the cafe staff immediately</li>
                  <li>Refunds for dine-in orders are handled by the respective Cafe Partner</li>
                  <li>If the cafe is unable to resolve your issue, contact us for mediation</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">6. Promotional Offers & Discounts</h2>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Refund amount is calculated based on the <strong>amount actually paid</strong> by you, not the original price before discounts</li>
                  <li>Promotional discount amounts are not refundable separately</li>
                  <li>If you cancel an order that used a promotional code, the code may or may not be reusable depending on the promotion terms</li>
                  <li>Loyalty points used on a cancelled order will be restored to your balance</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">7. Dispute Resolution</h2>
                <p>
                  If you are not satisfied with our refund decision:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>You may request a review by emailing <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a> with "Refund Dispute" in the subject line</li>
                  <li>Provide any additional information or documentation to support your case</li>
                  <li>A senior team member will review and respond within 5 business days</li>
                  <li>Our decision after the review will be final and binding</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">8. Anti-Fraud Measures</h2>
                <p>
                  We take fraudulent refund claims seriously. We reserve the right to:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Deny refund requests that appear fraudulent or submitted in bad faith</li>
                  <li>Suspend or terminate accounts with repeated unsubstantiated refund claims</li>
                  <li>Report fraudulent activity to law enforcement authorities if necessary</li>
                  <li>Deduct amounts from loyalty points or future orders if a fraudulent refund is identified after processing</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">9. Changes to This Policy</h2>
                <p>
                  We reserve the right to modify this Refund & Cancellation Policy at any time. Changes will be effective immediately upon posting on this page with an updated "Last updated" date. We encourage you to review this policy periodically.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">10. Contact Information</h2>
                <p>
                  For refund and cancellation requests, please contact us:
                </p>
                <ul className="list-none pl-0 space-y-1 mt-2">
                  <li><strong>Business:</strong> Plattr Technologies LLP</li>
                  <li><strong>Phone/WhatsApp:</strong> <a href="tel:+919625851220" className="text-primary hover:underline">+91 96258 51220</a></li>
                  <li><strong>Email:</strong> <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a></li>
                  <li><strong>Website:</strong> <a href="https://mujfoodclub.in" className="text-primary hover:underline">https://mujfoodclub.in</a></li>
                  <li><strong>Response Time:</strong> Within 24 hours during business days</li>
                </ul>
              </section>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
};

export default RefundPolicy;
