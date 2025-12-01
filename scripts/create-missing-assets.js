#!/usr/bin/env node

/**
 * Missing Assets Generator
 * Creates placeholder assets for downloads that failed due to 403 errors or other issues
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// List of commonly missing assets (403 errors)
const MISSING_ASSETS = [
  // Backgrounds
  { key: 'royal_palace_background', path: 'images/backgrounds/royal_palace_background.png', type: 'background' },
  { key: 'mountain_fortress_background', path: 'images/backgrounds/mountain_fortress_background.png', type: 'background' },
  
  // Royal decorations
  { key: 'royal_banners_variant_1', path: 'images/decorations/royal_banners_variant_1.png', type: 'decoration' },
  { key: 'royal_banners_variant_2', path: 'images/decorations/royal_banners_variant_2.png', type: 'decoration' },
  { key: 'golden_vases_variant_1', path: 'images/decorations/golden_vases_variant_1.png', type: 'decoration' },
  { key: 'golden_vases_variant_2', path: 'images/decorations/golden_vases_variant_2.png', type: 'decoration' },
  { key: 'marble_pillars_variant_1', path: 'images/decorations/marble_pillars_variant_1.png', type: 'decoration' },
  { key: 'marble_pillars_variant_2', path: 'images/decorations/marble_pillars_variant_2.png', type: 'decoration' },
  { key: 'royal_tapestries_variant_1', path: 'images/decorations/royal_tapestries_variant_1.png', type: 'decoration' },
  { key: 'royal_tapestries_variant_2', path: 'images/decorations/royal_tapestries_variant_2.png', type: 'decoration' },
  { key: 'golden_chandeliers_variant_1', path: 'images/decorations/golden_chandeliers_variant_1.png', type: 'decoration' },
  { key: 'golden_chandeliers_variant_2', path: 'images/decorations/golden_chandeliers_variant_2.png', type: 'decoration' },
  { key: 'marble_statues_variant_1', path: 'images/decorations/marble_statues_variant_1.png', type: 'decoration' },
  { key: 'marble_statues_variant_2', path: 'images/decorations/marble_statues_variant_2.png', type: 'decoration' },
];

// SVG templates for different asset types
const SVG_TEMPLATES = {
  background: (name, width = 1152, height = 768) => `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#87CEEB;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#4169E1;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bgGrad)"/>
  <text x="50%" y="50%" text-anchor="middle" font-family="Arial" font-size="32" fill="white" opacity="0.8">${name}</text>
  <text x="50%" y="60%" text-anchor="middle" font-family="Arial" font-size="16" fill="white" opacity="0.6">Placeholder Background</text>
</svg>`,
  
  decoration: (name, width = 128, height = 128) => `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="decGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FFD700;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#FFA500;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#decGrad)" stroke="#8B4513" stroke-width="4" rx="8"/>
  <text x="50%" y="40%" text-anchor="middle" font-family="Arial" font-size="10" fill="#8B4513" font-weight="bold">${name.slice(0, 12)}</text>
  <text x="50%" y="55%" text-anchor="middle" font-family="Arial" font-size="8" fill="#8B4513">Placeholder</text>
  <text x="50%" y="70%" text-anchor="middle" font-family="Arial" font-size="8" fill="#8B4513">Decoration</text>
</svg>`
};

function createPlaceholderAsset(asset) {
  const fullPath = path.join(__dirname, '..', 'public', 'assets', asset.path);
  
  // Check if file already exists
  if (fs.existsSync(fullPath)) {
    console.log(`⚠️  Skipped: ${asset.key} (already exists)`);
    return false;
  }
  
  // Create directory if it doesn't exist
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  // Generate SVG content
  const svgContent = SVG_TEMPLATES[asset.type](asset.key);
  
  // Create a simple SVG file as placeholder
  try {
    fs.writeFileSync(fullPath.replace('.png', '.svg'), svgContent);
    console.log(`✓ Created placeholder: ${asset.key}.svg`);
    return true;
  } catch (error) {
    console.log(`✗ Failed to create ${asset.key}: ${error.message}`);
    return false;
  }
}

async function createMissingAssets() {
  console.log('🎨 Creating Placeholder Assets for Missing Downloads...');
  console.log('=====================================================');
  
  let created = 0;
  let skipped = 0;
  
  for (const asset of MISSING_ASSETS) {
    if (createPlaceholderAsset(asset)) {
      created++;
    } else {
      skipped++;
    }
  }
  
  console.log(`\n📊 Summary:`);
  console.log(`Created: ${created} placeholder assets`);
  console.log(`Skipped: ${skipped} existing assets`);
  
  if (created > 0) {
    console.log(`\n💡 Next steps:`);
    console.log(`1. SVG placeholders created in appropriate directories`);
    console.log(`2. You can replace these with actual assets later`);
    console.log(`3. The game will work with these placeholders`);
    console.log(`4. Consider updating asset-pack.json to use .svg extensions for placeholders`);
  }
  
  console.log(`\n✅ Placeholder asset creation complete!`);
}

// Run the script
createMissingAssets().catch(error => {
  console.error('❌ Failed to create placeholder assets:', error);
  process.exit(1);
});