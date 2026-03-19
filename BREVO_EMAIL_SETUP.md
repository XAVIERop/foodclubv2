# 📧 Brevo Email System Setup Guide

**Date:** January 2025  
**Status:** Brevo SMTP already configured for auth emails  
**Next:** Set up Brevo API for transactional emails

---

## ✅ What's Already Set Up

1. **Brevo SMTP** - Working for:
   - Email verification
   - Magic link login
   - Password reset
   - (All handled by Supabase)

2. **Brevo Domain** - `mujfoodclub.in` (or `socialstudio.in`)
   - DNS records configured
   - Domain verified

---

## 🎯 What We Need to Add

### Transactional Emails (Using Brevo API)

These emails need to be sent from your app code:
- ✅ Order confirmation emails
- ✅ Order status update emails
- ✅ Payment receipt emails
- ✅ Subscription confirmation emails

**Why Brevo API instead of SMTP?**
- More control over email content
- Better tracking and analytics
- Template management
- Better error handling

---

## 📋 Step-by-Step Setup

### Step 1: Get Brevo API Key

1. **Login to Brevo Dashboard**
   - Go to: https://app.brevo.com
   - Login with your account

2. **Get API Key**
   - Go to: **Settings** → **API Keys** (or **SMTP & API**)
   - Click **"Generate a new API key"**
   - Name it: "MUJ Food Club - Transactional Emails"
   - Copy the API key (you'll need it)

3. **Save API Key**
   - Add to your `.env.local` file:
   ```
   VITE_BREVO_API_KEY=your-api-key-here
   ```

---

### Step 2: Verify Sender Email

1. **Check Sender Status**
   - Go to: **Settings** → **Senders & IP** → **Senders**
   - Find: `support@mujfoodclub.in` or `hello@socialstudio.in`
   - Make sure it's **verified** (green checkmark)

2. **If Not Verified:**
   - Click on the sender
   - Click "Verify" or "Resend verification"
   - Check your email and click verification link

---

### Step 3: Test Brevo API Connection

I'll create a test script to verify the API key works.

---

## 🚀 Next Steps

Once you have the API key:
1. I'll create the email service
2. Create email templates
3. Integrate with order flow
4. Test sending emails

---

**Ready?** Get your Brevo API key and we'll set up the email service! 🚀









