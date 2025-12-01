@echo off

REM Asset Download Script for Gorehabba Warrior
REM Downloads all external CDN assets and makes the game independent of external files

echo 🎮 Gorehabba Warrior - Asset Localization Script
echo ================================================

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    echo    Visit: https://nodejs.org/
    pause
    exit /b 1
)

echo ✓ Node.js detected

REM Check if we're in the right directory
if not exist "package.json" (
    echo ❌ Please run this script from the project root directory (where package.json is located)
    pause
    exit /b 1
)

echo ✓ Project directory confirmed

REM Run the download script
echo.
echo 🚀 Starting asset download process...
echo This may take several minutes depending on your internet connection.
echo.

npm run localize-assets

if errorlevel 1 (
    echo.
    echo ❌ Asset download failed. Please check the error messages above.
    echo You may need to run the script again or check your internet connection.
    pause
    exit /b 1
) else (
    echo.
    echo 🎉 Success! All assets have been localized.
    echo.
    echo Your game is now independent of external CDN services and will work:
    echo   ✓ Offline
    echo   ✓ Without internet connection
    echo   ✓ Faster loading (no network requests)
    echo   ✓ More reliable (no CDN dependencies)
    echo.
    echo You can now run your game with: npm run dev
    pause
)