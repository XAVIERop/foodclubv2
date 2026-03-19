# 🏗️ Circl Monorepo Setup Guide

## 📋 **Step-by-Step Setup Instructions**

Follow these steps to set up the professional monorepo structure.

---

## **Step 1: Create Monorepo Root Structure**

```bash
# Create root directory (outside current Food Club repo)
cd ..
mkdir circl
cd circl

# Initialize Git
git init
git branch -M main
```

---

## **Step 2: Initialize Root Package**

```bash
# Create root package.json
npm init -y

# Install Turborepo
npm install -D turbo

# Install workspace tools
npm install -D -w typescript @types/node
```

---

## **Step 3: Create Directory Structure**

```bash
# Create all directories
mkdir -p packages/{core,delivery,food-club,transport}
mkdir -p apps/{food-club-app,circl-app}
mkdir -p mobile/{android,ios}
mkdir -p tools
mkdir -p .github/workflows
```

---

## **Step 4: Configure Turborepo**

Create `turbo.json` in root:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "build/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "outputs": []
    },
    "test": {
      "outputs": []
    }
  }
}
```

---

## **Step 5: Update Root package.json**

```json
{
  "name": "circl-monorepo",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "packages/*",
    "apps/*"
  ],
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint",
    "test": "turbo run test",
    "clean": "turbo run clean && rm -rf node_modules"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.8.3"
  }
}
```

---

## **Step 6: Migrate Food Club**

```bash
# Copy Food Club to packages/food-club
cp -r ../MUJFOODCLUB/* packages/food-club/

# Update package.json name
cd packages/food-club
# Change name to "@circl/food-club"
```

---

## **Step 7: Create Shared Packages**

### **@circl/core**

```bash
cd packages/core
npm init -y
# Update name to "@circl/core"
```

### **@circl/delivery**

```bash
cd packages/delivery
npm init -y
# Update name to "@circl/delivery"
```

---

## **Step 8: Create Apps**

### **Food Club App**

```bash
cd apps/food-club-app
npm init -y
# Update name to "@circl/food-club-app"
```

### **Circl App**

```bash
cd apps/circl-app
npm init -y
# Update name to "@circl/app"
```

---

## **Step 9: Install Dependencies**

```bash
# From root
npm install
```

---

## **Step 10: Test Build**

```bash
# Build all packages
npm run build

# Run dev mode
npm run dev
```

---

## ✅ **Verification Checklist**

- [ ] Monorepo structure created
- [ ] Turborepo configured
- [ ] Food Club migrated
- [ ] Shared packages created
- [ ] Apps created
- [ ] Dependencies installed
- [ ] Build system working
- [ ] Git initialized

---

**Ready to execute? Let me know and I'll create all the files!**


