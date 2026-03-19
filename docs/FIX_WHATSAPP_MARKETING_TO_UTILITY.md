# 🔧 Fix: Change Template from MARKETING to UTILITY Category

## 🚨 **Critical Issue Found**

Your templates are in **MARKETING** category, but order notifications should be in **UTILITY** category.

**Why this matters:**
- ❌ **MARKETING**: For promotional messages, stricter rules, lower delivery rates
- ✅ **UTILITY**: For transactional messages (orders), better delivery rates, less restrictions

---

## ✅ **Solution: Create New UTILITY Template**

### **Step 1: Create New Template**

1. **Click "+ New" button** (top right in Aisensy dashboard)

2. **Fill in Template Details:**
   - **Template Name**: `order_notification_utility` (or similar)
   - **Category**: Select **UTILITY** ⚠️ (NOT MARKETING)
   - **Language**: English
   - **Type**: Text Message

3. **Template Content:**
   ```
   MUJ Food Club - New Order Alert!
   
   {{1}}
   
   {{2}}
   
   {{3}}
   
   {{4}}
   
   View full details in dashboard
   Food Club
   ```

4. **Submit for Approval**
   - Click "Submit" or "Save"
   - Wait for approval (usually faster for UTILITY templates)

---

### **Step 2: Update Campaign**

1. **Go to Campaigns** (left sidebar)
2. **Find**: `Order Notification V2` campaign
3. **Click Edit**
4. **Change Template**: Select your new UTILITY template
5. **Save** the campaign
6. **Ensure Status**: Campaign is **Live**

---

### **Step 3: Update Code (if needed)**

Your code already uses campaign name `Order Notification V2`, so it should automatically use the new template once you update the campaign.

**Verify in code:**
- File: `supabase/functions/send-whatsapp/index.ts`
- Line 113: `campaignName: 'Order Notification V2'`

This should match your campaign name in Aisensy.

---

## 📊 **Why UTILITY is Better**

| Feature | MARKETING | UTILITY |
|---------|-----------|---------|
| **Delivery Rate** | Lower (~60-70%) | Higher (~95%+) |
| **Approval Time** | Longer | Faster |
| **Restrictions** | Stricter | Less strict |
| **Use Case** | Promotions | Transactions |
| **Your Use Case** | ❌ Wrong | ✅ Correct |

---

## ✅ **Expected Results**

After switching to UTILITY:
- ✅ Delivery rate: **>90%** (up from ~20%)
- ✅ No "healthy ecosystem" errors
- ✅ Faster message delivery
- ✅ Better reliability

---

## 🎯 **Quick Checklist**

- [ ] Create new template with **UTILITY** category
- [ ] Template has 4 parameters: `{{1}}`, `{{2}}`, `{{3}}`, `{{4}}`
- [ ] Submit template for approval
- [ ] Wait for approval (usually 1-24 hours)
- [ ] Update campaign to use new UTILITY template
- [ ] Test with a real order
- [ ] Monitor delivery rate (should improve significantly)

---

## ⚠️ **Important Notes**

1. **Can't Change Category**: If Aisensy doesn't allow changing category, you must create a new template
2. **Keep Old Template**: Don't delete the old MARKETING template yet (keep as backup)
3. **Campaign Name**: Keep campaign name as `Order Notification V2` (code uses this)
4. **Approval**: UTILITY templates usually approve faster than MARKETING

---

## 🆘 **If UTILITY Category Not Available**

If you don't see UTILITY category option:
1. **Contact Aisensy Support** - Ask them to enable UTILITY category
2. **Check Account Type** - Some account types only have MARKETING
3. **Upgrade Account** - UTILITY might require a paid plan

---

**Priority**: ⚠️ **URGENT** - This is likely the main cause of 80% failure rate!



