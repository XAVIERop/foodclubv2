import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-24 lg:pb-8">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Privacy Policy</CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Last updated: February 12, 2026
            </p>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <div className="space-y-6 text-sm leading-relaxed">
              <section>
                <h2 className="text-xl font-semibold mb-3">1. Introduction</h2>
                <p>
                  Welcome to Food Club, operated by <strong>Plattr Technologies LLP</strong> (GSTIN: 06ABIFP4220G1ZH), ("we," "our," or "us"). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our food ordering and delivery platform ("Service") available via our website at <a href="https://mujfoodclub.in" className="text-primary hover:underline">mujfoodclub.in</a> and our progressive web application "Food Club".
                </p>
                <p className="mt-2">
                  By using our Service, you agree to the collection and use of information in accordance with this Privacy Policy. If you do not agree with our policies and practices, please do not use our Service.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">2. Information We Collect</h2>
                <h3 className="text-lg font-medium mb-2">2.1 Information You Provide Directly</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Account Information:</strong> Full name, email address (institutional email), phone number when you create an account or sign in via Google OAuth</li>
                  <li><strong>Profile Information:</strong> Delivery address, hostel/block information, room number, residency scope (on-campus/off-campus)</li>
                  <li><strong>Order Information:</strong> Food orders, item selections, order notes, delivery preferences, special instructions</li>
                  <li><strong>Payment Information:</strong> Payment method selection (processed securely by our third-party payment processor — we do not store your card details)</li>
                  <li><strong>Communication:</strong> Messages, feedback, ratings, reviews, and support requests you send to us</li>
                </ul>

                <h3 className="text-lg font-medium mb-2 mt-4">2.2 Information Collected Automatically</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Device Information:</strong> Device type, operating system, unique device identifiers, browser type and version</li>
                  <li><strong>Usage Data:</strong> Pages visited, time and date of visits, time spent on pages, features used, click data</li>
                  <li><strong>Location Data:</strong> Approximate location based on your delivery address (we do not track real-time GPS location without explicit consent)</li>
                  <li><strong>Log Data:</strong> IP address, access times, app crashes, and system activity</li>
                  <li><strong>Cookies and Local Storage:</strong> We use cookies and browser local storage to maintain your session, remember preferences, and enhance your experience</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">3. How We Use Your Information</h2>
                <p>We use the information we collect for the following purposes:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Process, fulfill, and manage your food orders and deliveries</li>
                  <li>Create and manage your user account</li>
                  <li>Send order confirmations, status updates, and delivery notifications via email</li>
                  <li>Process payments through our third-party payment processor</li>
                  <li>Manage loyalty points, rewards, and promotional offers</li>
                  <li>Provide customer support and respond to your inquiries</li>
                  <li>Improve our Service, develop new features, and analyze usage trends</li>
                  <li>Send promotional offers and marketing communications (you can opt-out at any time)</li>
                  <li>Ensure the security and integrity of our Service and prevent fraud</li>
                  <li>Generate invoices and comply with tax and legal obligations (including GST)</li>
                  <li>Monitor and analyze usage patterns for performance optimization</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">4. Information Sharing and Disclosure</h2>
                <p>We do not sell, trade, or rent your personal information to third parties. We may share your information only in the following circumstances:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Partner Cafes:</strong> We share order details (items, delivery address, phone number) with partner cafes solely to fulfill your orders</li>
                  <li><strong>Delivery Partners:</strong> We share your name, phone number, and delivery address with delivery riders to complete your delivery</li>
                  <li><strong>Payment Processor (Razorpay):</strong> Payment data is shared with Razorpay Internet Software Private Limited for secure payment processing. Razorpay's privacy policy governs the handling of your payment data</li>
                  <li><strong>Analytics Providers (Google Analytics):</strong> We share anonymized usage data with Google Analytics to understand how users interact with our Service</li>
                  <li><strong>Error Tracking (Sentry):</strong> We share anonymized crash and error data with Sentry to improve app stability</li>
                  <li><strong>Email Services (Brevo):</strong> We share your email address with Brevo (formerly Sendinblue) to send transactional emails like order confirmations</li>
                  <li><strong>Infrastructure (Supabase):</strong> Your data is stored securely on Supabase cloud infrastructure</li>
                  <li><strong>Legal Requirements:</strong> When required by law, court order, or government request, or to protect our rights, safety, or property</li>
                  <li><strong>Business Transfers:</strong> In case of a merger, acquisition, reorganization, or sale of assets, your information may be transferred as part of that transaction</li>
                  <li><strong>With Your Consent:</strong> When you explicitly agree to share your information for a specific purpose</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">5. Data Storage and Security</h2>
                <p>
                  We implement appropriate technical and organizational security measures to protect your personal information, including:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>All data is transmitted over HTTPS (TLS/SSL encryption)</li>
                  <li>Passwords are hashed and never stored in plain text</li>
                  <li>Database access is protected by Row Level Security (RLS) policies</li>
                  <li>Payment information is handled by PCI-DSS compliant payment processors (Razorpay)</li>
                  <li>Regular security audits and monitoring</li>
                </ul>
                <p className="mt-2">
                  Your data is stored on secure cloud servers. While we strive to use commercially acceptable means to protect your personal information, no method of transmission over the internet or method of electronic storage is 100% secure, and we cannot guarantee absolute security.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">6. Data Retention</h2>
                <p>
                  We retain your personal information for as long as your account is active or as needed to provide you our Service. Specifically:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Account data:</strong> Retained until you request account deletion</li>
                  <li><strong>Order history:</strong> Retained for a minimum of 8 years for tax and legal compliance under Indian law</li>
                  <li><strong>Payment records:</strong> Retained as required by applicable financial regulations</li>
                  <li><strong>Loyalty points:</strong> Points expire after 90 days of earning; transaction records are retained with your account</li>
                  <li><strong>Analytics data:</strong> Anonymized usage data may be retained indefinitely for service improvement</li>
                </ul>
                <p className="mt-2">
                  When you delete your account, we will delete or anonymize your personal information within 30 days, except where we are required to retain it for legal, tax, or regulatory purposes.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">7. Your Rights and Choices</h2>
                <p>You have the following rights regarding your personal information:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Access:</strong> Request access to the personal data we hold about you</li>
                  <li><strong>Correction:</strong> Request correction of inaccurate or incomplete personal data</li>
                  <li><strong>Deletion:</strong> Request deletion of your account and associated personal data</li>
                  <li><strong>Portability:</strong> Request a copy of your data in a structured, machine-readable format</li>
                  <li><strong>Opt-out:</strong> Unsubscribe from marketing communications at any time</li>
                  <li><strong>Withdraw Consent:</strong> Withdraw your consent for data processing at any time (this will not affect the lawfulness of processing done before withdrawal)</li>
                </ul>
                <p className="mt-3">
                  <strong>To request data deletion or exercise any of these rights:</strong>
                </p>
                <ul className="list-disc pl-6 space-y-1 mt-1">
                  <li>Email us at <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a> with the subject line "Data Deletion Request" or "Data Access Request"</li>
                  <li>We will process your request within 30 days of receiving it</li>
                  <li>We may ask you to verify your identity before processing the request</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">8. Cookies and Tracking Technologies</h2>
                <p>
                  We use cookies and similar tracking technologies to track activity on our Service and store certain information. These include:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Essential Cookies:</strong> Required for the Service to function (authentication, cart, session management)</li>
                  <li><strong>Analytics Cookies:</strong> Help us understand how users interact with our Service (Google Analytics)</li>
                  <li><strong>Preference Cookies:</strong> Remember your settings and preferences</li>
                </ul>
                <p className="mt-2">
                  You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. However, if you do not accept cookies, you may not be able to use some portions of our Service.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">9. Third-Party Services</h2>
                <p>
                  Our Service integrates with the following third-party services, each governed by their own privacy policies:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Razorpay</strong> — Payment processing (<a href="https://razorpay.com/privacy/" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Privacy Policy</a>)</li>
                  <li><strong>Google (OAuth, Analytics, Maps)</strong> — Authentication, analytics, and mapping (<a href="https://policies.google.com/privacy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Privacy Policy</a>)</li>
                  <li><strong>Supabase</strong> — Cloud database and authentication infrastructure (<a href="https://supabase.com/privacy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Privacy Policy</a>)</li>
                  <li><strong>Sentry</strong> — Error monitoring and crash reporting (<a href="https://sentry.io/privacy/" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Privacy Policy</a>)</li>
                  <li><strong>Brevo</strong> — Transactional email delivery (<a href="https://www.brevo.com/legal/privacypolicy/" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Privacy Policy</a>)</li>
                  <li><strong>Vercel</strong> — Website hosting and performance monitoring (<a href="https://vercel.com/legal/privacy-policy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Privacy Policy</a>)</li>
                </ul>
                <p className="mt-2">
                  We encourage you to review the privacy policies of these third-party services.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">10. Children's Privacy</h2>
                <p>
                  Our Service is intended for users who are at least 13 years old. We do not knowingly collect personal information from children under 13. If you are a parent or guardian and believe your child has provided us with personal information, please contact us at <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a>, and we will take steps to delete such information.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">11. Compliance with Indian Law</h2>
                <p>
                  This Privacy Policy is governed by and compliant with the applicable data protection laws of India, including:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>The Information Technology Act, 2000 and its amendments</li>
                  <li>The Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</li>
                  <li>The Digital Personal Data Protection Act, 2023 (as applicable and when notified)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">12. Changes to This Privacy Policy</h2>
                <p>
                  We may update this Privacy Policy from time to time. We will notify you of any significant changes by posting the new Privacy Policy on this page, updating the "Last updated" date, and where appropriate, sending you a notification via email. You are advised to review this Privacy Policy periodically for any changes. Changes are effective when they are posted on this page.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">13. Grievance Officer</h2>
                <p>
                  In accordance with the Information Technology Act, 2000, and the rules made thereunder, the Grievance Officer for the purpose of this Privacy Policy is:
                </p>
                <ul className="list-none pl-0 space-y-1 mt-2">
                  <li><strong>Name:</strong> Plattr Technologies LLP</li>
                  <li><strong>Phone/WhatsApp:</strong> <a href="tel:+919625851220" className="text-primary hover:underline">+91 96258 51220</a></li>
                  <li><strong>Email:</strong> <a href="mailto:support@mujfoodclub.in" className="text-primary hover:underline">support@mujfoodclub.in</a></li>
                  <li><strong>Address:</strong> Manipal University Road, Jaipur, Rajasthan, India</li>
                </ul>
                <p className="mt-2">
                  The Grievance Officer shall address any complaints or concerns regarding the processing of personal data within 30 days of receiving the complaint.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-3">14. Contact Us</h2>
                <p>
                  If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:
                </p>
                <ul className="list-none pl-0 space-y-1 mt-2">
                  <li><strong>Business:</strong> Plattr Technologies LLP</li>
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

export default PrivacyPolicy;
