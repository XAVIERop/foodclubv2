# 🔍 Email Debug Checklist

## Step 1: Check Console Logs

**When placing an order, open browser console (F12) and look for:**

1. **Email Check Start:**
   ```
   📧 [CHECKOUT] ========== EMAIL CHECK START ==========
   ```

2. **User Email Check:**
   ```
   📧 [CHECKOUT] Email check - isGuestOrder: false, user: [id], user.email: [email]
   ```

3. **Email Sending:**
   ```
   📧 [CHECKOUT] Sending order confirmation email to: [email]
   📧 [EMAIL SERVICE] sendEmail called
   ```

4. **Success or Error:**
   ```
   ✅ [EMAIL SERVICE] Email sent successfully
   OR
   ❌ [EMAIL SERVICE] Error: [error message]
   ```

---

## Step 2: Quick Tests

### Test A: Check if you're logged in
- Go to `/profile`
- Verify you have an email address

### Test B: Test email service directly
- Go to `/test-email`
- Enter your email
- Click "Send Test Email"
- Check inbox

### Test C: Check environment variables
- Open `.env.local`
- Verify: `VITE_BREVO_API_KEY=xkeysib-...`
- Restart dev server after checking

---

## Step 3: Common Issues

### Issue 1: No Email Logs in Console
**Possible causes:**
- Order placed from different flow (table order, guest order)
- Error before email code is reached
- Code not executing

**Solution:** Check which page you're placing order from

### Issue 2: "Skipping email - no user email available"
**Cause:** Not logged in or no email in profile

**Solution:** 
- Make sure you're logged in
- Check `/profile` has your email

### Issue 3: "Brevo API key not configured"
**Cause:** API key not in `.env.local` or not loaded

**Solution:**
- Add `VITE_BREVO_API_KEY` to `.env.local`
- Restart dev server

### Issue 4: "Could not fetch full order data"
**Cause:** Database query failing

**Solution:** Check database connection

---

## Step 4: What to Share

If still not working, share:
1. **All console logs** starting with `📧` or `❌` when placing order
2. **Which page** you're placing order from (checkout, table order, etc.)
3. **Are you logged in?** (check `/profile`)
4. **Does test email work?** (`/test-email`)

---

## Quick Fix: Test Email Service

Run this in browser console after placing order:

```javascript
// Test email service
import { emailService } from '/src/services/emailService.ts';

emailService.sendEmail({
  to: 'your-email@example.com',
  subject: 'Test Email',
  htmlContent: '<h1>Test</h1><p>This is a test email.</p>'
}).then(result => console.log('Email result:', result));
```









