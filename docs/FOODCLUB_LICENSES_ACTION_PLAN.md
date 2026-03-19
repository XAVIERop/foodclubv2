# 📋 MUJ Food Club License Requirements
## Company: Plattr Technologies LLP (Already Registered ✅)

---

## ✅ **What You Already Have**

- ✅ Business Registration (Plattr Technologies LLP)
- ✅ PAN Card
- ✅ Company Structure
- ✅ Legal Entity

---

## 🚨 **What You Need for MUJ Food Club**

### **1. GST Registration** (CRITICAL - Do First)

**Status**: ❌ Not obtained yet

**Why You Need It:**
- Food delivery services require GST
- Interstate supply (even if revenue < ₹20L)
- Required for payment gateway integration
- Legal requirement for invoices

**Documents Needed:**
- [ ] LLP registration certificate
- [ ] PAN card of LLP
- [ ] Address proof (registered office)
- [ ] Bank account details
- [ ] Digital signature
- [ ] Authorized signatory details

**Application:**
- Portal: https://www.gst.gov.in/
- Cost: **FREE**
- Time: 3-7 days
- GSTIN Format: 08XXXXXXXXXX (08 = Rajasthan)

**Action Items:**
1. [ ] Login to GST portal
2. [ ] Apply for GST registration under Plattr Technologies LLP
3. [ ] Upload required documents
4. [ ] Get GSTIN number
5. [ ] Update code with real GSTIN
6. [ ] Enable GST in database

---

### **2. FSSAI License** (CRITICAL - Food Business)

**Status**: ❌ Not obtained yet

**Why You Need It:**
- **MANDATORY** for any food business in India
- Required for food delivery platforms/aggregators
- Required even if you don't prepare food (you're an aggregator)
- Legal requirement - heavy penalties if caught without it

**Type Needed:**
- **State FSSAI License** (Revenue ₹12L - ₹20Cr/year)
- Cost: ₹2,000 - ₹5,000/year
- Time: 7-15 days

**Documents Needed:**
- [ ] LLP registration certificate
- [ ] PAN card
- [ ] Address proof
- [ ] Food safety management plan
- [ ] List of cafes/restaurants on platform
- [ ] Declaration form
- [ ] NOC from landlord (if rented office)

**Application:**
- Portal: https://www.fssai.gov.in/
- Cost: ₹2,000 - ₹5,000/year
- Time: 7-15 days

**Action Items:**
1. [ ] Prepare food safety management plan
2. [ ] List all cafes on your platform
3. [ ] Apply for State FSSAI License
4. [ ] Upload documents
5. [ ] Get FSSAI license number
6. [ ] Store in database
7. [ ] Display on website

---

### **3. Trade License** (Local Authority)

**Status**: ❌ Not obtained yet

**Why You Need It:**
- Required by Jaipur Municipal Corporation (JMC)
- Required for operating business in Jaipur
- Local authority requirement

**Documents Needed:**
- [ ] LLP registration certificate
- [ ] Address proof
- [ ] NOC from landlord (if rented)
- [ ] Fire safety certificate (if applicable)

**Application:**
- Where: Jaipur Municipal Corporation office
- Cost: ₹2,000 - ₹10,000/year
- Time: 7-14 days

**Action Items:**
1. [ ] Visit JMC office or apply online
2. [ ] Submit required documents
3. [ ] Get trade license number
4. [ ] Store in database
5. [ ] Renew annually

---

### **4. Insurance** (HIGHLY RECOMMENDED)

**Status**: ❌ Not obtained yet

**Types Needed:**
- [ ] **Public Liability Insurance** - Covers customer injuries
- [ ] **Food Delivery Insurance** - Covers delivery incidents
- [ ] **Cyber Liability Insurance** - Covers data breaches
- [ ] **Professional Indemnity** - Covers business errors

**Cost**: ₹10,000 - ₹50,000/year
**Where**: Any insurance company (HDFC, ICICI, Bajaj Allianz, etc.)

**Action Items:**
1. [ ] Get quotes from 2-3 insurance companies
2. [ ] Compare coverage and costs
3. [ ] Purchase appropriate insurance
4. [ ] Store certificate in database
5. [ ] Set renewal reminders

---

### **5. Image Licensing** (Legal Compliance)

**Status**: ⚠️ Needs Audit

**Current Situation:**
- Using 107+ images
- Need to verify licensing for all images

**Action Items:**
1. [ ] Audit all images (cafe logos, food images, etc.)
2. [ ] Verify if cafes own their images
3. [ ] Get written permission from cafes for image use
4. [ ] Replace any unlicensed stock photos
5. [ ] Create image license database
6. [ ] Add attribution where required

