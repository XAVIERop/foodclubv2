# 🏗️ Monorepo Setup Guide for Circl

## 🎯 **Goal**

Set up a monorepo where:
- Food Club and Transport can coexist
- Shared components are easy to use
- Both can work independently
- Easy to build solo apps or full Circl app

---

## 📋 **Step-by-Step Setup**

### **Step 1: Create Monorepo Structure**

```bash
# Create new directory
mkdir circl
cd circl

# Initialize root package.json
npm init -y

# Install Turborepo (monorepo tool)
npm install -D turbo

# Create structure
mkdir -p packages/{core,delivery,food-club,transport}
mkdir -p apps/{food-club-app,circl-app}
mkdir -p mobile/{android,ios}
```

### **Step 2: Configure Turborepo**

**Create `turbo.json`**:
```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "outputs": []
    }
  }
}
```

**Update root `package.json`**:
```json
{
  "name": "circl-monorepo",
  "private": true,
  "workspaces": [
    "packages/*",
    "apps/*"
  ],
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint"
  }
}
```

### **Step 3: Move Food Club**

**Option A: Copy (Simple)**
```bash
# Copy current Food Club
cp -r /Users/pv/MUJFOODCLUB/* packages/food-club/

# Update package.json name
cd packages/food-club
# Change name to "@circl/food-club"
```

**Option B: Git Subtree (Keeps History)**
```bash
# Add Food Club as subtree
git subtree add --prefix=packages/food-club \
  /path/to/MUJFOODCLUB main --squash
```

### **Step 4: Add Transport Module**

**Friend adds transport**:
```bash
# Friend copies transport repo
cp -r /path/to/transport-repo/* packages/transport/

# Or use git subtree
git subtree add --prefix=packages/transport \
  transport-repo-url main --squash
```

### **Step 5: Create Shared Core**

```bash
cd packages/core
npm init -y
# Name: @circl/core

# Create structure
mkdir -p src/{users,auth,payments,notifications,locations}
```

---

## 🔧 **Package Structure**

### **packages/core/package.json**
```json
{
  "name": "@circl/core",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    "./users": "./dist/users/index.js",
    "./auth": "./dist/auth/index.js",
    "./payments": "./dist/payments/index.js"
  }
}
```

### **packages/food-club/package.json**
```json
{
  "name": "@circl/food-club",
  "version": "1.0.0",
  "dependencies": {
    "@circl/core": "workspace:*",
    "@circl/delivery": "workspace:*"
  }
}
```

### **packages/transport/package.json**
```json
{
  "name": "@circl/transport",
  "version": "1.0.0",
  "dependencies": {
    "@circl/core": "workspace:*",
    "@circl/delivery": "workspace:*"
  }
}
```

---

## 📱 **App Structure**

### **apps/food-club-app/**

**Entry point** (`src/main.tsx`):
```typescript
import { FoodClubModule } from '@circl/food-club';
import { CoreModule } from '@circl/core';

// Only load Food Club
function App() {
  return <FoodClubModule />;
}
```

### **apps/circl-app/**

**Entry point** (`src/main.tsx`):
```typescript
import { FoodClubModule } from '@circl/food-club';
import { TransportModule } from '@circl/transport';
import { CoreModule } from '@circl/core';

// Load all modules
function App() {
  return (
    <Router>
      <Route path="/food" component={FoodClubModule} />
      <Route path="/transport" component={TransportModule} />
    </Router>
  );
}
```

---

## 🗄️ **Database Structure**

### **Shared Schema (circl_core)**

```sql
-- Users (shared)
CREATE SCHEMA circl_core;
CREATE TABLE circl_core.users (...);
CREATE TABLE circl_core.wallets (...);
CREATE TABLE circl_core.notifications (...);
CREATE TABLE circl_core.locations (...);
```

### **Food Club Schema**

```sql
-- Keep existing tables, just organize
CREATE SCHEMA food_club;
-- Move food tables here (gradually)
-- Or keep in public, just namespace logically
```

### **Transport Schema**

```sql
CREATE SCHEMA transport;
CREATE TABLE transport.vehicles (...);
CREATE TABLE transport.rides (...);
CREATE TABLE transport.bookings (...);
```

---

## 👥 **Collaboration Workflow**

### **Daily Work**

**You (Food Club)**:
```bash
cd packages/food-club
# Work on food-club features
npm run dev  # Runs food-club only
```

**Friend (Transport)**:
```bash
cd packages/transport
# Work on transport features
npm run dev  # Runs transport only
```

**Both (Shared Core)**:
```bash
cd packages/core
# Both contribute here
# Changes affect both modules
```

### **Git Workflow**

```bash
# 1. Create feature branch
git checkout -b feature/food-club-batch-system

# 2. Work in your package
cd packages/food-club
# ... make changes ...

# 3. Commit
git add packages/food-club
git commit -m "feat(food-club): add batch delivery"

# 4. Push and create PR
git push origin feature/food-club-batch-system
# Create PR to develop branch
```

---

## 🚀 **Build Commands**

### **Build Individual Package**
```bash
# Build food-club only
turbo run build --filter=@circl/food-club

# Build transport only
turbo run build --filter=@circl/transport
```

### **Build All**
```bash
# Build everything
turbo run build
```

### **Build Apps**
```bash
# Build Food Club app
cd apps/food-club-app
npm run build

# Build Circl app
cd apps/circl-app
npm run build
```

---

## 📋 **Migration Checklist**

### **Phase 1: Setup (Week 1)**
- [ ] Create monorepo structure
- [ ] Install Turborepo
- [ ] Move Food Club to `packages/food-club`
- [ ] Friend adds Transport to `packages/transport`
- [ ] Create `packages/core` structure
- [ ] Set up Git workflow
- [ ] Test builds

### **Phase 2: Extract Shared (Week 2)**
- [ ] Extract delivery system to `packages/delivery`
- [ ] Create shared user system in `packages/core`
- [ ] Create shared UI components
- [ ] Update both modules to use shared code

### **Phase 3: Build Apps (Week 3)**
- [ ] Create `apps/food-club-app`
- [ ] Create `apps/circl-app`
- [ ] Configure Capacitor for both
- [ ] Test both apps

---

## 💡 **Quick Start Commands**

```bash
# Clone/setup
git clone <repo-url>
cd circl
npm install

# Work on Food Club
cd packages/food-club
npm run dev

# Work on Transport
cd packages/transport
npm run dev

# Build everything
npm run build

# Build specific app
cd apps/food-club-app
npm run build
```

---

**Ready to set this up? Let me know and I'll create the actual files!** 🚀


