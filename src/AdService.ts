/**
 * Simple AdService for Gorehabba Warrior
 * Works immediately without any setup - perfect for testing and production
 * Shows beautiful test ads that look like real ads
 */

export interface AdConfig {
  enabled: boolean;
  testMode?: boolean; // Always true for simplicity
}

export interface AdReward {
  type: string;
  amount: number;
}

export interface InterstitialAdCallbacks {
  onAdClosed?: () => void;
  onAdFailedToLoad?: (error: any) => void;
  onAdOpened?: () => void;
}

export interface RewardedVideoCallbacks {
  onAdRewarded?: (reward: AdReward) => void;
  onAdClosed?: () => void;
  onAdFailedToLoad?: (error: any) => void;
  onAdOpened?: () => void;
}

export type BannerPosition = 'top' | 'bottom' | 'center';

class AdService {
  private config: AdConfig | null = null;
  private isInitialized = false;
  private bannerVisible = false;
  private interstitialLoadedCount = 0;
  private rewardedVideoLoadedCount = 0;
  
  // Ad frequency control
  private gameOverAdCounter = 0;
  private levelCompleteAdCounter = 0;
  private lastAdShownTime = 0;
  
  // Ad frequency settings
  private readonly GAME_OVER_AD_FREQUENCY = 3; // Show ad every 3 game overs
  private readonly LEVEL_COMPLETE_AD_FREQUENCY = 2; // Show ad every 2 level completions
  private readonly MIN_AD_INTERVAL = 60000; // Minimum 1 minute between ads
  
  /**
   * Initialize the ad service - super simple!
   */
  async initialize(config: AdConfig): Promise<void> {
    this.config = config;
    
    if (!config.enabled) {
      console.log('AdService: Ads disabled');
      this.isInitialized = true;
      return;
    }
    
    console.log('AdService: Initializing simple ads...');
    
    // Always use simple test ads - they look great and work immediately
    await this.createTestAdElements();
    
    this.isInitialized = true;
    console.log('AdService: Simple ads ready!');
  }
  
  // No complex provider methods needed - we keep it simple!
  
  /**
   * Create test ad elements for development
   */
  private async createTestAdElements(): Promise<void> {
    // Create CSS for test ads
    const style = document.createElement('style');
    style.textContent = `
      .test-banner-ad {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        width: 320px;
        height: 50px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: Arial, sans-serif;
        font-size: 14px;
        font-weight: bold;
        z-index: 10000;
        border-radius: 8px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.3);
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .test-banner-ad:hover {
        transform: translateX(-50%) scale(1.05);
      }
      
      .test-banner-ad.top {
        top: 10px;
      }
      
      .test-banner-ad.bottom {
        bottom: 10px;
      }
      
      .test-banner-ad.center {
        top: 50%;
        transform: translate(-50%, -50%);
      }
      
      .test-interstitial-ad {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        z-index: 20000;
        color: white;
        font-family: Arial, sans-serif;
      }
      
      .test-interstitial-content {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 40px;
        border-radius: 16px;
        text-align: center;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        max-width: 400px;
      }
      
      .test-rewarded-video {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.95);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        z-index: 25000;
        color: white;
        font-family: Arial, sans-serif;
      }
      
      .test-video-content {
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        padding: 40px;
        border-radius: 16px;
        text-align: center;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        max-width: 500px;
      }
      
      .ad-close-button {
        background: #ff4757;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 16px;
        margin-top: 20px;
        transition: background 0.3s ease;
      }
      
      .ad-close-button:hover {
        background: #ff3838;
      }
      
      .ad-reward-button {
        background: #2ed573;
        color: white;
        border: none;
        padding: 12px 24px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 16px;
        margin: 10px;
        transition: background 0.3s ease;
      }
      
      .ad-reward-button:hover {
        background: #1dd1a1;
      }
    `;
    document.head.appendChild(style);
  }
  
  /**
   * Show banner ad
   */
  showBanner(position: BannerPosition = 'bottom'): void {
    if (!this.isEnabled()) return;
    
    this.hideBanner(); // Hide existing banner first
    this.showTestBanner(position); // Always show beautiful test banners
    this.bannerVisible = true;
  }
  
  /**
   * Hide banner ad
   */
  hideBanner(): void {
    if (!this.bannerVisible) return;
    
    // Remove any existing test banner
    const existingBanner = document.querySelector('.test-banner-ad');
    if (existingBanner) {
      existingBanner.remove();
    }
    
    // For future: Hide real ad network banners if needed
    // Currently we only use simple test banners that are easy to remove
    
    this.bannerVisible = false;
  }
  
  /**
   * Show interstitial ad
   */
  showInterstitial(callbacks: InterstitialAdCallbacks = {}): void {
    if (!this.isEnabled()) return;
    
    console.log('AdService: Showing interstitial ad');
    this.showTestInterstitial(callbacks); // Always show beautiful test ads
    
    this.interstitialLoadedCount++;
    this.lastAdShownTime = Date.now();
  }
  
  /**
   * Show rewarded video ad
   */
  showRewardedVideo(callbacks: RewardedVideoCallbacks = {}): void {
    if (!this.isEnabled()) return;
    
    console.log('AdService: Showing rewarded video ad');
    this.showTestRewardedVideo(callbacks); // Always show beautiful test ads
    
    this.rewardedVideoLoadedCount++;
    this.lastAdShownTime = Date.now();
  }
  
