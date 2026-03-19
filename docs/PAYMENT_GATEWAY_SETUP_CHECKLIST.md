# 💳 Payment Gateway Setup Checklist - PhonePe Business

## ✅ **Current Status**

- ✅ Company: Plattr Technologies LLP (Registered)
- ✅ PhonePe Business Account: KYC in progress
- ⏳ Bank Account: In process (ready by next week)
- ⏳ GST: Applied (pending approval)
- ⏳ FSSAI: To be applied

---

## 📋 **Week 1: Bank Account Setup (This Week)**

### **While Waiting for Bank Account:**
1. [ ] Complete PhonePe Business Description
   - Write: "Online food delivery aggregator platform connecting students with cafes for food ordering and delivery services"
   
2. [ ] Gather Required Documents:
   - [ ] Business registration certificate (LLP)
   - [ ] PAN card of LLP
   - [ ] Address proof (registered office)
   - [ ] Authorized signatory ID proof
   - [ ] Authorized signatory address proof
   - [ ] Bank account opening documents (if needed)

3. [ ] Prepare for Bank Account:
   - [ ] Decide on bank (HDFC, ICICI, SBI, etc.)
   - [ ] Gather documents for bank account
   - [ ] Schedule appointment if needed

---

## 📋 **Week 2: Complete PhonePe KYC (Next Week)**

### **Once Bank Account is Ready:**

1. [ ] **Complete PhonePe Step 2: Bank Details**
   - [ ] Enter bank account number
   - [ ] Enter IFSC code
   - [ ] Upload bank statement (first page)
   - [ ] Verify account holder name matches business name

2. [ ] **Complete PhonePe Step 3: GST/PAN Details**
   - [ ] Upload PAN card (Plattr Technologies LLP)
   - [ ] Enter PAN number
   - [ ] If GST approved: Upload GST certificate and enter GSTIN
   - [ ] If GST pending: Mark as "Applied, pending approval"

3. [ ] **Complete PhonePe Step 4: Upload Documents**
   - [ ] Upload business registration certificate
   - [ ] Upload PAN card
   - [ ] Upload address proof
   - [ ] Upload authorized signatory documents
   - [ ] Upload bank statement

4. [ ] **Submit KYC Application**
   - [ ] Review all details
   - [ ] Submit for approval
   - [ ] Wait for approval (usually 2-5 business days)

---

## 📋 **Week 3: PhonePe Integration (After KYC Approval)**

### **Once PhonePe Account is Approved:**

1. [ ] **Get API Credentials**
   - [ ] Login to PhonePe Business dashboard
   - [ ] Navigate to API/Settings section
   - [ ] Get Merchant ID
   - [ ] Get Salt Key
   - [ ] Get API Key
   - [ ] Note: Keep these SECRET - never commit to Git

2. [ ] **Set Up Webhooks**
   - [ ] Configure webhook URL (your backend endpoint)
   - [ ] Test webhook connectivity
   - [ ] Set up webhook for payment success
   - [ ] Set up webhook for payment failure
   - [ ] Set up webhook for refunds

3. [ ] **Configure Payment Settings**
   - [ ] Set up payment methods (UPI, Cards, Net Banking, Wallets)
   - [ ] Configure payment success/failure redirect URLs
   - [ ] Set up test mode (for development)
   - [ ] Set up production mode (for live)

---

## 📋 **Week 4: Code Integration**

### **Integration Tasks:**

1. [ ] **Add PhonePe SDK**
   - [ ] Install PhonePe SDK/package
   - [ ] Add to package.json
   - [ ] Configure environment variables

2. [ ] **Create Payment Service**
   - [ ] Create `phonePeService.ts`
   - [ ] Implement payment initiation
   - [ ] Implement payment verification
   - [ ] Implement webhook handler

3. [ ] **Update Subscription System**
   - [ ] Integrate PhonePe with subscription billing
   - [ ] Set up automated recurring payments
   - [ ] Handle payment failures
   - [ ] Set up retry logic

4. [ ] **Create Payment UI**
   - [ ] Add payment button in Super Admin Dashboard
   - [ ] Create payment modal
   - [ ] Add payment status tracking
   - [ ] Add payment history view

5. [ ] **Testing**
   - [ ] Test payment flow in test mode
   - [ ] Test webhook handling
   - [ ] Test subscription billing
   - [ ] Test payment failure scenarios
   - [ ] Test refund flow

---

## 🔐 **Security Checklist**

### **Before Going Live:**

1. [ ] **Environment Variables**
   - [ ] Add PhonePe credentials to Vercel environment variables
   - [ ] Never commit credentials to Git
   - [ ] Use different credentials for dev/staging/production

2. [ ] **Webhook Security**
   - [ ] Verify webhook signatures
   - [ ] Use HTTPS for webhook endpoints
   - [ ] Implement webhook authentication

3. [ ] **Payment Security**
   - [ ] Never store card details
   - [ ] Use PhonePe's secure payment page
   - [ ] Implement payment verification
   - [ ] Log all payment transactions

---

## 📊 **Post-Integration Tasks**

1. [ ] **Monitoring**
   - [ ] Set up payment success/failure alerts
   - [ ] Monitor payment webhooks
   - [ ] Track payment conversion rates
   - [ ] Monitor failed payments

2. [ ] **Documentation**
   - [ ] Document payment flow
   - [ ] Document webhook handling
   - [ ] Create payment troubleshooting guide

3. [ ] **Support**
   - [ ] Train team on payment system
   - [ ] Create customer support guide
   - [ ] Set up payment dispute handling

---

## 💰 **Expected Timeline**

| Task | Timeline | Status |
|------|----------|--------|
| Bank Account Setup | Week 1 | ⏳ In Process |
| PhonePe KYC Completion | Week 2 | ⏳ Waiting for Bank |
| PhonePe Approval | Week 2-3 | ⏳ Pending |
| Code Integration | Week 3-4 | 📋 Planned |
| Testing | Week 4 | 📋 Planned |
| Go Live | Week 5 | 📋 Planned |

---

## 🎯 **Next Steps**

### **This Week:**
1. [ ] Complete PhonePe business description
2. [ ] Gather all required documents
3. [ ] Wait for bank account approval

### **Next Week:**
1. [ ] Complete PhonePe KYC with bank details
2. [ ] Submit all documents
3. [ ] Wait for PhonePe approval

### **Week 3:**
1. [ ] Get PhonePe API credentials
2. [ ] Start code integration
3. [ ] Set up webhooks

---

## 📞 **Support Resources**

- **PhonePe Business Support**: Available in dashboard
- **PhonePe API Docs**: Check PhonePe developer portal
- **Bank Support**: Contact your bank for account status

---

**Status**: ⏳ **Waiting for Bank Account - Ready by next week**

**Next Action**: Complete PhonePe business description and gather documents



