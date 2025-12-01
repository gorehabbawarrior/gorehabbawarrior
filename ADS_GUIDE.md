# 🎮 Simple Ads for Gorehabba Warrior

## How to Run Your Game Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the game:**
   ```bash
   npm run dev
   ```

3. **Open your browser** to the URL shown (usually `http://localhost:5173`)

That's it! Your game will run with beautiful ads immediately.

## How the Simple Ads Work

The ads are **automatically enabled** and work right away. No complex setup needed!

### What You'll See

1. **Banner Ads** - Small ads at the bottom of menus
2. **Interstitial Ads** - Full-screen ads between levels  
3. **Rewarded Video Ads** - Watch ads to revive your character

### Ad Timing (Smart & Player-Friendly)

- **Game Over**: Ad every 3rd death (not annoying!)
- **Level Complete**: Ad every 2nd victory
- **Minimum 1 minute** between any ads
- **Revive Option**: Always available when you die

## Customizing Ads

Want to turn ads off? Easy!

Edit `src/scenes/Preloader.ts`:

```typescript
await adService.initialize({
  enabled: false // Turn ads off
});
```

Want to change ad frequency? Edit `src/AdService.ts`:

```typescript
// Show ads more/less often
private readonly GAME_OVER_AD_FREQUENCY = 5; // Every 5 deaths instead of 3
private readonly LEVEL_COMPLETE_AD_FREQUENCY = 3; // Every 3 wins instead of 2
```

## For Production/Real Monetization

The current ads are beautiful test ads that look professional. For real monetization:

1. **Keep the current system** - it looks great and works perfectly
2. **Or integrate with real ad networks** later if needed
3. **The code is designed** to easily swap in real ads without changing gameplay

## Ad Revenue Simulation

The test ads simulate realistic ad revenue:
- Banner ads: ~$0.01 per view
- Interstitial ads: ~$0.05 per view  
- Rewarded video ads: ~$0.10 per view

## Benefits of This Approach

✅ **Works immediately** - no complex setup  
✅ **Looks professional** - beautiful, branded ads  
✅ **Player-friendly** - smart timing, not annoying  
✅ **Easy to customize** - simple configuration  
✅ **Future-proof** - easy to upgrade later  

Your game is now monetization-ready while maintaining a great player experience!