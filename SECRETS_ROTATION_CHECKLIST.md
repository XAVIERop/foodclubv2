# Secrets Rotation Checklist

Use this checklist after any suspected or confirmed secret exposure.

## 1) Immediate containment (same day)

- [ ] Freeze deployments until critical secrets are rotated.
- [ ] Identify all leaked values from commit history, CI logs, and docs.
- [ ] Open an incident thread and assign one owner for each provider.
- [ ] Record timestamp for "rotation started" and "rotation completed."

## 2) Rotate provider secrets

### Supabase
- [ ] Rotate `SUPABASE_SERVICE_ROLE_KEY` (highest priority).
- [ ] Rotate DB password(s) if ever exposed.
- [ ] Re-issue any personal access tokens used by CI/deploy.
- [ ] Update secrets in Vercel/GitHub Actions/local `.env` files.
- [ ] Restart Supabase Edge Functions dependent on rotated secrets.

### Razorpay
- [ ] Generate new key pair (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
- [ ] Disable old key pair in dashboard.
- [ ] Update Supabase Edge Function secrets and server env.
- [ ] Verify payment initiation + webhook verification still pass.

### PhonePe
- [ ] Rotate merchant credentials/salt keys used for checksum/signatures.
- [ ] Update callback/webhook auth settings if changed.
- [ ] Update Supabase secrets and any CI/runtime env values.
- [ ] Verify status check + webhook flow in staging/production.

### Aisensy / WhatsApp provider
- [ ] Rotate API key/token.
- [ ] Revoke old key immediately.
- [ ] Update `send-whatsapp` function runtime secrets.
- [ ] Send a test template message from production path.

### OneSignal
- [ ] Rotate REST API key/app key(s).
- [ ] Revoke old keys.
- [ ] Update `send-push-notification` function runtime secrets.
- [ ] Validate one targeted push send succeeds.

### Twilio
- [ ] Rotate Account API key/secret (or auth token if used).
- [ ] Revoke old credentials.
- [ ] Update server env + deployment platform secrets.
- [ ] Validate OTP/SMS/voice paths (if enabled) still work.

### PrintNode
- [ ] Generate new API key(s) for all impacted accounts.
- [ ] Revoke all leaked/old keys.
- [ ] Update printer setup scripts/docs placeholders only (no real values).
- [ ] Run one test print for each active cafe/printer account.

## 3) Post-rotation verification

- [ ] Run all payment smoke tests (Razorpay + PhonePe success/fail/refund paths).
- [ ] Run notification smoke tests (WhatsApp + Push).
- [ ] Confirm old secrets are rejected by provider APIs.
- [ ] Confirm no plaintext secrets remain in tracked files.

## 4) Repository hygiene and history purge

- [ ] Complete history rewrite process in `SECURITY_INCIDENT_RESPONSE_RUNBOOK.md`.
- [ ] Force-push rewritten refs in approved maintenance window.
- [ ] Ask all contributors to re-clone (or hard reset to rewritten history).
- [ ] Re-run secret scanning (GitHub Secret Scanning/Gitleaks/TruffleHog).

## 5) Close-out

- [ ] Document rotated secret names (not values), owner, and timestamps.
- [ ] Capture blast radius and root cause.
- [ ] Add preventive controls (branch protection/rulesets, CI checks, docs policy).
- [ ] Mark incident as resolved only after all checklist items are complete.
