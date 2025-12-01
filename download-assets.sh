#!/bin/bash

# Asset Download Script for Gorehabba Warrior
# Downloads all external CDN assets and makes the game independent of external files

echo "🎮 Gorehabba Warrior - Asset Localization Script"
echo "================================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

echo "✓ Node.js detected"

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Please run this script from the project root directory (where package.json is located)"
    exit 1
fi

echo "✓ Project directory confirmed"

# Run the download script
echo ""
echo "🚀 Starting asset download process..."
echo "This may take several minutes depending on your internet connection."
echo ""

npm run localize-assets

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 Success! All assets have been localized."
    echo ""
    echo "Your game is now independent of external CDN services and will work:"
    echo "  ✓ Offline"
    echo "  ✓ Without internet connection" 
    echo "  ✓ Faster loading (no network requests)"
    echo "  ✓ More reliable (no CDN dependencies)"
    echo ""
    echo "You can now run your game with: npm run dev"
else
    echo ""
    echo "❌ Asset download failed. Please check the error messages above."
    echo "You may need to run the script again or check your internet connection."
fi