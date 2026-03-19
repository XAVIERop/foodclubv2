# 💾 Backup & Disaster Recovery Guide

**Complete guide for protecting your Food Club data**

---

## 📋 **Overview**

This guide covers:
- ✅ Automated database backups
- ✅ Backup verification
- ✅ Disaster recovery procedures
- ✅ Data retention policies
- ✅ Recovery testing

---

## 🔧 **Step 1: Configure Supabase Backups**

### **Supabase Automatic Backups**

Supabase automatically backs up your database. Here's how to verify and configure:

### **1.1 Check Backup Status**

1. Go to Supabase Dashboard
2. Navigate to: **Project Settings** → **Database** → **Backups**
3. Verify backups are enabled (should be automatic)

### **1.2 Backup Settings**

**Default Supabase Backup Schedule:**
- ✅ **Daily backups** - Automatic
- ✅ **Point-in-time recovery** - Available (if enabled)
- ✅ **Retention:** 7 days (free tier) or 30 days (Pro tier)

### **1.3 Upgrade Backup Retention (Recommended)**

For production, consider upgrading to Pro tier for:
- ✅ 30-day backup retention
- ✅ Point-in-time recovery
- ✅ Faster recovery times

**How to upgrade:**
1. Go to Supabase Dashboard
2. **Settings** → **Billing**
3. Upgrade to Pro plan

---

## 🔍 **Step 2: Backup Verification**

### **2.1 Manual Backup Check**

Run this script monthly to verify backups:

```bash
# Check backup status
npm run backup:check
```

### **2.2 Automated Backup Monitoring**

We'll set up a GitHub Action to monitor backups (see below).

---

## 📝 **Step 3: Disaster Recovery Runbook**

### **3.1 Recovery Scenarios**

#### **Scenario A: Accidental Data Deletion**

**Steps:**
1. **Stop all operations** (if possible)
2. **Go to Supabase Dashboard**
3. **Database** → **Backups**
4. **Select backup** from before deletion
5. **Restore** to a new database
6. **Verify data** in restored database
7. **Switch connection** to restored database
8. **Update environment variables**

**Recovery Time:** 15-30 minutes  
**Data Loss:** Up to 24 hours (depending on backup)

#### **Scenario B: Database Corruption**

**Steps:**
1. **Identify corruption** (errors, failed queries)
2. **Go to Supabase Dashboard**
3. **Database** → **Backups**
4. **Select most recent clean backup**
5. **Restore** to new database
6. **Verify integrity**
7. **Switch to restored database**

**Recovery Time:** 30-60 minutes  
**Data Loss:** Up to 24 hours

#### **Scenario C: Complete Database Loss**

**Steps:**
1. **Contact Supabase Support** immediately
2. **Provide project details**
3. **Request point-in-time recovery** (if available)
4. **Restore from backup**
5. **Verify all data**
6. **Test application**
7. **Resume operations**

**Recovery Time:** 1-4 hours  
**Data Loss:** Minimal (if backups working)

---

## 🔄 **Step 4: Backup Testing Procedures**

### **4.1 Monthly Backup Test**

**Schedule:** First Saturday of every month

**Steps:**
1. **Create test database** (or use staging)
2. **Restore from backup**
3. **Verify data integrity:**
   ```sql
   -- Check table counts
   SELECT COUNT(*) FROM orders;
   SELECT COUNT(*) FROM users;
   SELECT COUNT(*) FROM cafes;
   ```
4. **Test critical queries**
5. **Document results**
6. **Update runbook** if issues found

### **4.2 Quarterly Full Recovery Test**

**Schedule:** Every 3 months

**Steps:**
1. **Full backup restoration**
2. **Application testing**
3. **Performance verification**
4. **Document recovery time**
5. **Update procedures**

---

## 📊 **Step 5: Data Retention Policy**

### **5.1 Retention Periods**

| Data Type | Retention Period | Reason |
|-----------|----------------|--------|
| Orders | 2 years | Legal/compliance |
| User Accounts | 1 year after last login | GDPR compliance |
| Payment Transactions | 7 years | Legal requirement |
| Logs | 90 days | Debugging |
| Backups | 30 days | Recovery window |

### **5.2 Data Deletion Procedures**

**For GDPR Compliance:**

1. **User requests deletion**
2. **Verify identity**
3. **Anonymize data** (don't delete orders - anonymize)
4. **Remove PII** (email, phone, address)
5. **Keep order data** (for business records)
6. **Confirm deletion**

**Script:** `scripts/gdpr-delete-user.js` (to be created)

---

## 🚨 **Step 6: Emergency Contacts**

### **6.1 Supabase Support**

- **Dashboard:** https://supabase.com/dashboard
- **Support:** support@supabase.io
- **Status Page:** https://status.supabase.com

### **6.2 Internal Contacts**

- **Primary:** [Your email]
- **Backup:** [Backup contact]
- **On-call:** [On-call rotation]

---

## 📋 **Step 7: Backup Checklist**

### **Daily (Automatic)**
- ✅ Supabase automatic backup runs
- ✅ Backup verification (automated)

### **Weekly**
- ✅ Review backup status
- ✅ Check backup storage usage
- ✅ Verify backup integrity

### **Monthly**
- ✅ Test backup restoration
- ✅ Review disaster recovery plan
- ✅ Update documentation

### **Quarterly**
- ✅ Full disaster recovery drill
- ✅ Review and update procedures
- ✅ Team training

---

## 🔐 **Step 8: Backup Security**

### **8.1 Backup Encryption**

- ✅ Supabase encrypts backups automatically
- ✅ Backups stored securely
- ✅ Access restricted to admins

### **8.2 Access Control**

- ✅ Only admins can restore backups
- ✅ All restore actions logged
- ✅ Two-factor authentication required

---

## 📈 **Step 9: Monitoring & Alerts**

### **9.1 Backup Monitoring**

Set up alerts for:
- ✅ Backup failures
- ✅ Backup storage limits
- ✅ Backup age (if too old)

### **9.2 Health Checks**

Monitor:
- ✅ Backup success rate
- ✅ Backup size trends
- ✅ Recovery time objectives

---

## ✅ **Quick Reference**

### **Check Backup Status**
```bash
# Via Supabase Dashboard
Dashboard → Database → Backups
```

### **Restore from Backup**
```bash
# Via Supabase Dashboard
Dashboard → Database → Backups → Restore
```

### **Test Backup**
```bash
npm run backup:test
```

### **Emergency Recovery**
1. Stop operations
2. Go to Supabase Dashboard
3. Restore from backup
4. Verify data
5. Resume operations

---

## 📞 **Support**

If you need help:
1. Check this guide first
2. Review Supabase documentation
3. Contact Supabase support
4. Escalate if needed

---

**Status:** ✅ **Documentation Complete - Configure in Supabase Dashboard**









