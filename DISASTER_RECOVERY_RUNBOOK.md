# 🚨 Disaster Recovery Runbook

**Step-by-step procedures for recovering from disasters**

---

## 📋 **Quick Reference**

### **Emergency Contacts**
- **Supabase Support:** support@supabase.io
- **Status Page:** https://status.supabase.com
- **Dashboard:** https://supabase.com/dashboard

### **Recovery Time Objectives (RTO)**
- **Critical:** 1 hour
- **High Priority:** 4 hours
- **Standard:** 24 hours

### **Recovery Point Objectives (RPO)**
- **Maximum Data Loss:** 24 hours
- **Target Data Loss:** < 1 hour (with point-in-time recovery)

---

## 🚨 **Scenario 1: Accidental Data Deletion**

### **Symptoms**
- Missing records in database
- Users report missing orders/data
- Application errors related to missing data

### **Recovery Steps**

1. **Immediate Actions (0-5 minutes)**
   ```bash
   # Stop any automated processes that might cause more damage
   # Document what was deleted and when
   ```

2. **Assess Damage (5-10 minutes)**
   - Identify affected tables
   - Determine deletion time window
   - Check if deletion is still in progress

3. **Restore from Backup (10-30 minutes)**
   - Go to Supabase Dashboard
   - Navigate to: **Database** → **Backups**
   - Select backup from **before deletion**
   - Click **Restore**
   - Choose restore method:
     - **Point-in-time recovery** (if available) - Best option
     - **Full backup restore** - Alternative

4. **Verify Restoration (30-45 minutes)**
   ```sql
   -- Check critical tables
   SELECT COUNT(*) FROM orders;
   SELECT COUNT(*) FROM users;
   SELECT COUNT(*) FROM cafes;
   
   -- Verify specific records
   SELECT * FROM orders WHERE id = 'expected-id';
   ```

5. **Switch to Restored Database (45-60 minutes)**
   - If restored to new database:
     - Update connection string
     - Update environment variables
     - Restart application
   - If restored in-place:
     - Verify application works
     - Monitor for issues

6. **Post-Recovery (60+ minutes)**
   - Document incident
   - Review what caused deletion
   - Implement safeguards
   - Update procedures

---

## 🔥 **Scenario 2: Database Corruption**

### **Symptoms**
- Database errors
- Failed queries
- Inconsistent data
- Application crashes

### **Recovery Steps**

1. **Immediate Actions (0-5 minutes)**
   - **Stop application** (if possible)
   - Document error messages
   - Check Supabase status page
   - Identify affected tables/queries

2. **Assess Corruption (5-15 minutes)**
   ```sql
   -- Check for corruption indicators
   SELECT COUNT(*) FROM orders;
   SELECT COUNT(*) FROM users;
   
   -- Check for constraint violations
   SELECT * FROM orders WHERE cafe_id NOT IN (SELECT id FROM cafes);
   ```

3. **Attempt Repair (15-30 minutes)**
   - Try Supabase auto-repair (if available)
   - Check for database maintenance mode
   - Review Supabase logs

4. **Restore from Backup (30-60 minutes)**
   - If repair fails, restore from backup
   - Select most recent **clean backup**
   - Restore to new database first (test)
   - Verify data integrity

5. **Switch to Restored Database (60-90 minutes)**
   - Update connection
   - Restart application
   - Monitor for issues

6. **Post-Recovery (90+ minutes)**
   - Investigate root cause
   - Implement prevention measures
   - Update monitoring

---

## 💥 **Scenario 3: Complete Database Loss**

### **Symptoms**
- Cannot connect to database
- All data appears missing
- Supabase dashboard shows errors
- Application completely down

### **Recovery Steps**

1. **Immediate Actions (0-10 minutes)**
   - **Contact Supabase Support** immediately
   - Check Supabase status page
   - Document all symptoms
   - Take screenshots

2. **Verify Loss (10-20 minutes)**
   - Try connecting via dashboard
   - Check all database tables
   - Verify it's not a connection issue
   - Check if it's a regional outage