**Cost**: 
- Free if cafes own images
- ₹500-2,000/image for stock photos (if needed)

---

## 📅 **Recommended Timeline**

### **Week 1: GST Registration** (PRIORITY 1)
- [ ] Day 1-2: Gather documents
- [ ] Day 3: Apply for GST online
- [ ] Day 4-7: Wait for approval
- [ ] Day 7: Get GSTIN, update code

### **Week 2: FSSAI License** (PRIORITY 2)
- [ ] Day 1-2: Prepare food safety plan
- [ ] Day 3: List all cafes
- [ ] Day 4: Apply for FSSAI
- [ ] Day 5-15: Wait for approval
- [ ] Day 15: Get FSSAI number, update database

### **Week 3: Trade License & Insurance**
- [ ] Day 1-3: Apply for trade license
- [ ] Day 4-5: Get insurance quotes
- [ ] Day 6-7: Purchase insurance
- [ ] Day 8-14: Wait for trade license

### **Week 4: Image Audit & Compliance**
- [ ] Day 1-3: Audit all images
- [ ] Day 4-5: Get cafe permissions
- [ ] Day 6-7: Update image database
- [ ] Day 8-14: Create compliance dashboard

---

## 💰 **Budget Required**

| License | Cost | Frequency | Priority |
|---------|------|-----------|----------|
| GST Registration | **FREE** | One-time | 🔴 CRITICAL |
| FSSAI License | ₹2,000 - ₹5,000 | Annual | 🔴 CRITICAL |
| Trade License | ₹2,000 - ₹10,000 | Annual | 🟡 IMPORTANT |
| Insurance | ₹10,000 - ₹50,000 | Annual | 🟡 IMPORTANT |
| Image Licensing | ₹0 - ₹10,000 | One-time | 🟢 NICE TO HAVE |
| **Total First Year** | **₹14,000 - ₹75,000** | | |
| **Annual Renewal** | **₹14,000 - ₹65,000** | | |

---

## 🔧 **Code Updates Needed**

### **After Getting GSTIN:**
1. [ ] Run `scripts/make_gst_optional.sql` (already created)
2. [ ] Update `platform_settings` table with real GSTIN
3. [ ] Replace hardcoded `08ADNPG4024A1Z2` with real GSTIN
4. [ ] Enable GST for cafes that need it
5. [ ] Test GST calculation

### **After Getting FSSAI:**
1. [ ] Add `fssai_license_number` to database
2. [ ] Add `fssai_license_expiry` tracking
3. [ ] Display FSSAI number on website
4. [ ] Create compliance dashboard

### **After Getting Trade License:**
1. [ ] Add trade license fields to database
2. [ ] Store license number
3. [ ] Set expiry reminders

---

## 📋 **Quick Start Checklist**

### **This Week (GST):**
- [ ] Login to https://www.gst.gov.in/
- [ ] Click "New Registration"
- [ ] Select "Taxpayer" → "Regular"
- [ ] Fill LLP details
- [ ] Upload documents
- [ ] Submit application
- [ ] Get GSTIN (3-7 days)

### **Next Week (FSSAI):**
- [ ] Login to https://www.fssai.gov.in/
- [ ] Click "Apply for License"
- [ ] Select "State License" → "Aggregator"
- [ ] Fill business details
- [ ] Upload documents
- [ ] Submit application
- [ ] Get FSSAI number (7-15 days)

### **Week 3 (Trade License):**
- [ ] Visit JMC office or website
- [ ] Apply for trade license
- [ ] Submit documents
- [ ] Get license (7-14 days)

---

## ⚠️ **Risks of Operating Without Licenses**

1. **GST Penalties**: ₹10,000 - ₹25,000 per violation
2. **FSSAI Penalties**: ₹1,00,000 - ₹5,00,000
3. **Business Closure**: Authorities can shut down operations
4. **Payment Gateway**: May reject application without GST
5. **Legal Issues**: Criminal charges in extreme cases

---

## ✅ **Success Criteria**

You'll be compliant when:
1. ✅ GSTIN number obtained and displayed
2. ✅ FSSAI license number obtained and displayed
3. ✅ Trade license obtained
4. ✅ Insurance purchased
5. ✅ All licenses stored in database
6. ✅ Compliance dashboard tracking expiry dates
7. ✅ Licenses displayed on website footer/about page

---

## 📞 **Resources**

- **GST Portal**: https://www.gst.gov.in/
- **FSSAI Portal**: https://www.fssai.gov.in/
- **JMC**: Check Jaipur Municipal Corporation website
- **CA Help**: Consult your CA for GST filing assistance

---

**Status**: 🚨 **URGENT - Start GST and FSSAI applications immediately**

**Estimated Time to Compliance**: 3-4 weeks



