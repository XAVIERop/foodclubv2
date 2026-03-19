# Security Incident Response Runbook (Secrets Exposure)

## Immediate actions (P0)

1. Rotate/revoke all exposed credentials in provider dashboards:
   - PrintNode API keys
   - Aisensy API key
   - OneSignal keys/tokens
   - Twilio credentials
   - Any other third-party secret present in repo history
2. Regenerate Supabase service role key if it was ever exposed.
3. Invalidate old tokens/sessions where applicable.

## Repository cleanup done in this branch

- Deleted tracked local backup env files:
  - `.env.local.backup`
  - `.env.local.bak`
  - `.env.local.fixed`
  - `.env.local.new`
- Added ignore rules for env backup variants in `.gitignore`.
- Replaced hardcoded secret literals in operational docs/scripts with placeholders.

## Required history purge (must be run by maintainer)

> Removing files from the latest commit is not enough. Secrets remain in git history unless rewritten.

1. Install `git-filter-repo` (if missing).
2. Rewrite history to remove leaked files and literal values.
3. Force-push rewritten branches.
4. Invalidate all old clones/forks and ask contributors to re-clone.

### Example commands

```bash
# 1) Create a safety mirror clone
git clone --mirror <repo-url> repo-mirror.git
cd repo-mirror.git

# 2) Remove secret-bearing files from all history
git filter-repo \
  --path .env.local.backup --invert-paths \
  --path .env.local.bak --invert-paths \
  --path .env.local.fixed --invert-paths \
  --path .env.local.new --invert-paths

# 3) (Optional but recommended) Replace known leaked literals everywhere
# Create replacements.txt with lines like:
# old==>new
# leaked-token-1==>[REDACTED]
# leaked-token-2==>[REDACTED]
git filter-repo --replace-text replacements.txt

# 4) Push rewritten history (coordinate downtime first)
git push --force --all
git push --force --tags
```

## Post-purge verification

Run from a fresh clone:

```bash
git log --all -- .env.local.backup .env.local.bak .env.local.fixed .env.local.new
```

No commits should appear.

Also verify with repository secret scanners (GitHub secret scanning/Gitleaks/TruffleHog).

## Communication checklist

- Notify team that credentials were exposed and rotated.
- Announce force-push window and re-clone requirement.
- Update runbooks so no real secrets are ever committed to docs/scripts.

