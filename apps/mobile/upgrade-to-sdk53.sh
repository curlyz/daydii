#!/bin/bash

echo "🚀 Upgrading to Expo SDK 53..."
echo "================================="

# Clean up old builds
echo "🧹 Cleaning up old builds..."
rm -rf ios/
rm -rf node_modules/
rm -rf ios/Pods/
rm -f ios/Podfile.lock

# Update to SDK 53
echo "📦 Updating to Expo SDK 53..."
npm install expo@~53.0.20

# Fix all dependencies
echo "🔧 Fixing package compatibility..."
npx expo install --fix

# Install dependencies
echo "📥 Installing dependencies..."
npm install

echo "✅ SDK 53 upgrade complete!"
echo ""
echo "Next steps:"
echo "1. Verify Xcode 16 is installed"
echo "2. Run: npx expo run:ios"
echo "3. Test the app"