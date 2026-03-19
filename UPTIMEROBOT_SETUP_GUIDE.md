# 🚀 UptimeRobot Setup Guide

**Purpose:** Monitor your website and get alerts when it goes down  
**Time:** 15 minutes  
**Cost:** Free (up to 50 monitors)

---

## Step 1: Sign Up for UptimeRobot

1. **Go to:** https://uptimerobot.com
2. **Click:** "Sign Up" (top right)
3. **Fill in:**
   - Email address
   - Password
   - Confirm password
4. **Click:** "Sign Up" button
5. **Verify email** (check your inbox and click verification link)

---

## Step 2: Add Your First Monitor

1. **After logging in**, you'll see the dashboard
2. **Click:** "Add New Monitor" button (big green button)

### Monitor Settings:

**Monitor Type:**
- Select: **"HTTP(s)"** (for websites)

**Friendly Name:**
- Enter: `MUJ Food Club - Main Website`
- (This is just a label for you)

**URL (or IP):**
- Enter your website URL:
  - Production: `https://mujfoodclub.in` (or your actual domain)
  - Or staging: `https://your-staging-url.vercel.app`
  - **Important:** Use the actual live URL, not localhost

**Monitoring Interval:**
- Select: **5 minutes** (free tier default)
  - This checks your site every 5 minutes

**Alert Contacts:**
- Select your email (should be checked by default)
- You can add more later (SMS, Slack, etc.)

3. **Click:** "Create Monitor" button

---

## Step 3: Configure Alert Settings

1. **Go to:** "My Settings" → "Alert Contacts"
2. **Add Email Alert:**
   - Your email should already be there
   - Make sure it's enabled

3. **Optional - Add SMS Alert:**
   - Click "Add Alert Contact"
   - Select "SMS"
   - Enter your phone number
   - Verify with code sent to your phone

4. **Optional - Add Slack Alert:**
   - Click "Add Alert Contact"
   - Select "Slack"
   - Follow instructions to connect Slack

---

## Step 4: Test the Monitor

1. **Wait 5-10 minutes** after creating the monitor
2. **Check dashboard:**
   - Should show "UP" status (green)
   - Should show response time
   - Should show last check time

3. **Test Alert (Optional):**
   - You can temporarily stop your website
   - UptimeRobot should detect it's down
   - You'll get an alert email
   - (Then start your website again!)

---

## Step 5: Additional Monitors (Optional)

You can add more monitors for:
- **API Endpoints:** Monitor specific API routes
- **Database:** Monitor database connectivity (if you have a health check endpoint)
- **Different Environments:** Staging, production, etc.

---

## What You'll Get

### Dashboard Shows:
- ✅ **UP** (green) = Website is working
- ❌ **DOWN** (red) = Website is down
- ⚠️ **PAUSED** (gray) = Monitor is paused

### Alerts You'll Receive:
- **When site goes DOWN:** Immediate email/SMS
- **When site comes back UP:** Confirmation email
- **Daily/Weekly reports:** Summary of uptime

### Metrics Tracked:
- Uptime percentage (e.g., 99.9%)
- Response time (how fast your site loads)
- Downtime history
- Response time graphs

---

## Best Practices

1. **Monitor Multiple URLs:**
   - Main website
   - API endpoints (if separate)
   - Health check endpoint

2. **Set Up Multiple Alert Contacts:**
   - Your email
   - Team member emails
   - SMS for critical alerts

3. **Check Dashboard Weekly:**
   - Review uptime percentage
   - Check for any downtime incidents
   - Review response times

4. **Set Up Status Page (Optional):**
   - UptimeRobot can create a public status page
   - Shows your website status to users
   - Good for transparency

---

## Troubleshooting

### Monitor Shows "DOWN" but Site is Working:
- Check if URL is correct
- Check if site requires authentication
- Check if site blocks monitoring bots (some do)

### Not Receiving Alerts:
- Check spam folder
- Verify email in alert contacts
- Check alert contact is enabled

### Want to Pause Monitoring:
- Go to monitor settings
- Click "Pause" button
- (Useful during maintenance)

---

## Next Steps After Setup

1. ✅ **UptimeRobot is monitoring your site**
2. 📧 **You'll get alerts if site goes down**
3. 📊 **Check dashboard weekly for uptime stats**

---

## Integration with Other Tools

You can also:
- **Add to Sentry:** Link UptimeRobot alerts to Sentry
- **Add to Slack:** Get alerts in your team channel
- **Add to Discord:** Get alerts in Discord server
- **Create Status Page:** Public page showing your site status

---

**Setup Time:** ~15 minutes  
**Maintenance:** Check dashboard weekly  
**Cost:** Free forever (up to 50 monitors)









