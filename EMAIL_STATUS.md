# 📧 Email Status - What's Currently Being Sent

**Last Updated:** January 2025

---

## ✅ **ACTIVELY SENT** (Currently Working)

### 1. **Order Confirmation Email** ✅
- **When:** Immediately after order is placed successfully
- **Where:** `src/pages/Checkout.tsx` (line ~827)
- **Who gets it:** 
  - ✅ Logged-in users with email addresses
  - ❌ Guest orders (skipped - no email)
  - ❌ Users without email (skipped)
- **Subject:** `Order Confirmation - {ORDER_NUMBER} | Food Club`
- **Content:**
  - Order number
  - Order date & time
  - Cafe name
  - Delivery block/address
  - Complete itemized list with prices
  - Subtotal
  - Delivery charges (if applicable)
  - Food Club discount (if applicable)
  - Total amount
  - Payment method
  - Estimated delivery time
  - "Track Your Order" button
- **Status:** 🟢 **ACTIVE & WORKING**

### 2. **Order Confirmed Email** ✅
- **When:** When cafe confirms the order (status → 'confirmed')
- **Where:** `src/pages/POSDashboard.tsx` & `src/pages/CafeDashboard.tsx`
- **Who gets it:** 
  - ✅ Users with email addresses
  - ❌ Guest orders (skipped - no email)
- **Subject:** `Your order has been confirmed! - {ORDER_NUMBER}`
- **Content:**
  - Order number
  - Confirmation message
  - Order status
  - "View Order Details" button
- **Status:** 🟢 **ACTIVE & WORKING**

### 3. **Order Delivered Email** ✅
- **When:** When order is marked as completed (status → 'completed')
- **Where:** `src/pages/POSDashboard.tsx` & `src/pages/CafeDashboard.tsx`
- **Who gets it:** 
  - ✅ Users with email addresses
  - ❌ Guest orders (skipped - no email)
- **Subject:** `Your order has been delivered! - {ORDER_NUMBER}`
- **Content:**
  - Order number
  - Delivery confirmation message
  - Order status
  - "View Order Details" button
- **Status:** 🟢 **ACTIVE & WORKING**

---

## 🔧 **AVAILABLE BUT NOT ACTIVE** (Code Ready, Not Triggered)

### 4. **Payment Receipt Emails** ⚠️
- **Status:** Code exists, but NOT being sent automatically
- **Where:** `src/services/emailService.ts` (line ~164)
- **When it would send:** After payment is completed
- **Content:**
  - Transaction ID
  - Order number
  - Amount paid
  - Payment method
  - Payment date
- **To Activate:** Need to integrate with payment gateway
- **Effort:** 1-2 hours (after payment gateway is integrated)

---

## 🧪 **TEST EMAILS**

### 4. **Test Email Page** ✅
- **Where:** `/test-email` route
- **Purpose:** Testing email service functionality
- **Status:** 🟢 **ACTIVE** (for testing only)

---

## 📊 **Summary**

| Email Type | Status | When Sent | Who Gets It |
|------------|--------|-----------|-------------|
| **Order Confirmation** | 🟢 **ACTIVE** | After order placed | Users with email |
| **Order Confirmed** | 🟢 **ACTIVE** | When status → 'confirmed' | Users with email |
| **Order Delivered** | 🟢 **ACTIVE** | When status → 'completed' | Users with email |
| **Payment Receipts** | ⚠️ **NOT ACTIVE** | N/A (not integrated) | N/A |
| **Test Emails** | 🟢 **ACTIVE** | Manual testing | Testers |

---

## 🎯 **Current Email Flow**

```
User Places Order
    ↓
Order Created in Database
    ↓
✅ Order Confirmation Email Sent
    ↓
Cafe Confirms Order (status → 'confirmed')
    ↓
✅ Order Confirmed Email Sent
    ↓
Cafe Marks Order Complete (status → 'completed')
    ↓
✅ Order Delivered Email Sent
```

**3 emails total:** Confirmation, Confirmed, and Delivered!

---

## 🔄 **What's Not Sending**

### Not Sending Emails For:
- ❌ Order status: 'preparing' (intentionally skipped)
- ❌ Order status: 'on_the_way' (intentionally skipped)
- ❌ Order cancellations
- ❌ Payment confirmations (not integrated yet)
- ❌ Password resets (handled by Supabase Auth)
- ❌ Email verification (handled by Supabase Auth)

---

## 💡 **Next Steps to Activate More Emails**

### Priority 1: Payment Receipts
**Why:** Users need receipts for payments  
**When:** After payment gateway is integrated  
**Effort:** 1-2 hours

---

## 📝 **Code Locations**

### Active Email Sending:
- `src/pages/Checkout.tsx` (line ~827) - Order confirmation
- `src/pages/POSDashboard.tsx` (line ~656) - Order confirmed & delivered
- `src/pages/CafeDashboard.tsx` (line ~518) - Order confirmed & delivered

### Available Email Functions:
- `src/services/emailService.ts`:
  - `sendOrderConfirmation()` - ✅ Used
  - `sendOrderStatusUpdate()` - ✅ Used (for 'confirmed' and 'completed' only)
  - `sendPaymentReceipt()` - ⚠️ Not used yet

---

## 🧪 **How to Test**

1. **Test Order Confirmation:**
   - Place an order (logged in user with email)
   - Check inbox (and spam folder)
   - Verify email content

2. **Test Email Service:**
   - Go to `/test-email`
   - Enter your email
   - Click "Send Test Email"
   - Check inbox

---

**Bottom Line:** Right now, **3 types of emails** are being sent automatically:
1. ✅ **Order Confirmation** - When order is placed
2. ✅ **Order Confirmed** - When cafe confirms order
3. ✅ **Order Delivered** - When order is completed

Payment receipt emails are ready but not integrated yet.

