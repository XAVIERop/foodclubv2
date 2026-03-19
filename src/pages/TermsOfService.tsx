import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-24 lg:pb-8">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Terms of Service</CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Last updated: February 12, 2026
            </p>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <div className="space-y-6 text-sm leading-relaxed">
              <section>
                <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
                <p>
                  By accessing and using the Food Club platform ("Service"), operated by <strong>Plattr Technologies LLP</strong> (GSTIN: 06ABIFP4220G1ZH) ("we," "our," or "us"), you accept and agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, please do not use the Service.
                </p>
                <p className="mt-2">
                  These Terms constitute a legally binding agreement between you and Plattr Technologies LLP. We may update these Terms from time to time, and your continued use of the Service after such changes constitutes acceptance of the revised Terms.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">2. Description of Service</h2>
                <p>
                  Food Club is a food ordering and delivery platform accessible via our website at <a href="https://mujfoodclub.in" className="text-primary hover:underline">mujfoodclub.in</a> and our progressive web application. The Service connects users ("Customers") with partner cafes and restaurants ("Cafe Partners") near Manipal University Jaipur (MUJ), Dehmi Kalan, Jaipur, Rajasthan. We facilitate ordering, payment processing, and delivery of food items.
                </p>
                <p className="mt-2">
                  <strong>Food Club acts as an intermediary</strong> between Customers and Cafe Partners. We do not prepare, cook, or manufacture any food items. All food items are prepared by the respective Cafe Partners.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">3. User Accounts</h2>
                <h3 className="text-lg font-medium mb-2">3.1 Account Creation</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>You must be at least 13 years old to create an account</li>
                  <li>You must provide accurate, current, and complete information during registration</li>
                  <li>You are responsible for maintaining the confidentiality of your account credentials</li>
                  <li>You are responsible for all activities that occur under your account</li>
                  <li>You must notify us immediately of any unauthorized use of your account</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">3.2 Account Types</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>GHS Users:</strong> Users with @muj.manipal.edu email addresses — can access all cafes (GHS and off-campus)</li>
                  <li><strong>Off-Campus Users:</strong> Users with other email addresses — can access off-campus cafes only</li>
                  <li><strong>Guest Users:</strong> Users who place table/dine-in orders without creating an account</li>
                  <li>Different user types may have access to different cafes, features, and payment options</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">3.3 Account Suspension & Termination</h3>
                <p>We may suspend or terminate your account if you:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Violate these Terms or any applicable laws</li>
                  <li>Provide false or misleading information</li>
                  <li>Engage in fraudulent activity, including fake orders or fake complaints for refunds</li>
                  <li>Abuse, threaten, or harass Cafe Partners, delivery partners, or other users</li>
                  <li>Repeatedly fail to accept deliveries or are unavailable at the delivery location</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">4. Orders</h2>
                <h3 className="text-lg font-medium mb-2">4.1 Order Placement</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>All orders placed through the Service are offers to purchase, subject to acceptance by the Cafe Partner</li>
                  <li>Cafe Partners reserve the right to refuse, cancel, or modify any order</li>
                  <li>An order is confirmed only when the Cafe Partner explicitly accepts it through the platform</li>
                  <li>Menu prices, item availability, and descriptions are provided by Cafe Partners and may change without prior notice</li>
                  <li>Images of food items are for illustrative purposes and may differ from the actual product</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">4.2 Order Types</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Delivery Orders:</strong> Orders delivered to your specified location by our delivery partners</li>
                  <li><strong>Table/Dine-In Orders:</strong> Orders placed while physically present at a Cafe Partner's premises via QR code</li>
                  <li><strong>Takeaway Orders:</strong> Orders you pick up directly from the Cafe Partner's premises</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">4.3 Delivery</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Delivery times shown are estimates and are not guaranteed</li>
                  <li>You must provide an accurate and accessible delivery address</li>
                  <li>You are responsible for being available to receive your order at the specified location</li>
                  <li>Delivery areas are limited to Manipal University Jaipur campus and nearby locations as determined by us</li>
                  <li>We are not responsible for delays caused by traffic, weather, or other factors beyond our control</li>
                  <li>If you are not available at the delivery location, the delivery partner will attempt to contact you. If you remain unreachable, the order may be cancelled without a refund</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">5. Pricing, Taxes & Payments</h2>
                <h3 className="text-lg font-medium mb-2">5.1 Pricing</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>All prices on the Service are in Indian Rupees (INR)</li>
                  <li>Menu prices are set by the respective Cafe Partners</li>
                  <li>For off-campus cafes, listed prices are <strong>GST-exclusive</strong> — applicable GST (currently 5% for restaurant services) is added at checkout</li>
                  <li>Additional charges may apply, including delivery fees, platform convenience fees, and surge pricing during peak hours</li>
                  <li>Prices may vary between the platform and the Cafe Partner's physical outlet</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">5.2 Taxes</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>All applicable taxes (including GST) are displayed at checkout before you confirm your order</li>
                  <li>Tax invoices are generated for each order and available in your order history</li>
                  <li>For Cafe Partners without their own GST registration, invoices are issued under Plattr Technologies LLP's GSTIN (06ABIFP4220G1ZH) as per applicable tax laws</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">5.3 Payment Methods</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Online Payment:</strong> UPI, credit/debit cards, net banking, and wallets via Razorpay</li>
                  <li><strong>Cash on Delivery (COD):</strong> Available for eligible orders (subject to order value limits and cafe policies)</li>
                  <li>All online payments are processed securely by our payment partners (Razorpay). We do not store your card details</li>
                  <li>Payment must be completed at the time of order placement (for online payments) or upon delivery (for COD)</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">5.4 Points & Rewards</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>You may earn loyalty points on eligible orders as displayed on the platform</li>
                  <li>Points have no cash value and cannot be transferred, sold, or exchanged for cash</li>
                  <li>Points expire 90 days after earning</li>
                  <li>We reserve the right to modify, suspend, or terminate the loyalty program at any time</li>
                  <li>Abuse of the points system (including through fake accounts or fraudulent orders) may result in forfeiture of points and account suspension</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">6. Cancellations & Refunds</h2>
                <p>
                  Cancellations and refunds are governed by our <a href="/refund-policy" className="text-primary hover:underline">Refund & Cancellation Policy</a>, which forms an integral part of these Terms. Key points:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Orders may be cancelled free of charge before confirmation by the Cafe Partner</li>
                  <li>Once an order is confirmed or being prepared, cancellation may not be possible</li>
                  <li>Refunds for eligible cancellations are processed within 5-7 business days</li>
                  <li>Refund requests must be raised within 24 hours of order delivery/cancellation</li>
                  <li>We reserve the right to deny refund requests that are fraudulent or in bad faith</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">7. Food Quality & Safety</h2>
                <ul className="list-disc pl-6 space-y-1">
                  <li>All food items are prepared by Cafe Partners, not by Food Club/Plattr Technologies LLP</li>
                  <li>Cafe Partners are solely responsible for the quality, safety, hygiene, and preparation of food items</li>
                  <li>We do not guarantee that food items are free from allergens. If you have food allergies, please contact the Cafe Partner directly or add special instructions to your order</li>
                  <li>We encourage you to inspect your order upon delivery and report any issues immediately</li>
                  <li>Any food quality complaints should be reported within 2 hours of delivery for investigation</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">8. User Conduct</h2>
                <p>By using the Service, you agree not to:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Use the Service for any illegal or unauthorized purpose</li>
                  <li>Violate any applicable laws, rules, or regulations</li>
                  <li>Place false, fraudulent, or speculative orders</li>
                  <li>Interfere with or disrupt the Service, servers, or networks</li>
                  <li>Attempt to gain unauthorized access to any portion of the Service</li>
                  <li>Use automated systems, bots, or scripts to access the Service</li>
                  <li>Impersonate any person or entity</li>
                  <li>Harass, abuse, threaten, or intimidate other users, Cafe Partners, or delivery partners</li>
                  <li>Submit false complaints or refund claims</li>
                  <li>Create multiple accounts to exploit promotions, discounts, or referral programs</li>
                  <li>Reverse-engineer, decompile, or attempt to extract the source code of the Service</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">9. Intellectual Property</h2>
                <p>
                  The Service and its original content, features, functionality, design, logos, and branding (including the "Food Club" name and logo) are owned by Plattr Technologies LLP and are protected by applicable intellectual property laws.
                </p>
                <p className="mt-2">
                  You may not reproduce, distribute, modify, create derivative works of, publicly display, or exploit any content from the Service without our prior written consent.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">10. Limitation of Liability</h2>
                <p>
                  Food Club (Plattr Technologies LLP) acts as an intermediary platform. To the maximum extent permitted by applicable law:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>We are <strong>not responsible</strong> for the quality, safety, legality, or allergen content of food items prepared by Cafe Partners</li>
                  <li>We are <strong>not responsible</strong> for the accuracy of menu descriptions, images, or prices provided by Cafe Partners</li>
                  <li>We are <strong>not responsible</strong> for any food-borne illness, allergic reaction, or health issue arising from food consumption</li>
                  <li>We are <strong>not liable</strong> for delivery delays caused by factors beyond our reasonable control</li>
                  <li>We are <strong>not liable</strong> for any disputes between you and Cafe Partners regarding food quality or service</li>
                  <li>Our total aggregate liability to you for any claims arising from the Service shall not exceed the amount you paid for the specific order giving rise to the claim</li>
                  <li>In no event shall we be liable for any indirect, incidental, special, consequential, or punitive damages</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">11. Indemnification</h2>
                <p>
                  You agree to defend, indemnify, and hold harmless Plattr Technologies LLP and its partners, officers, employees, and agents from and against any claims, liabilities, damages, losses, and expenses (including reasonable legal fees) arising out of or in any way connected with:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Your use of or access to the Service</li>
                  <li>Your violation of these Terms</li>
                  <li>Your violation of any applicable law or the rights of any third party</li>
                  <li>Any false or fraudulent order or refund claim made by you</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">12. Third-Party Services</h2>
                <p>
                  The Service integrates with third-party services including payment gateways (Razorpay), authentication providers (Google OAuth), and others. Your use of these third-party services is subject to their respective terms and privacy policies. We are not responsible for the actions or omissions of these third-party providers.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">13. Privacy</h2>
                <p>
                  Your use of the Service is also governed by our <a href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</a>, which is incorporated into these Terms by reference. Please review it to understand how we collect, use, and protect your personal information.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">14. Termination</h2>
                <p>
                  We may terminate or suspend your account and access to the Service immediately, without prior notice or liability, for any reason, including but not limited to a breach of these Terms. Upon termination:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Your right to use the Service will cease immediately</li>
                  <li>Any pending orders may be cancelled</li>
                  <li>Accumulated loyalty points will be forfeited</li>
                  <li>Provisions of these Terms that by their nature should survive termination shall survive (including liability, indemnification, and dispute resolution)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">15. Dispute Resolution</h2>
                <p>
                  Any disputes arising out of or relating to these Terms or the Service shall first be attempted to be resolved through good faith negotiation by contacting us at <a href="tel:+919625851220" className="text-primary hover:underline">+91 96258 51220</a> or <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a>. If a resolution cannot be reached within 30 days, the dispute shall be subject to the exclusive jurisdiction of the courts in Jaipur, Rajasthan, India.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">16. Governing Law</h2>
                <p>
                  These Terms shall be governed by and construed in accordance with the laws of India, including but not limited to the Information Technology Act, 2000, the Consumer Protection Act, 2019, the Digital Personal Data Protection Act, 2023, and the Indian Contract Act, 1872, without regard to conflict of law provisions.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">17. Changes to Terms</h2>
                <p>
                  We reserve the right to modify these Terms at any time. We will notify users of material changes by posting the updated Terms on this page and updating the "Last updated" date. For significant changes, we may also send an email notification. Your continued use of the Service after changes are posted constitutes acceptance of the revised Terms.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">18. Severability</h2>
                <p>
                  If any provision of these Terms is found to be unenforceable or invalid by a court of competent jurisdiction, the remaining provisions shall remain in full force and effect.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">19. Contact Information</h2>
                <p>
                  If you have any questions about these Terms of Service, please contact us:
                </p>
                <ul className="list-none pl-0 space-y-1 mt-2">
                  <li><strong>Business:</strong> Plattr Technologies LLP</li>
                  <li><strong>GSTIN:</strong> 06ABIFP4220G1ZH</li>
                  <li><strong>Phone/WhatsApp:</strong> <a href="tel:+919625851220" className="text-primary hover:underline">+91 96258 51220</a></li>
                  <li><strong>Email:</strong> <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a></li>
                  <li><strong>Website:</strong> <a href="https://mujfoodclub.in" className="text-primary hover:underline">https://mujfoodclub.in</a></li>
                  <li><strong>Address:</strong> Manipal University Road, Jaipur, Rajasthan, India</li>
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

export default TermsOfService;

