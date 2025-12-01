# 🔧 Troubleshooting Guide - Get Your Game Running

I understand the frustration. Let's fix this step by step.

## Pre-Requirements Check

1. **Do you have Node.js installed?**
   - Download from: https://nodejs.org/
   - Version 18 or higher required
   - Check: `node --version` in terminal

2. **Do you have npm working?**
   - Should come with Node.js
   - Check: `npm --version` in terminal

## Step-by-Step Setup (Most Common Issues)

### Option 1: Fresh Clean Install

```bash
# 1. Delete node_modules if it exists
rm -rf node_modules

# 2. Delete package-lock.json if it exists  
rm package-lock.json

# 3. Clear npm cache
npm cache clean --force

# 4. Install dependencies
npm install

# 5. Start the game
npm run dev
```

### Option 2: Use Yarn Instead of npm

Sometimes npm has issues. Try yarn:

```bash
# Install yarn globally
npm install -g yarn

# Install dependencies with yarn
yarn install

# Start with yarn
yarn dev
```

### Option 3: Use Different Node Version

If you have Node version issues:

```bash
# Install nvm (Node Version Manager)
# Windows: download from https://github.com/coreybutler/nvm-windows
# Mac/Linux: curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Install and use Node 18
nvm install 18
nvm use 18

# Try again
npm install
npm run dev
```

## Common Error Solutions

### Error: "Cannot find module 'vite'"
**Solution:**
```bash
npm install vite --save-dev
npm run dev
```

### Error: "EACCES permission denied"
**Solution (don't use sudo with npm):**
```bash
npm config set prefix ~/.npm-global
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
```

### Error: "gyp ERR! stack Error: not found: make"
**Windows Solution:**
```bash
npm install --global windows-build-tools
```

### Error: Port already in use
**Solution:**
```bash
# Kill processes on port 5173
npx kill-port 5173

# Or use different port
npm run dev -- --port 3000
```

### Error: "Cannot resolve dependency"
**Solution:**
```bash
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

## Alternative: Online Development

If local setup keeps failing, try online:

1. **CodeSandbox**: https://codesandbox.io/
2. **StackBlitz**: https://stackblitz.com/
3. **Replit**: https://replit.com/

Upload your project files there and run immediately.

## Nuclear Option: Simplified Project

If nothing works, I can create a minimal version with just HTML/JS that runs by opening index.html in your browser - no build tools needed.

## Get Help

Tell me:
1. **Your operating system** (Windows/Mac/Linux)
2. **Node.js version**: `node --version`
3. **npm version**: `npm --version` 
4. **Exact error message** you're getting

And I'll give you a specific solution for your situation.

## Last Resort

If absolutely nothing works, I can create a version that runs without any installation - just download and open in browser.