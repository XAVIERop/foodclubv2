# 📱 WhatsApp Notifications - Usage Locations

## Summary

WhatsApp notifications are used to **notify cafe owners** when a new order is placed.

---

## 🎯 **Main Usage Locations**

### **1. Order Placement (Checkout Page)**
**File**: `src/pages/Checkout.tsx`
**Location**: Lines 825-870

**When it triggers:**
- After a customer successfully places an order
- Only for regular delivery orders (not table orders)

**What it does:**
- Sends WhatsApp notification to cafe owner
- Includes order details: order number, customer name, items, total amount, etc.

**Code snippet:**
```typescript
// Send WhatsApp notification to cafe
const whatsappService = WhatsAppService.getInstance();
const whatsappSuccess = await whatsappService.sendOrderNotification(cafe?.id || '', orderData);
```

---

### **2. Table Orders (TableOrderNew Page)**
**File**: `src/pages/TableOrderNew.tsx`
**Location**: After table order placement

**When it triggers:**
- After a customer places a table order via QR code
- For dine-in orders at cafes

**What it does:**
- Sends WhatsApp notification to cafe owner
- Includes table number, order details, customer info

---

## 🔧 **Core Service**

### **WhatsApp Service**
**File**: `src/services/whatsappService.ts`

**Main Methods:**
1. `sendOrderNotification(cafeId, orderData)` - Main method to send order notifications
2. `getCafeWhatsAppSettings(cafeId)` - Fetches cafe WhatsApp configuration
3. `formatOrderMessage(orderData, cafeName)` - Formats order into WhatsApp message
4. `sendMessage(phoneNumber, message)` - Sends message via Aisensy or Meta API
5. `sendViaAisensy(phoneNumber, message)` - Sends via Aisensy WhatsApp Business API
6. `sendViaMeta(phoneNumber, message)` - Sends via Meta WhatsApp Business API (fallback)

---

## 🌐 **Backend Integration**

### **Supabase Edge Function**
**File**: `supabase/functions/send-whatsapp/index.ts`

**Purpose:**
- Handles WhatsApp API calls server-side
- Avoids CORS issues
- Uses Aisensy WhatsApp Business API

**API Endpoint:**
- `https://[your-project].supabase.co/functions/v1/send-whatsapp`

**Request Format:**
```json
{
  "phoneNumber": "+919876543210",
  "messageParts": ["param1", "param2", "param3", "param4"],
  "campaignName": "Order Notification V2"
}
```

---

## 📊 **Database Configuration**

### **Cafe Settings (cafes table)**
**Columns:**
- `whatsapp_phone` - Cafe owner's WhatsApp number (format: +91XXXXXXXXXX)
- `whatsapp_enabled` - Whether WhatsApp is enabled for this cafe
- `whatsapp_notifications` - Whether to send notifications for new orders

**Migration**: `supabase/migrations/20250127000002_add_whatsapp_notifications.sql`

---

## ⚙️ **Configuration**

### **Environment Variables**
**File**: `src/config/whatsapp.ts`

**Aisensy Configuration:**
- `VITE_AISENSY_API_KEY` - Aisensy API key
- `VITE_AISENSY_PHONE_NUMBER` - Sender phone number (+919625851220)
- `VITE_AISENSY_API_BASE_URL` - API base URL (https://backend.aisensy.com)

**Meta Configuration (Fallback):**
- `VITE_META_WHATSAPP_ACCESS_TOKEN` - Meta access token
- `VITE_META_WHATSAPP_PHONE_NUMBER_ID` - Meta phone number ID
- `VITE_META_WHATSAPP_BUSINESS_ACCOUNT_ID` - Meta business account ID

---

## 📝 **Message Format**

### **Order Notification Template**
Uses Aisensy template with 4 parameters:

1. **Parameter 1**: Customer name + Order number
   - Format: `"Customer Name - Order #12345"`

2. **Parameter 2**: Order items list
   - Format: `"• Item 1 x2 - ₹100\n• Item 2 x1 - ₹50"`

3. **Parameter 3**: Delivery details
   - Format: `"Block: B1\nPhone: +91XXXXXXXXXX\nNotes: Special instructions"`

4. **Parameter 4**: Total amount + Link
   - Format: `"Total: ₹150\nManage: https://mujfoodclub.in/pos-dashboard"`

---

## 🔍 **Other WhatsApp Usage**

### **1. Direct WhatsApp Link (Cafe Contact)**
**File**: `src/components/EnhancedCafeCard.tsx`
**Location**: Lines 174-186

**Purpose:**
- Allows customers to contact cafe directly via WhatsApp
- Opens WhatsApp chat with pre-filled message

**Code:**
```typescript
const handleWhatsApp = (phone: string, cafeName: string) => {
  const message = `Hi ${cafeName}, I have a question about...`;
  const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, '_blank');
};
```

**Note**: This is NOT a notification - it's just a contact link.

---

## ✅ **Checklist: Where WhatsApp is Used**

- [x] **Order Placement** (`Checkout.tsx`) - Sends notification to cafe
- [x] **Table Orders** (`TableOrderNew.tsx`) - Sends notification to cafe
- [x] **Cafe Contact** (`EnhancedCafeCard.tsx`) - Direct WhatsApp link (not notification)
- [x] **WhatsApp Service** (`whatsappService.ts`) - Core service
- [x] **Edge Function** (`supabase/functions/send-whatsapp/`) - Backend API
- [x] **Database** (`cafes` table) - Stores cafe WhatsApp settings

---

## 🚫 **Where WhatsApp is NOT Used**

- ❌ Customer notifications (only cafe owners receive notifications)
- ❌ Order status updates (no WhatsApp for order updates)
- ❌ Payment confirmations (no WhatsApp for payments)
- ❌ Marketing messages (no promotional WhatsApp)

---

## 📋 **Summary**

**WhatsApp notifications are ONLY used for:**
1. ✅ **New Order Notifications** - Sent to cafe owners when orders are placed
2. ✅ **Table Order Notifications** - Sent to cafe owners for table orders

**WhatsApp is NOT used for:**
- ❌ Customer notifications
- ❌ Order updates
- ❌ Payment confirmations
- ❌ Marketing

**Total Usage Locations**: 2 main places (Checkout + TableOrderNew)

---

**Last Updated**: $(date)



