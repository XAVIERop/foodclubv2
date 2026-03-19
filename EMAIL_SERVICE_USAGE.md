# 📧 Email Service Usage Guide

**Service:** Brevo API for Transactional Emails  
**File:** `src/services/emailService.ts`

---

## ✅ Setup Complete

The email service is ready! You just need to:

1. **Get your Brevo API Key**
2. **Add it to `.env.local`**
3. **Start using it!**

---

## 🔑 Step 1: Get Brevo API Key

1. **Login to Brevo Dashboard**
   - Go to: https://app.brevo.com
   - Login with your account

2. **Get API Key**
   - Go to: **Settings** → **SMTP & API** → **API Keys**
   - Click **"Generate a new API key"**
   - Name it: "MUJ Food Club - Transactional Emails"
   - Copy the API key

3. **Add to `.env.local`**
   ```bash
   VITE_BREVO_API_KEY=your-api-key-here
   VITE_BREVO_SENDER_EMAIL=support@mujfoodclub.in
   VITE_BREVO_SENDER_NAME=MUJ Food Club
   VITE_BREVO_REPLY_TO=support@mujfoodclub.in
   VITE_APP_URL=https://mujfoodclub.in
   ```

---

## 📧 Step 2: Use the Email Service

### Example 1: Send Order Confirmation

```typescript
import { emailService } from '@/services/emailService';

// After order is created
const result = await emailService.sendOrderConfirmation(order, orderItems);

if (result.success) {
  console.log('Order confirmation email sent!');
} else {
  console.error('Failed to send email:', result.error);
}
```

### Example 2: Send Order Status Update

```typescript
// When order status changes
const result = await emailService.sendOrderStatusUpdate(order, 'preparing');

if (result.success) {
  console.log('Status update email sent!');
}
```

### Example 3: Send Payment Receipt

```typescript
// After payment is successful
const result = await emailService.sendPaymentReceipt(paymentTransaction, order);

if (result.success) {
  console.log('Payment receipt sent!');
}
```

### Example 4: Send Custom Email

```typescript
const result = await emailService.sendEmail({
  to: 'user@example.com',
  subject: 'Custom Email Subject',
  htmlContent: '<h1>Hello!</h1><p>This is a custom email.</p>',
  tags: ['custom', 'notification']
});
```

---

## 🔗 Step 3: Integrate with Order Flow

### In Order Creation (Checkout.tsx or similar)

```typescript
// After order is successfully created
import { emailService } from '@/services/emailService';

// ... order creation code ...

// Send order confirmation email
try {
  const emailResult = await emailService.sendOrderConfirmation(order, orderItems);
  if (!emailResult.success) {
    console.warn('Failed to send order confirmation email:', emailResult.error);
    // Don't fail the order if email fails
  }
} catch (error) {
  console.error('Email service error:', error);
  // Don't fail the order if email fails
}
```

### In Order Status Updates

```typescript
// When order status changes (in POS Dashboard or similar)
import { emailService } from '@/services/emailService';

// ... status update code ...

// Send status update email
try {
  await emailService.sendOrderStatusUpdate(order, newStatus);
} catch (error) {
  console.error('Failed to send status update email:', error);
}
```

### In Payment Success Handler

```typescript
// After payment is successful
import { emailService } from '@/services/emailService';

// ... payment processing code ...

// Send payment receipt
try {
  await emailService.sendPaymentReceipt(paymentTransaction, order);
} catch (error) {
  console.error('Failed to send payment receipt:', error);
}
```

---

## 🧪 Step 4: Test the Email Service

Create a test file or add to your existing code:

```typescript
// Test email service
import { emailService } from '@/services/emailService';

async function testEmail() {
  const result = await emailService.sendEmail({
    to: 'your-email@example.com',
    subject: 'Test Email from MUJ Food Club',
    htmlContent: '<h1>Test Email</h1><p>This is a test email from the email service.</p>',
    tags: ['test']
  });

  console.log('Email result:', result);
}

// Call testEmail() to test
```

---

## 📋 Available Methods

### `sendEmail(options)`
Send a custom email.

**Parameters:**
- `to`: Email address(es) - string or array
- `subject`: Email subject
- `htmlContent`: HTML email content
- `textContent`: Plain text version (optional, auto-generated if not provided)
- `replyTo`: Reply-to email (optional)
- `tags`: Array of tags for tracking (optional)
- `params`: Template parameters (optional)

### `sendOrderConfirmation(order, orderItems)`
Send order confirmation email.

**Parameters:**
- `order`: Order object
- `orderItems`: Array of order items

### `sendOrderStatusUpdate(order, newStatus)`
Send order status update email.

**Parameters:**
- `order`: Order object
- `newStatus`: New status string ('confirmed', 'preparing', 'on_the_way', 'completed', 'cancelled')

### `sendPaymentReceipt(payment, order)`
Send payment receipt email.

**Parameters:**
- `payment`: Payment transaction object
- `order`: Order object

---

## ⚙️ Configuration

### Environment Variables

Add these to your `.env.local`:

```bash
# Brevo API Key (required)
VITE_BREVO_API_KEY=your-api-key-here

# Sender Configuration (optional, has defaults)
VITE_BREVO_SENDER_EMAIL=support@mujfoodclub.in
VITE_BREVO_SENDER_NAME=MUJ Food Club
VITE_BREVO_REPLY_TO=support@mujfoodclub.in

# App URL (for email links)
VITE_APP_URL=https://mujfoodclub.in
```

---

## ✅ What's Ready

- ✅ Email service created
- ✅ Order confirmation template
- ✅ Order status update template
- ✅ Payment receipt template
- ✅ Error handling
- ✅ TypeScript types

---

## 🚀 Next Steps

1. **Get Brevo API Key** (from Brevo dashboard)
2. **Add to `.env.local`**
3. **Test sending an email**
4. **Integrate with order flow**

---

## 📝 Notes

- **Email failures won't break orders**: The service handles errors gracefully
- **Templates are customizable**: Edit the HTML in `emailService.ts`
- **Tags for tracking**: Use tags to track email performance in Brevo
- **Rate limits**: Brevo free tier has limits (check your plan)

---

**Ready to use!** Just add your API key and start sending emails! 🚀









