#!/usr/bin/env node

/**
 * Asset Download Script
 * Downloads all external CDN assets and updates asset-pack.json to use local paths
 */

import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { parse as parseUrl } from 'url';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Asset type mappings to local directory structure
const ASSET_MAPPINGS = {
  // Animation frames
  'warrior_animations': 'animations/warrior',
  'enemy_animations': 'animations/enemies',
  'dung_maharaja_boss_animations': 'animations/bosses',
  'temple_guardian_boss_animations': 'animations/bosses',
  'royal_emperor_boss_animations': 'animations/bosses',
  'mountain_lord_boss_animations': 'animations/bosses',
  'doctor_dung_boss_animations': 'animations/bosses',
  'new_enemy_animations': 'animations/enemies',
  
  // Static images
  'backgrounds': 'images/backgrounds',
  'ui_images': 'images/ui',
  'decorations': 'images/decorations',
  'projectiles': 'images/effects',
  'projectiles_and_effects': 'images/effects',
  'special_effects': 'images/effects',
  'vfx_animations': 'images/effects',
  'characters': 'images/characters',
  'powerups': 'images/powerups',
  'boss_portraits': 'images/ui',
  'doctor_dung_boss': 'images/bosses',
  
  // Tilesets and tilemaps
  'tilesets': 'tilesets',
  'tilemaps': 'tilemaps',
  
  // Audio
  'sound_effects': 'sounds/effects',
  'background_musics': 'sounds/music'
};

function downloadFile(fileUrl, localPath) {
  return new Promise((resolve, reject) => {
    // Create directory if it doesn't exist
    const dir = path.dirname(localPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const parsedUrl = parseUrl(fileUrl);
    const protocol = parsedUrl.protocol === 'https:' ? https : http;

    const file = fs.createWriteStream(localPath);
    
    const request = protocol.get(fileUrl, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
        return;
      }

      response.pipe(file);

      file.on('finish', () => {
        file.close();
        console.log(`✓ Downloaded: ${path.basename(localPath)}`);
        resolve();
      });
    });

    request.on('error', (error) => {
      fs.unlink(localPath, () => {}); // Delete the file on error
      reject(error);
    });

    file.on('error', (error) => {
      fs.unlink(localPath, () => {}); // Delete the file on error
      reject(error);
    });
  });
}

function getUniqueFilename(fileUrl, key = null) {
  // Always use the key as the primary filename to avoid conflicts
  if (key) {
    // Determine extension based on URL content or file type
    let ext = '';
    
    if (fileUrl.includes('sound_effects') || fileUrl.includes('music')) {
      ext = fileUrl.includes('.mp3') ? '.mp3' : '.wav';
    } else if (fileUrl.includes('animations') || fileUrl.includes('images')) {
      ext = '.png';
    } else if (fileUrl.includes('tile_maps')) {
      ext = '.json';
    } else {
      // Try to extract extension from URL
      const parsedUrl = parseUrl(fileUrl);
      const urlPath = parsedUrl.pathname || '';
      const urlExt = path.extname(urlPath);
      ext = urlExt || '.png'; // Default to .png for images
    }
    
    return `${key}${ext}`;
  }
  
  // Fallback: use original filename from URL
  const parsedUrl = parseUrl(fileUrl);
  let filename = path.basename(parsedUrl.pathname);
  
  if (!filename || filename === '/') {
    filename = 'unknown_file.png';
  }
  
  return filename;
}

async function processAssetPack() {
  console.log('🚀 Starting asset download process...');
  
  // Load current asset-pack.json
  const assetPackPath = path.join(__dirname, '..', 'public', 'assets', 'asset-pack.json');
  const assetPack = JSON.parse(fs.readFileSync(assetPackPath, 'utf8'));
  
  const updatedAssetPack = {};
  let totalDownloads = 0;
  let successfulDownloads = 0;
  const failedDownloads = [];

  for (const [sectionName, sectionData] of Object.entries(assetPack)) {
    if (sectionName === 'meta') {
      updatedAssetPack[sectionName] = sectionData;
      continue;
    }

    console.log(`\n📁 Processing section: ${sectionName}`);

    if (!sectionData.files) {
      updatedAssetPack[sectionName] = sectionData;
      continue;
    }

    const updatedFiles = [];

    for (const fileInfo of sectionData.files) {
      if (!fileInfo.url) {
        updatedFiles.push(fileInfo);
        continue;
      }

      const fileUrl = fileInfo.url;

      // Skip if already local path
      if (!fileUrl.startsWith('http')) {
        updatedFiles.push(fileInfo);
        continue;
      }

      totalDownloads++;

      // Determine local directory based on section name
      const localDir = ASSET_MAPPINGS[sectionName] || 'images/misc';

      // Get filename - use key to ensure uniqueness
      const filename = getUniqueFilename(fileUrl, fileInfo.key);

      // Create local path
      const localPath = path.join(__dirname, '..', 'public', 'assets', localDir, filename);
      const relativePath = `assets/${localDir}/${filename}`;

      // Download file
      try {
        await downloadFile(fileUrl, localPath);
        successfulDownloads++;
        
        // Update file info to use local path
        const updatedFileInfo = { ...fileInfo };
        updatedFileInfo.url = relativePath;
        updatedFiles.push(updatedFileInfo);
      } catch (error) {
        console.log(`✗ Failed to download ${filename}: ${error.message}`);
        failedDownloads.push({ url: fileUrl, filename, error: error.message });
        
        // Keep original if download failed
        updatedFiles.push(fileInfo);
      }

      // Add small delay to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Update section with new file paths
    updatedAssetPack[sectionName] = {
      ...sectionData,
      files: updatedFiles
    };
  }

  // Write updated asset-pack.json
  fs.writeFileSync(assetPackPath, JSON.stringify(updatedAssetPack, null, 2));

  console.log(`\n📊 Download Summary:`);
  console.log(`Total files processed: ${totalDownloads}`);
  console.log(`Successfully downloaded: ${successfulDownloads}`);
  console.log(`Failed downloads: ${failedDownloads.length}`);
  
  if (failedDownloads.length > 0) {
    console.log(`\n❌ Failed Downloads:`);
    failedDownloads.forEach(failed => {
      console.log(`  - ${failed.filename}: ${failed.error}`);
    });
    
    console.log(`\n💡 Solutions for failed downloads:`);
    console.log(`1. These assets have restricted access (403 Forbidden)`);
    console.log(`2. The game will fall back to CDN URLs for these assets`);
    console.log(`3. Consider creating replacement assets if needed`);
    console.log(`4. Run 'npm run create-missing-assets' to generate placeholders`);
  }

  console.log(`\n✅ Updated asset-pack.json with local paths`);
  console.log(`\n🎉 Asset localization complete!`);
}

// Run the script when executed directly
processAssetPack().catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});

export { processAssetPack };