3. **Contact Support (20-30 minutes)**
   - Email: support@supabase.io
   - Include:
     - Project URL
     - Error messages
     - Timeline of events
     - Screenshots
   - Request **point-in-time recovery** (if available)

4. **Restore from Backup (30 minutes - 4 hours)**
   - Supabase will restore from backup
   - May take 1-4 hours depending on size
   - Monitor progress via dashboard

5. **Verify Restoration (4-5 hours)**
   - Check all critical tables
   - Verify data integrity
   - Test application functionality
   - Check for data loss

6. **Resume Operations (5-6 hours)**
   - Gradually resume operations
   - Monitor closely
   - Watch for issues

7. **Post-Recovery (6+ hours)**
   - Full incident review
   - Root cause analysis
   - Update disaster recovery plan
   - Implement additional safeguards

---

## 🔄 **Scenario 4: Partial Data Loss**

### **Symptoms**
- Some tables/data missing
- Specific records missing
- Inconsistent data across tables

### **Recovery Steps**

1. **Identify Affected Data (0-15 minutes)**
   - List missing tables/records
   - Determine time window
   - Check related data

2. **Restore Specific Data (15-45 minutes)**
   - Use point-in-time recovery (if available)
   - Or restore from backup
   - Select backup from before loss

3. **Merge Data (45-90 minutes)**
   - If restoring to new database:
     - Export missing data
     - Import to production
   - If restoring in-place:
     - Verify no conflicts
     - Check data integrity

4. **Verify Restoration (90-120 minutes)**
   - Check all affected records
   - Test application
   - Verify relationships

5. **Post-Recovery (120+ minutes)**
   - Document incident
   - Review procedures
   - Update safeguards

---

## 📊 **Recovery Checklist**

### **Before Recovery**
- [ ] Document incident
- [ ] Identify affected systems
- [ ] Determine recovery method
- [ ] Notify team/stakeholders
- [ ] Prepare recovery environment

### **During Recovery**
- [ ] Stop affected operations
- [ ] Restore from backup
- [ ] Verify data integrity
- [ ] Test critical functions
- [ ] Monitor for issues

### **After Recovery**
- [ ] Verify all systems operational
- [ ] Check data integrity
- [ ] Test application thoroughly
- [ ] Monitor for 24 hours
- [ ] Document lessons learned
- [ ] Update procedures

---

## 🔍 **Verification Queries**

### **After Restoration, Run These:**

```sql
-- Check table counts
SELECT 
  'orders' as table_name, COUNT(*) as count FROM orders
UNION ALL
SELECT 'users', COUNT(*) FROM users
UNION ALL
SELECT 'cafes', COUNT(*) FROM cafes
UNION ALL
SELECT 'menu_items', COUNT(*) FROM menu_items
UNION ALL
SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL
SELECT 'payment_transactions', COUNT(*) FROM payment_transactions;

-- Check recent orders
SELECT id, order_number, created_at, status 
FROM orders 
ORDER BY created_at DESC 
LIMIT 10;

-- Check data integrity
SELECT 
  o.id,
  o.order_number,
  c.name as cafe_name,
  COUNT(oi.id) as item_count
FROM orders o
LEFT JOIN cafes c ON o.cafe_id = c.id
LEFT JOIN order_items oi ON o.id = oi.order_id
GROUP BY o.id, o.order_number, c.name
LIMIT 10;
```

---

## 📞 **Escalation Path**

1. **Level 1:** Check Supabase Dashboard
2. **Level 2:** Review this runbook
3. **Level 3:** Contact Supabase Support
4. **Level 4:** Escalate to management
5. **Level 5:** Activate disaster recovery team

---

## ✅ **Success Criteria**

Recovery is successful when:
- ✅ All critical tables restored
- ✅ Data integrity verified
- ✅ Application functional
- ✅ No data loss (or minimal, documented)
- ✅ All systems operational
- ✅ Monitoring active

---

**Last Updated:** January 2025  
**Next Review:** Quarterly









