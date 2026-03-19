# Branch Protection Setup

This repository is currently private, and GitHub API returned `403` for branch protection/rulesets:
"Upgrade to GitHub Pro or make this repository public to enable this feature."

## Current impact

- Branch protection and rulesets cannot be enforced at the repo level on the current plan.
- CI still runs, but direct pushes to `main`/`develop` are not technically blocked by GitHub policy.

## If you upgrade plan or make repo public

Apply protections on `main` and `develop`:

- Require pull request before merge
- Require at least 1 approving review
- Dismiss stale approvals on new commits
- Require status checks before merge
- Require branches to be up to date before merging
- Block force pushes
- Block branch deletion

Recommended required checks:

- `Run Tests`
- `Lint and Type Check`
- `Build Application`
- `Security Audit`
- `Server Dependencies (Deterministic)`
- `PR Quality Checks`

## Temporary fallback process (while plan limitation exists)

- Restrict who can push directly to `main`/`develop` (team process).
- Use PR-only workflow by policy: no direct merge without review.
- Require CI links in PR description before merging.
- Use CODEOWNERS + reviewer discipline even if not enforceable by branch policy.
- Keep deploy workflow dependent on passing CI jobs.

## Verification commands

When protection is available, verify using:

```bash
gh api repos/XAVIERop/MUJFOODCLUB/branches/main/protection
gh api repos/XAVIERop/MUJFOODCLUB/branches/develop/protection
```