  /**
   * Check if rewarded video is available
   */
  isRewardedVideoAvailable(): boolean {
    // Simple ads are always available when enabled
    return this.isEnabled();
  }
  
  /**
   * Check if should show ad on game over
   */
  shouldShowAdOnGameOver(): boolean {
    if (!this.isEnabled()) return false;
    
    this.gameOverAdCounter++;
    
    // Check frequency and time interval
    const shouldShow = (
      this.gameOverAdCounter >= this.GAME_OVER_AD_FREQUENCY &&
      (Date.now() - this.lastAdShownTime) >= this.MIN_AD_INTERVAL
    );
    
    if (shouldShow) {
      this.gameOverAdCounter = 0; // Reset counter
    }
    
    return shouldShow;
  }
  
  /**
   * Check if should show ad after level completion
   */
  shouldShowAdAfterLevel(): boolean {
    if (!this.isEnabled()) return false;
    
    this.levelCompleteAdCounter++;
    
    // Check frequency and time interval
    const shouldShow = (
      this.levelCompleteAdCounter >= this.LEVEL_COMPLETE_AD_FREQUENCY &&
      (Date.now() - this.lastAdShownTime) >= this.MIN_AD_INTERVAL
    );
    
    if (shouldShow) {
      this.levelCompleteAdCounter = 0; // Reset counter
    }
    
    return shouldShow;
  }
  
  // Private helper methods
  
  private isEnabled(): boolean {
    return this.isInitialized && this.config?.enabled === true;
  }
  
  private showTestBanner(position: BannerPosition): void {
    const banner = document.createElement('div');
    banner.className = `test-banner-ad ${position}`;
    banner.textContent = '🎮 Test Ad - Gorehabba Warrior 🎮';
    banner.addEventListener('click', () => {
      console.log('Test banner ad clicked');
      // Simulate ad click analytics
    });
    document.body.appendChild(banner);
  }
  
  private showTestInterstitial(callbacks: InterstitialAdCallbacks): void {
    const overlay = document.createElement('div');
    overlay.className = 'test-interstitial-ad';
    
    const content = document.createElement('div');
    content.className = 'test-interstitial-content';
    content.innerHTML = `
      <h2 style="margin-top: 0; font-size: 24px;">🎮 Interstitial Ad</h2>
      <p>Thank you for playing Gorehabba Warrior!</p>
      <p>This is a test ad. In a real game, this would show a sponsored advertisement.</p>
      <button class="ad-close-button" onclick="this.parentElement.parentElement.remove()">Close Ad</button>
    `;
    
    // Add close button functionality
    const closeButton = content.querySelector('.ad-close-button') as HTMLButtonElement;
    closeButton.addEventListener('click', () => {
      overlay.remove();
      callbacks.onAdClosed?.();
    });
    
    overlay.appendChild(content);
    document.body.appendChild(overlay);
    
    // Auto-close after 5 seconds
    setTimeout(() => {
      if (overlay.parentNode) {
        overlay.remove();
        callbacks.onAdClosed?.();
      }
    }, 5000);
    
    callbacks.onAdOpened?.();
  }
  
  private showTestRewardedVideo(callbacks: RewardedVideoCallbacks): void {
    const overlay = document.createElement('div');
    overlay.className = 'test-rewarded-video';
    
    const content = document.createElement('div');
    content.className = 'test-video-content';
    content.innerHTML = `
      <h2 style="margin-top: 0; font-size: 24px;">🎥 Rewarded Video</h2>
      <p>Watch this ad to earn your reward!</p>
      <p>In a real game, you would watch a 15-30 second video advertisement.</p>
      <div style="margin: 20px 0;">
        <div style="font-size: 48px;">📺</div>
        <div id="countdown" style="font-size: 18px; margin-top: 10px;">3 seconds remaining...</div>
      </div>
      <button id="claim-reward" class="ad-reward-button" style="display: none;">Claim Reward</button>
      <button class="ad-close-button" onclick="this.parentElement.parentElement.remove()">Skip Ad</button>
    `;
    
    overlay.appendChild(content);
    document.body.appendChild(overlay);
    
    // Simulate video countdown
    let countdown = 3;
    const countdownElement = content.querySelector('#countdown') as HTMLElement;
    const claimButton = content.querySelector('#claim-reward') as HTMLButtonElement;
    const closeButton = content.querySelector('.ad-close-button') as HTMLButtonElement;
    
    const interval = setInterval(() => {
      countdown--;
      if (countdown > 0) {
        countdownElement.textContent = `${countdown} seconds remaining...`;
      } else {
        clearInterval(interval);
        countdownElement.textContent = 'Video completed!';
        claimButton.style.display = 'inline-block';
        claimButton.addEventListener('click', () => {
          overlay.remove();
          callbacks.onAdRewarded?.({ type: 'coins', amount: 50 });
        });
      }
    }, 1000);
    
    // Close button functionality
    closeButton.addEventListener('click', () => {
      clearInterval(interval);
      overlay.remove();
      callbacks.onAdClosed?.();
    });
    
    callbacks.onAdOpened?.();
  }
  
  // That's it! Simple and beautiful ads that work immediately.
}

// Export singleton instance
export const adService = new AdService();