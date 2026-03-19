#!/bin/bash
# Install react-image-crop package

cd /Users/pv/MUJFOODCLUB
echo "Installing react-image-crop..."
npm install react-image-crop@11.0.5 --save

if [ -d "node_modules/react-image-crop" ]; then
    echo "✓ Successfully installed react-image-crop"
    echo "Please restart your dev server (npm run dev)"
else
    echo "✗ Installation failed. Please run: npm install"
fi



