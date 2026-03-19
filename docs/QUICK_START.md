# 🚀 Quick Start Guide

## **Option 1: Automated Setup (Recommended)**

Run the setup script:

```bash
# From current Food Club directory
./scripts/setup-monorepo.sh
```

This will:
- Create monorepo structure in `../circl/`
- Set up all packages
- Configure Turborepo
- Copy necessary files

---

## **Option 2: Manual Setup**

### **Step 1: Create Monorepo Structure**

```bash
# Go to parent directory
cd ..

# Create monorepo
mkdir circl
cd circl

# Initialize Git
git init
git branch -M main
```

### **Step 2: Copy Setup Files**

Copy these files from Food Club repo:
- `turbo.json`
- `.gitignore`
- `README.md`
- `docs/` folder

### **Step 3: Initialize Root**

```bash
# Create package.json
npm init -y

# Install Turborepo
npm install -D turbo typescript @types/node

# Update package.json (see MONOREPO_SETUP.md)
```

### **Step 4: Migrate Food Club**

```bash
# Copy Food Club
cp -r ../MUJFOODCLUB/* packages/food-club/

# Update package.json name
cd packages/food-club
# Change name to "@circl/food-club"
```

### **Step 5: Install Dependencies**

```bash
# From root
npm install
```

---

## **Option 3: Keep Current Repo, Build App First**

If you want to launch Food Club app ASAP:

1. **Build app from current repo** (don't change anything)
2. **Launch Food Club app**
3. **Set up monorepo in parallel** (doesn't block launch)

---

## ✅ **Verification**

After setup, verify:

```bash
# Check structure
ls -la packages/
ls -la apps/

# Test build
npm run build

# Test dev mode
npm run dev
```

---

## 🎯 **What's Next?**

1. **Migrate Food Club** to `packages/food-club/`
2. **Create shared core** in `packages/core/`
3. **Extract delivery** to `packages/delivery/`
4. **Build Food Club app** in `apps/food-club-app/`
5. **Build Circl app** in `apps/circl-app/`

---

**Ready to start? Choose an option above!** 🚀


