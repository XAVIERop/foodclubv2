#!/bin/bash

# 🏗️ Circl Monorepo Setup Script
# This script sets up the professional monorepo structure

set -e

echo "🚀 Setting up Circl Monorepo..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get current directory
CURRENT_DIR=$(pwd)
PARENT_DIR=$(dirname "$CURRENT_DIR")
MONOREPO_DIR="$PARENT_DIR/circl"

echo -e "${BLUE}Current directory: $CURRENT_DIR${NC}"
echo -e "${BLUE}Monorepo will be created at: $MONOREPO_DIR${NC}"

# Check if monorepo already exists
if [ -d "$MONOREPO_DIR" ]; then
    echo -e "${YELLOW}⚠️  Monorepo directory already exists!${NC}"
    read -p "Do you want to continue? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Create monorepo directory
echo -e "${GREEN}📁 Creating monorepo structure...${NC}"
mkdir -p "$MONOREPO_DIR"
cd "$MONOREPO_DIR"

# Initialize Git
if [ ! -d ".git" ]; then
    echo -e "${GREEN}🔧 Initializing Git...${NC}"
    git init
    git branch -M main
fi

# Create directory structure
echo -e "${GREEN}📂 Creating directories...${NC}"
mkdir -p packages/{core,delivery,food-club,transport}
mkdir -p apps/{food-club-app,circl-app}
mkdir -p mobile/{android,ios}
mkdir -p tools
mkdir -p .github/workflows
mkdir -p docs

# Initialize root package.json
echo -e "${GREEN}📦 Creating root package.json...${NC}"
cat > package.json << 'EOF'
{
  "name": "circl-monorepo",
  "version": "1.0.0",
  "private": true,
  "description": "Circl - Student Super App Platform",
  "workspaces": [
    "packages/*",
    "apps/*"
  ],
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint",
    "test": "turbo run test",
    "clean": "turbo run clean && rm -rf node_modules",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx,json,md}\""
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.8.3",
    "@types/node": "^22.18.12",
    "prettier": "^3.0.0"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  }
}
EOF

# Install Turborepo
echo -e "${GREEN}📥 Installing Turborepo...${NC}"
npm install

# Copy turbo.json if it exists in current repo
if [ -f "$CURRENT_DIR/turbo.json" ]; then
    echo -e "${GREEN}📋 Copying turbo.json...${NC}"
    cp "$CURRENT_DIR/turbo.json" .
else
    echo -e "${GREEN}📋 Creating turbo.json...${NC}"
    cat > turbo.json << 'EOF'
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
    },
    "clean": {
      "cache": false
    }
  }
}
EOF
fi

# Copy .gitignore if it exists
if [ -f "$CURRENT_DIR/.gitignore" ]; then
    echo -e "${GREEN}📋 Copying .gitignore...${NC}"
    cp "$CURRENT_DIR/.gitignore" .
else
    echo -e "${GREEN}📋 Creating .gitignore...${NC}"
    cat > .gitignore << 'EOF'
# Dependencies
node_modules/
.pnp
.pnp.js

# Production
dist/
build/
.next/
out/

# Misc
.DS_Store
*.pem

# Debug
*.log

# Local env files
.env
.env.local
.env*.local

# Turbo
.turbo

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db
EOF
fi

# Copy README if it exists
if [ -f "$CURRENT_DIR/README.md" ]; then
    echo -e "${GREEN}📋 Copying README.md...${NC}"
    cp "$CURRENT_DIR/README.md" .
fi

# Copy docs if they exist
if [ -d "$CURRENT_DIR/docs" ]; then
    echo -e "${GREEN}📋 Copying documentation...${NC}"
    cp -r "$CURRENT_DIR/docs"/* docs/ 2>/dev/null || true
fi

# Create initial package structures
echo -e "${GREEN}📦 Creating package structures...${NC}"

# Core package
cat > packages/core/package.json << 'EOF'
{
  "name": "@circl/core",
  "version": "1.0.0",
  "private": true,
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "dev": "tsc --watch",
    "build": "tsc",
    "lint": "eslint .",
    "clean": "rm -rf dist"
  }
}
EOF

# Delivery package
cat > packages/delivery/package.json << 'EOF'
{
  "name": "@circl/delivery",
  "version": "1.0.0",
  "private": true,
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "dev": "tsc --watch",
    "build": "tsc",
    "lint": "eslint .",
    "clean": "rm -rf dist"
  },
  "dependencies": {
    "@circl/core": "workspace:*"
  }
}
EOF

# Food Club app
cat > apps/food-club-app/package.json << 'EOF'
{
  "name": "@circl/food-club-app",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "clean": "rm -rf dist"
  },
  "dependencies": {
    "@circl/food-club": "workspace:*",
    "@circl/core": "workspace:*"
  }
}
EOF

# Circl app
cat > apps/circl-app/package.json << 'EOF'
{
  "name": "@circl/app",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "clean": "rm -rf dist"
  },
  "dependencies": {
    "@circl/food-club": "workspace:*",
    "@circl/transport": "workspace:*",
    "@circl/core": "workspace:*",
    "@circl/delivery": "workspace:*"
  }
}
EOF

echo -e "${GREEN}✅ Monorepo structure created!${NC}"
echo ""
echo -e "${BLUE}📋 Next steps:${NC}"
echo -e "1. ${YELLOW}cd $MONOREPO_DIR${NC}"
echo -e "2. ${YELLOW}Copy Food Club code: cp -r $CURRENT_DIR/* packages/food-club/${NC}"
echo -e "3. ${YELLOW}Update packages/food-club/package.json name to '@circl/food-club'${NC}"
echo -e "4. ${YELLOW}npm install${NC}"
echo -e "5. ${YELLOW}npm run build${NC}"
echo ""
echo -e "${GREEN}🎉 Setup complete!${NC}"


