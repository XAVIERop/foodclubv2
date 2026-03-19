# ✅ New Transactional Template - Meta-Approved Format

## 🎯 **Template Content (Copy This)**

```
Order Confirmation - MUJ Food Club

Order Number: {{1}}

Customer Details: {{2}}

Order Items: {{3}}

Order Total: {{4}}

This is a transaction confirmation.
Food Club
```

---

## 📋 **Sample Values**

### **Parameter 1 ({{1}}):**
```
FC-BC-001 | Customer: John Doe | Phone: +919876543210
```

### **Parameter 2 ({{2}}):**
```
Delivery Location: B1 | Order Time: 02:30 PM, Dec 06, 2024
```

### **Parameter 3 ({{3}}):**
```
Chicken Biryani x2 - Rs 200, Paneer Tikka x1 - Rs 150
```

### **Parameter 4 ({{4}}):**
```
Total Amount: Rs 350 | Special Instructions: Extra spicy
```

---

## 🔑 **Key Changes from Previous Template**

1. **"New Order Alert!" → "Order Confirmation"**
   - ❌ "Alert" = sounds like marketing
   - ✅ "Confirmation" = clearly transactional

2. **Added Transaction Language**
   - Added: "This is a transaction confirmation"
   - Makes it clear it's a purchase notification

3. **More Formal Structure**
   - "Order Number:" instead of "Order:"
   - "Customer Details:" instead of "Customer:"
   - More formal = more transactional

---

## 📝 **How to Create in Aisensy**

1. **Click "+ New"** in Template Message section

2. **Template Details:**
   - **Name**: `order_confirmation_transactional`
   - **Category**: **UTILITY** ⚠️ (Important!)
   - **Language**: English
   - **Type**: Text Message

3. **Template Content** (copy from above)

4. **Sample Values** (use values from above)

5. **In Submission Notes**, add:
   ```
   This template is for transactional order confirmations sent to cafe owners when customers place orders. It is not for marketing purposes.
   ```

6. **Submit for Approval**

---

## 🔄 **Update Code (Optional)**

Your current code should work, but if you want to match the new format exactly:

**Current:**
```typescript
const param1 = `Order: ${orderData.order_number} | Customer: ${cleanCustomerName} | Phone: ${cleanPhone}`;
```

**New (matches template):**
```typescript
const param1 = `${orderData.order_number} | Customer: ${cleanCustomerName} | Phone: ${cleanPhone}`;
```

But the current format should work fine - the template will just format it differently.

---

## ✅ **Why This Should Work**

1. **"Order Confirmation"** = Clearly transactional
2. **"This is a transaction confirmation"** = Explicitly states it's a transaction
3. **Formal language** = More business-like, less marketing-like
4. **No "Alert" or "New"** = Removes promotional-sounding words

---

## 🎯 **Expected Result**

- ✅ Meta should approve as **UTILITY**
- ✅ Higher delivery rates (>90%)
- ✅ No "healthy ecosystem" errors
- ✅ Better reliability

---

**Use this template format when creating the new template in Aisensy!**



