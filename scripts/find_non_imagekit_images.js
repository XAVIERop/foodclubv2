#!/usr/bin/env node

/**
 * Find all images in the codebase that are NOT using ImageKit
 * 
 * This script searches for:
 * 1. Direct image paths (e.g., "/image.png", "./image.png")
 * 2. Images not using getImageUrl() or getOptimizedImageUrl()
 * 3. Hardcoded ImageKit URLs (should use getImageUrl instead)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const imageExtensions = ['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif', '.avif'];
const imageKitPattern = /ik\.imagekit\.io/i;
const getImageUrlPattern = /getImageUrl|getOptimizedImageUrl|getResponsiveImageUrl/i;
const directImagePattern = /src\s*=\s*["']([^"']*\.(png|jpg|jpeg|webp|svg|gif|avif))["']/gi;
const requireImagePattern = /require\(["']([^"']*\.(png|jpg|jpeg|webp|svg|gif|avif))["']\)/gi;
const importImagePattern = /import\s+.*\s+from\s+["']([^"']*\.(png|jpg|jpeg|webp|svg|gif|avif))["']/gi;

const results = {
  directPaths: [],
  hardcodedImageKit: [],
  requireStatements: [],
  importStatements: [],
  usingImageKit: []
};

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const relativePath = path.relative(process.cwd(), filePath);
  
  // Check if file uses ImageKit functions
  const usesImageKit = getImageUrlPattern.test(content);
  
  // Find direct image paths
  let match;
  while ((match = directImagePattern.exec(content)) !== null) {
    const imagePath = match[1];
    
    // Skip if it's an ImageKit URL
    if (imageKitPattern.test(imagePath)) {
      results.hardcodedImageKit.push({
        file: relativePath,
        line: content.substring(0, match.index).split('\n').length,
        path: imagePath,
        suggestion: 'Use getImageUrl() instead of hardcoded ImageKit URL'
      });
      continue;
    }
    
    // Skip if it's a data URL or external URL
    if (imagePath.startsWith('data:') || imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      continue;
    }
    
    // This is a direct path
    if (!usesImageKit || !imagePath.includes('getImageUrl')) {
      results.directPaths.push({
        file: relativePath,
        line: content.substring(0, match.index).split('\n').length,
        path: imagePath,
        suggestion: 'Use getImageUrl() from utils/imageSource.ts'
      });
    }
  }
  
  // Find require() statements
  while ((match = requireImagePattern.exec(content)) !== null) {
    const imagePath = match[1];
    results.requireStatements.push({
      file: relativePath,
      line: content.substring(0, match.index).split('\n').length,
      path: imagePath,
      suggestion: 'Use getImageUrl() instead of require()'
    });
  }
  
  // Find import statements
  while ((match = importImagePattern.exec(content)) !== null) {
    const imagePath = match[1];
    results.importStatements.push({
      file: relativePath,
      line: content.substring(0, match.index).split('\n').length,
      path: imagePath,
      suggestion: 'Use getImageUrl() instead of import'
    });
  }
  
  // Track files that ARE using ImageKit (for reference)
  if (usesImageKit) {
    results.usingImageKit.push(relativePath);
  }
}

function scanDirectory(dir) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      // Skip node_modules, dist, .git, etc.
      if (!['node_modules', 'dist', '.git', 'build', 'android', 'ios', '.next'].includes(file)) {
        scanDirectory(fullPath);
      }
    } else if (stat.isFile()) {
      // Only scan TypeScript, JavaScript, TSX, JSX files
      if (/\.(ts|tsx|js|jsx)$/.test(file)) {
        try {
          scanFile(fullPath);
        } catch (e) {
          console.warn(`⚠️  Error scanning ${fullPath}:`, e.message);
        }
      }
    }
  });
}

// Start scanning
console.log('🔍 Scanning for images not using ImageKit...\n');
scanDirectory(path.join(process.cwd(), 'src'));

// Print results
console.log('='.repeat(80));
console.log('📊 RESULTS: Images NOT Using ImageKit\n');

if (results.directPaths.length > 0) {
  console.log(`❌ Direct Image Paths (${results.directPaths.length} found):`);
  console.log('-'.repeat(80));
  results.directPaths.forEach(item => {
    console.log(`  📄 ${item.file}:${item.line}`);
    console.log(`     Path: ${item.path}`);
    console.log(`     💡 ${item.suggestion}\n`);
  });
}

if (results.hardcodedImageKit.length > 0) {
  console.log(`⚠️  Hardcoded ImageKit URLs (${results.hardcodedImageKit.length} found):`);
  console.log('-'.repeat(80));
  results.hardcodedImageKit.forEach(item => {
    console.log(`  📄 ${item.file}:${item.line}`);
    console.log(`     URL: ${item.path}`);
    console.log(`     💡 ${item.suggestion}\n`);
  });
}

if (results.requireStatements.length > 0) {
  console.log(`❌ require() Statements (${results.requireStatements.length} found):`);
  console.log('-'.repeat(80));
  results.requireStatements.forEach(item => {
    console.log(`  📄 ${item.file}:${item.line}`);
    console.log(`     Path: ${item.path}`);
    console.log(`     💡 ${item.suggestion}\n`);
  });
}

if (results.importStatements.length > 0) {
  console.log(`❌ import Statements (${results.importStatements.length} found):`);
  console.log('-'.repeat(80));
  results.importStatements.forEach(item => {
    console.log(`  📄 ${item.file}:${item.line}`);
    console.log(`     Path: ${item.path}`);
    console.log(`     💡 ${item.suggestion}\n`);
  });
}

// Summary
const totalIssues = results.directPaths.length + 
                   results.hardcodedImageKit.length + 
                   results.requireStatements.length + 
                   results.importStatements.length;

console.log('='.repeat(80));
console.log('📈 SUMMARY:');
console.log(`  ✅ Files using ImageKit: ${results.usingImageKit.length}`);
console.log(`  ❌ Issues found: ${totalIssues}`);
console.log(`     - Direct paths: ${results.directPaths.length}`);
console.log(`     - Hardcoded ImageKit URLs: ${results.hardcodedImageKit.length}`);
console.log(`     - require() statements: ${results.requireStatements.length}`);
console.log(`     - import statements: ${results.importStatements.length}`);

if (totalIssues === 0) {
  console.log('\n🎉 All images are using ImageKit!');
} else {
  console.log('\n💡 Recommendation: Update these to use getImageUrl() from utils/imageSource.ts');
}

// Export results as JSON
const outputFile = path.join(process.cwd(), 'non_imagekit_images_report.json');
fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));
console.log(`\n📄 Full report saved to: ${outputFile}`);

