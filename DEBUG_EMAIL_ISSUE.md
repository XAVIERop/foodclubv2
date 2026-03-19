# 🔍 Debug Email Issue - No Email Received

## Quick Checks

### 1. Check Browser Console
Open browser DevTools (F12) → Console tab, and look for:
- `📧 [CHECKOUT] Sending order confirmation email to: [email]`
- `✅ [CHECKOUT] Order confirmation email sent successfully`
- `⚠️ [CHECKOUT] Failed to send order confirmation email: [error]`
- `❌ [CHECKOUT] Email notification error: [error]`

### 2. Check User Email
The email only sends if:
- ✅ User is logged in (not a guest order)
- ✅ User has an email address in their profile

**Check:**
- Are you logged in?
- Does your profile have an email address?

### 3. Check Environment Variables
Verify in `.env.local`:
```bash
VITE_BREVO_API_KEY=xkeysib-...
VITE_BREVO_SENDER_EMAIL=support@mujfoodclub.in
VITE_BREVO_SENDER_NAME=Food Club
```

### 4. Test Email Service Directly
Go to: `http://localhost:5173/test-email`
- Enter your email
- Click "Send Test Email"
- Check if it works

---

## Common Issues

### Issue 1: Guest Order
**Symptom:** No email sent, console shows: "Skipping email - no user email available (guest order or no email)"

**Solution:** Make sure you're logged in when placing the order.

### Issue 2: Missing API Key
**Symptom:** Email fails with "Brevo API key not configured"

**Solution:** Add `VITE_BREVO_API_KEY` to `.env.local` and restart dev server.

### Issue 3: Order Data Fetch Failed
**Symptom:** Console shows: "Could not fetch full order data for email"

**Solution:** Check database connection and order ID.

### Issue 4: Brevo API Error
**Symptom:** Email fails with Brevo API error message

**Solution:** Check Brevo dashboard for API key status and rate limits.

---

## Debug Steps

1. **Check Console Logs:**
   - Place an order
   - Open browser console (F12)
   - Look for email-related logs

2. **Verify Email Service:**
   - Go to `/test-email` page
   - Send a test email
   - Check if it arrives

3. **Check User Profile:**
   - Go to `/profile` page
   - Verify you have an email address

4. **Check Environment:**
   - Verify `.env.local` has `VITE_BREVO_API_KEY`
   - Restart dev server after adding

---

## What to Share

If still not working, share:
1. Browser console logs (F12 → Console)
2. Whether you're logged in
3. Whether test email works (`/test-email`)
4. Any error messages









