#!/usr/bin/env node

/**
 * Extract all image file paths that need to be uploaded to ImageKit
 * Outputs a clean list of image paths for easy reference
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const imageExtensions = ['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif', '.avif'];
const imagePaths = new Set();

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Pattern 1: src="/path/to/image.png"
  const srcPattern = /src\s*=\s*["']([^"']*\.(png|jpg|jpeg|webp|svg|gif|avif))["']/gi;
  let match;
  while ((match = srcPattern.exec(content)) !== null) {
    const imgPath = match[1];
    if (imgPath.startsWith('/') && !imgPath.includes('ik.imagekit.io') && !imgPath.startsWith('data:')) {
      imagePaths.add(imgPath);
    }
  }
  
  // Pattern 2: 'path/to/image.png' or "path/to/image.png" in object mappings
  const stringPattern = /['"]([^'"]*\.(png|jpg|jpeg|webp|svg|gif|avif))['"]/gi;
  while ((match = stringPattern.exec(content)) !== null) {
    const imgPath = match[1];
    if (imgPath.startsWith('/') && !imgPath.includes('ik.imagekit.io') && !imgPath.includes('getImageUrl')) {
      imagePaths.add(imgPath);
    }
  }
  
  // Pattern 3: import statements
  const importPattern = /import\s+.*\s+from\s+["']([^"']*\.(png|jpg|jpeg|webp|svg|gif|avif))["']/gi;
  while ((match = importPattern.exec(content)) !== null) {
    let imgPath = match[1];
    // Convert @/assets/img.png to /img.png
    imgPath = imgPath.replace(/^@\/assets\//, '/').replace(/^@\//, '/');
    if (imgPath.startsWith('/') || imgPath.startsWith('./')) {
      // Normalize relative paths
      if (imgPath.startsWith('./')) {
        imgPath = imgPath.substring(2);
      }
      if (!imgPath.startsWith('/')) {
        imgPath = '/' + imgPath;
      }
      imagePaths.add(imgPath);
    }
  }
  
  // Pattern 4: backgroundImage
  const bgPattern = /backgroundImage\s*:\s*["']([^"']*\.(png|jpg|jpeg|webp|svg|gif|avif))["']/gi;
  while ((match = bgPattern.exec(content)) !== null) {
    const imgPath = match[1];
    if (imgPath.startsWith('/') && !imgPath.includes('ik.imagekit.io')) {
      imagePaths.add(imgPath);
    }
  }
}

function scanDirectory(dir) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      if (!['node_modules', 'dist', '.git', 'build', 'android', 'ios', '.next'].includes(file)) {
        scanDirectory(fullPath);
      }
    } else if (stat.isFile()) {
      if (/\.(ts|tsx|js|jsx)$/.test(file)) {
        try {
          scanFile(fullPath);
        } catch (e) {
          // Skip errors
        }
      }
    }
  });
}

// Scan src directory
const srcDir = path.join(process.cwd(), 'src');
if (fs.existsSync(srcDir)) {
  scanDirectory(srcDir);
}

// Sort and output
const sortedPaths = Array.from(imagePaths).sort();

console.log('📋 Images That Need to Be Uploaded to ImageKit\n');
console.log('='.repeat(60));
console.log(`\nTotal: ${sortedPaths.length} unique image paths\n`);

if (sortedPaths.length > 0) {
  console.log('Image Paths:');
  console.log('-'.repeat(60));
  sortedPaths.forEach(path => {
    console.log(`  ${path}`);
  });
  
  // Group by directory
  const byDir = {};
  sortedPaths.forEach(imgPath => {
    const dir = path.dirname(imgPath);
    if (!byDir[dir]) {
      byDir[dir] = [];
    }
    byDir[dir].push(path.basename(imgPath));
  });
  
  console.log('\n' + '='.repeat(60));
  console.log('\nGrouped by Directory:');
  console.log('-'.repeat(60));
  Object.keys(byDir).sort().forEach(dir => {
    console.log(`\n📁 ${dir === '/' ? 'Root' : dir}:`);
    byDir[dir].forEach(file => {
      console.log(`   - ${file}`);
    });
  });
  
  // Save to file
  const outputFile = path.join(process.cwd(), 'images_to_upload_to_imagekit.txt');
  fs.writeFileSync(outputFile, sortedPaths.join('\n'));
  console.log('\n' + '='.repeat(60));
  console.log(`\n✅ List saved to: ${outputFile}`);
  console.log('\n💡 Next Steps:');
  console.log('  1. Upload these images to ImageKit');
  console.log('  2. Keep the same folder structure (e.g., /foc.png → /foc.png in ImageKit)');
  console.log('  3. Update code to use getImageUrl() instead of direct paths');
} else {
  console.log('✅ All images are already using ImageKit!');
}



