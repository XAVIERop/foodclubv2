# Changelog

All notable production-impacting changes should be documented in this file.

## [Unreleased]

### Security
- Hardened privileged Supabase Edge functions with explicit JWT + role/cafe authorization.
- Removed committed live secret literals and replaced with rotation placeholders.
- Tightened CORS on sensitive Edge functions to environment allowlist.
- Switched admin/cancellation access controls away from frontend password secrets.

### Reliability
- Fixed kitchen status transition mismatch (`out_for_delivery` -> `on_the_way`).
- Added bounded printer reconnection retries in server print manager.
- Added Twilio signature validation for WhatsApp webhook endpoint.
- Removed duplicate realtime order subscription in order confirmation page.
- Fixed milestone notification state handling to avoid marking failed sends as delivered.

### CI/CD
- Added workflow least-privilege permissions and deploy concurrency guard.
- Added unsafe RLS migration guard checks in CI/PR workflows.
- Pinned Vercel CLI version in deployment workflow and made health check fail-hard.
- Added Dependabot configuration and CODEOWNERS.
- Expanded dependency governance coverage for monorepo apps (`pos-saas`, `rider-app`, and `apps/bhursas-pos`).
