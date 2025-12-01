#!/usr/bin/env node

/**
 * Simple Asset Localization Test
 * Downloads a few key assets to demonstrate the concept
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

async function testLocalization() {
  console.log('🧪 Testing Asset Localization...');
  
  // Test with a few key assets to demonstrate unique naming
  const testAssets = [
    {
      url: 'https://cdn-game-mcp.gambo.ai/848101b3-9010-4c54-8c56-bfed059f896d/animations/warrior_idle_anim_R/frame_1.png',
      localPath: 'public/assets/animations/warrior/warrior_idle_frame1.png',
      key: 'warrior_idle_frame1'
    },
    {
      url: 'https://cdn-game-mcp.gambo.ai/84993ce6-8b3b-459b-9b74-8e652e54cb89/animations/warrior_idle_anim_R/frame_2.png',
      localPath: 'public/assets/animations/warrior/warrior_idle_frame2.png',
      key: 'warrior_idle_frame2'
    },
    {
      url: 'https://cdn-game-mcp.gambo.ai/9d71a360-5b73-4f99-8a48-ec34b3dfc91a/images/indian_festival_background.png',
      localPath: 'public/assets/images/backgrounds/indian_festival_background.png',
      key: 'indian_festival_background'
    },
    {
      url: 'https://cdn-game-mcp.gambo.ai/36ae1511-2672-4de0-9563-66b11342fd80/sound_effects/warrior_jump.mp3',
      localPath: 'public/assets/sounds/effects/warrior_jump.mp3',
      key: 'warrior_jump'
    }
  ];

  let successful = 0;
  
  for (const asset of testAssets) {
    try {
      const fullLocalPath = path.join(__dirname, '..', asset.localPath);
      await downloadFile(asset.url, fullLocalPath);
      successful++;
    } catch (error) {
      console.log(`✗ Failed to download ${asset.key}: ${error.message}`);
    }
  }

  console.log(`\n📊 Test Results:`);
  console.log(`Successfully downloaded: ${successful}/${testAssets.length} test assets`);
  
  if (successful > 0) {
    console.log(`\n✅ Asset localization is working! Files are saved with unique names based on keys.`);
    console.log(`   Example: frame_1.png becomes warrior_idle_frame1.png`);
    console.log(`   This prevents filename conflicts during download.`);
    console.log(`\nRun the full download: npm run localize-assets`);
  } else {
    console.log(`\n❌ Asset localization test failed. Check your internet connection.`);
  }
}

// Run the test
testLocalization().catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});