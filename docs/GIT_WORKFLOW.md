# 🔀 Git Workflow Guide

## 🌿 **Branch Strategy**

### **Main Branches**

- **`main`** - Production branch (protected, only via PRs)
- **`develop`** - Integration branch (all features merge here first)

### **Supporting Branches**

- **`feature/*`** - New features
- **`fix/*`** - Bug fixes
- **`hotfix/*`** - Critical production fixes
- **`release/*`** - Release preparation

---

## 🔄 **Workflow**

### **1. Starting a New Feature**

```bash
# Update develop branch
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/food-club-batch-system

# Work on your changes
# ... make changes ...

# Commit frequently
git add .
git commit -m "feat(food-club): add batch creation logic"
```

### **2. Working on Feature**

```bash
# Keep feature branch updated
git checkout feature/food-club-batch-system
git pull origin develop  # Get latest changes
git merge develop        # Merge into your branch

# Continue working
# ... make changes ...
git add .
git commit -m "feat(food-club): add batch assignment"
```

### **3. Completing Feature**

```bash
# Final commit
git add .
git commit -m "feat(food-club): complete batch delivery system"

# Push feature branch
git push origin feature/food-club-batch-system

# Create Pull Request to develop
# (via GitHub/GitLab UI)
```

### **4. After PR Merge**

```bash
# Update local develop
git checkout develop
git pull origin develop

# Delete feature branch
git branch -d feature/food-club-batch-system
```

---

## 📋 **Commit Message Convention**

### **Format**

```
<type>(<scope>): <subject>

<body>

<footer>
```

### **Types**

- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Code style (formatting)
- `refactor` - Code refactoring
- `test` - Adding tests
- `chore` - Build process, tooling

### **Scopes**

- `food-club` - Food Club module
- `transport` - Transport module
- `core` - Shared core
- `delivery` - Delivery system
- `app` - App-level changes

### **Examples**

```bash
feat(food-club): add batch delivery system
fix(core): resolve user authentication issue
docs(setup): update monorepo setup guide
refactor(delivery): optimize batch assignment logic
```

---

## 🚨 **Hotfix Workflow**

### **For Critical Production Issues**

```bash
# Create hotfix from main
git checkout main
git pull origin main
git checkout -b hotfix/critical-payment-bug

# Fix the issue
# ... make changes ...
git add .
git commit -m "fix(core): resolve critical payment bug"

# Push and create PR to main
git push origin hotfix/critical-payment-bug

# After merge, merge back to develop
git checkout develop
git merge main
```

---

## 👥 **Collaboration Guidelines**

### **Working on Same Package**

1. **Communicate** - Discuss who's working on what
2. **Small PRs** - Keep PRs focused and small
3. **Review** - Review each other's code
4. **Test** - Test changes before merging

### **Working on Different Packages**

- Work independently
- No conflicts (different folders)
- Share via `packages/core/` when needed

### **Shared Core Changes**

- **Coordinate** - Discuss before major changes
- **Test** - Test in both modules
- **Document** - Update documentation

---

## ✅ **PR Checklist**

Before creating a PR:

- [ ] Code follows style guide
- [ ] Tests pass (if applicable)
- [ ] Documentation updated
- [ ] No console.logs or debug code
- [ ] Build succeeds
- [ ] Linting passes

---

## 🔍 **Code Review Guidelines**

### **What to Review**

- Code quality and style
- Logic correctness
- Performance implications
- Security concerns
- Documentation updates

### **Review Comments**

- Be constructive and respectful
- Explain why, not just what
- Suggest improvements
- Approve when ready

---

## 📊 **Branch Protection Rules**

### **main Branch**

- Require PR reviews
- Require status checks to pass
- Require branches to be up to date
- No direct pushes

### **develop Branch**

- Require PR reviews (can be self-review for small changes)
- Require status checks to pass
- Allow force pushes (with caution)

---

## 🎯 **Best Practices**

1. **Pull before push** - Always pull latest before pushing
2. **Small commits** - Commit frequently with clear messages
3. **Feature branches** - One feature per branch
4. **Clean history** - Keep commit history clean
5. **Test locally** - Test before pushing
6. **Review PRs** - Review PRs before merging

---

## 🚀 **Quick Reference**

```bash
# Start new feature
git checkout develop
git pull origin develop
git checkout -b feature/my-feature

# Work and commit
git add .
git commit -m "feat(scope): description"

# Push and create PR
git push origin feature/my-feature

# After merge, cleanup
git checkout develop
git pull origin develop
git branch -d feature/my-feature
```

---

**Follow this workflow for smooth collaboration!** 🎯


