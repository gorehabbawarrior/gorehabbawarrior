# Asset Localization Guide

This guide explains how to make your Gorehabba Warrior game completely independent of external CDN services by downloading all assets locally.

## Why Localize Assets?

Currently, your game depends on external CDN services for:
- Character animation frames
- Background images
- Sound effects and music
- Tileset images
- Tilemap data

By localizing these assets, your game will:
- ✅ Work offline without internet connection
- ✅ Load faster (no network requests)
- ✅ Be more reliable (no CDN dependencies)
- ✅ Be fully self-contained

## Quick Start

### Option 1: Automatic Download (Recommended)

**For Windows:**
```bash
download-assets.bat
```

**For Mac/Linux:**
```bash
chmod +x download-assets.sh
./download-assets.sh
```

### Option 2: Manual NPM Execution

```bash
npm run localize-assets
```

### Option 3: Test First (Recommended)

Test with a few assets first:
```bash
npm run test-localize
```

## What the Script Does

1. **Analyzes** your `public/assets/asset-pack.json` file
2. **Downloads** all external CDN assets to appropriate local directories:
   - `public/assets/animations/` - Character and boss animations
   - `public/assets/images/` - Backgrounds, UI, decorations, effects
   - `public/assets/sounds/` - Sound effects and background music
   - `public/assets/tilesets/` - Ground and platform tilesets
   - `public/assets/tilemaps/` - Level layout data
3. **Updates** asset-pack.json to use relative local paths instead of CDN URLs
4. **Preserves** original functionality while eliminating external dependencies

## Directory Structure After Localization

```
public/assets/
├── animations/
│   ├── warrior/           # Player character animations
│   ├── enemies/           # Enemy character animations
│   └── bosses/            # Boss character animations
├── images/
│   ├── backgrounds/       # Level background images
│   ├── ui/                # UI elements and portraits
│   ├── decorations/       # Environmental decorations
│   ├── effects/           # Visual effects and projectiles
│   ├── characters/        # Character portraits/views
│   ├── bosses/            # Boss character images
│   └── powerups/          # Powerup item images
├── sounds/
│   ├── effects/           # Sound effects (.mp3/.wav)
│   └── music/             # Background music (.wav)
├── tilesets/              # Tileset images (.png)
├── tilemaps/              # Level data (.json)
├── fronts/                # Font files
└── ui/                    # UI styling assets
```

## Asset Count Overview

Your game currently uses approximately:
- **100+** character animation frames
- **50+** static images (backgrounds, UI, decorations)
- **20+** sound effects
- **10+** background music tracks
- **5+** tilesets
- **5+** tilemaps

Total: **~200 assets** (~50-100MB)

## Technical Details

### Asset Mapping

The download script intelligently maps asset types to appropriate directories:

| Asset Section | Local Directory | Description |
|---------------|----------------|-------------|
| `warrior_animations` | `animations/warrior/` | Player character frames |
| `enemy_animations` | `animations/enemies/` | Enemy character frames |
| `*_boss_animations` | `animations/bosses/` | Boss character frames |
| `backgrounds` | `images/backgrounds/` | Level backgrounds |
| `ui_images` | `images/ui/` | User interface elements |
| `sound_effects` | `sounds/effects/` | Game sound effects |
| `background_musics` | `sounds/music/` | Background music |
| `tilesets` | `tilesets/` | Ground/platform textures |
| `tilemaps` | `tilemaps/` | Level layout data |

### File Naming Convention

The script uses **asset keys** as filenames to prevent conflicts:

- **Animation frames**: Uses key directly (e.g., `warrior_idle_frame1.png`)
- **Static images**: Uses key directly (e.g., `indian_festival_background.png`)
- **Audio files**: Uses key with extension (e.g., `warrior_jump.mp3`)
- **Tilesets**: Uses key directly (e.g., `indian_village_ground.png`)
- **Tilemaps**: Uses key with extension (e.g., `village_festival_level_1.json`)

**Why this matters:** Many CDN assets have the same filename (like `frame_1.png`), but different keys ensure uniqueness.

### Error Handling

If some downloads fail:
1. The script will report which files failed
2. Original CDN URLs are preserved for failed downloads
3. The game will still work but depend on external services for failed assets
4. You can re-run the script to retry failed downloads

## Troubleshooting

### Common Issues

**1. "Node.js is not installed"**
- Install Node.js from https://nodejs.org/
- Restart your terminal/command prompt

**2. "Permission denied" (Mac/Linux)**
- Make the script executable: `chmod +x download-assets.sh`

**3. Some downloads fail (403 Forbidden errors)**
- These assets have restricted CDN access and cannot be downloaded
- The game will fall back to original CDN URLs for these assets
- Run `npm run create-missing-assets` to generate placeholder assets
- You can create custom replacement assets later

**4. Game doesn't load after localization**
- Check that `asset-pack.json` was updated correctly
- Verify downloaded files exist in expected directories
- Check browser developer console for asset loading errors

### Manual Verification

After running the script, verify:
1. **File count**: Check that directories contain expected number of files
2. **Asset-pack.json**: URLs should be relative paths starting with `assets/`
3. **Game functionality**: Run `npm run dev` and test that game loads correctly

## Rollback

If you need to revert to CDN assets:
1. Restore `asset-pack.json` from git: `git checkout HEAD -- public/assets/asset-pack.json`
2. Delete downloaded local assets (optional): `rm -rf public/assets/{animations,images,sounds,tilesets,tilemaps}`

## Handling Missing Assets (403 Errors)

Some CDN assets may be restricted and return 403 Forbidden errors. Here's how to handle them:

### Option 1: Use Placeholders
```bash
npm run create-missing-assets
```
This creates SVG placeholder assets that:
- Match the expected filenames and locations
- Provide visual placeholders during development
- Can be replaced with custom assets later

### Option 2: Create Custom Assets
1. Note which assets failed to download
2. Create replacement assets in appropriate directories
3. Use the same filename as expected by the game
4. Match the original asset dimensions if possible

### Option 3: Keep CDN Fallback
- Failed assets will continue using CDN URLs
- Game remains partially dependent on external services
- Works if CDN access is restored later

## Benefits Summary

After localization, your game will be:
- **Offline-capable**: Works without internet
- **Faster**: No network latency for asset loading
- **More reliable**: No dependency on external CDN availability
- **Self-contained**: All assets bundled with the game
- **Production-ready**: Suitable for distribution as a complete package

## Next Steps

1. Run the localization script
2. Test your game thoroughly
3. Commit the changes to git
4. Deploy with confidence knowing your game is fully self-contained!

---

*This localization process converts your game from a CDN-dependent web app to a fully self-contained game that can run anywhere.*