import Phaser from 'phaser';
import * as utils from '../utils';
import { adService } from '../AdService';

export class GameOverUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private isRestarting: boolean;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({
      key: "GameOverUIScene",
    });
    this.currentLevelKey = null;
    this.isRestarting = false;
    this.uiContainer = null;
  }

  init(data: { currentLevelKey?: string }) {
    // Receive data from level scene
    this.currentLevelKey = data.currentLevelKey || "Level1Scene";
    // Reset restart flag
    this.isRestarting = false;
  }

  create(): void {
    // Play game over sound
    this.sound.play("game_over", { volume: 0.4 });
    
    // Create DOM UI
    this.createDOMUI();
    // Setup input controls
    this.setupInputs();
    // Setup ads
    this.setupAds();
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="game-over-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro flex flex-col justify-center items-center" style="background-color: rgba(51, 0, 0, 0.8);">
        <!-- Main Content Container -->
        <div class="flex flex-col items-center justify-center gap-16 p-8 text-center pointer-events-auto">
          
          <!-- Game Over Title -->
          <div id="game-over-title" class="text-red-500 font-bold pointer-events-none" style="
            font-size: clamp(56px, 8rem, 80px);
            text-shadow: 4px 4px 0px #000000;
            animation: dangerBlink 0.5s ease-in-out infinite alternate;
          ">GAME OVER</div>

          <!-- Failure Text -->
          <div id="failure-text" class="text-white font-bold pointer-events-none" style="
            font-size: clamp(24px, 3rem, 36px);
            text-shadow: 2px 2px 0px #000000;
            line-height: 1.4;
          ">Better luck next time!</div>

          <!-- Control Instructions -->
          <div class="flex flex-col items-center gap-4">
            <div id="revive-button" class="game-pixel-container-clickable-green-500 px-6 py-3 text-white font-bold pointer-events-auto cursor-pointer transition-transform hover:scale-105" style="
              font-size: clamp(18px, 2rem, 24px);
              text-shadow: 2px 2px 0px #000000;
              display: none;
            ">🎥 WATCH AD TO REVIVE</div>
            
            <div id="press-enter-text" class="text-yellow-400 font-bold pointer-events-none animate-pulse" style="
              font-size: clamp(24px, 3rem, 36px);
              text-shadow: 3px 3px 0px #000000;
              animation: blink 0.8s ease-in-out infinite alternate;
            ">PRESS ENTER TO RESTART</div>
            <div id="press-space-text" class="text-blue-400 font-bold pointer-events-none" style="
              font-size: clamp(18px, 2rem, 24px);
              text-shadow: 2px 2px 0px #000000;
            ">SPACE - RETURN TO STAGE SELECT</div>
          </div>

        </div>

        <!-- Custom Animations -->
        <style>
          @keyframes dangerBlink {
            from { 
              opacity: 0.5; 
              filter: brightness(1);
            }
            to { 
              opacity: 1; 
              filter: brightness(1.2);
            }
          }
          
          @keyframes blink {
            from { opacity: 0.3; }
            to { opacity: 1; }
          }
        </style>
      </div>
    `;

    // Add DOM element to scene
    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  setupInputs(): void {
    // Clear previous event listeners
    this.input.off('pointerdown');
    
    // Create keyboard input
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Listen for mouse click events
    this.input.on('pointerdown', () => {
      this.sound.play("ui_select", { volume: 0.3 });
      this.restartGame();
    });

    // Listen for key events
    this.enterKey.on('down', () => {
      this.sound.play("ui_select", { volume: 0.3 });
      this.restartGame();
    });
    this.spaceKey.on('down', () => {
      this.sound.play("ui_select", { volume: 0.3 });
      this.goToStageSelect();
    });
  }

  restartGame(): void {
    // Prevent multiple triggers
    if (this.isRestarting) return;
    this.isRestarting = true;

    console.log(`Restarting current level: ${this.currentLevelKey}`);

    // Stop all audio from current level
    const currentScene = this.scene.get(this.currentLevelKey!) as any;
    if (currentScene) {
      // Stop background music
      if (currentScene.backgroundMusic) {
        currentScene.backgroundMusic.stop();
      }
      
      // Stop boss music if it exists
      if (currentScene.bossMusic) {
        currentScene.bossMusic.stop();
      }
      
      // Stop factory ambience if it exists
      if (currentScene.factoryAmbienceSound) {
        currentScene.factoryAmbienceSound.stop();
      }
      
      // Stop all other sounds in the scene
      if (currentScene.sound && currentScene.sound.stopAll) {
        currentScene.sound.stopAll();
      }
    }

    // Clear event listeners
    this.input.off('pointerdown');
    if (this.enterKey) {
      this.enterKey.off('down');
    }
    if (this.spaceKey) {
      this.spaceKey.off('down');
    }

    // Stop all game-related scenes
    this.scene.stop("UIScene");
    this.scene.stop(this.currentLevelKey!);
    
    // Restart current level
    this.scene.start(this.currentLevelKey!);
  }

  goToStageSelect(): void {
    // Prevent multiple triggers
    if (this.isRestarting) return;
    this.isRestarting = true;

    console.log("Going to stage select from game over screen");

    // Stop all audio from current level
    const currentScene = this.scene.get(this.currentLevelKey!) as any;
    if (currentScene) {
      // Stop background music
      if (currentScene.backgroundMusic) {
        currentScene.backgroundMusic.stop();
      }
      
      // Stop boss music if it exists
      if (currentScene.bossMusic) {
        currentScene.bossMusic.stop();
      }
      
      // Stop factory ambience if it exists
      if (currentScene.factoryAmbienceSound) {
        currentScene.factoryAmbienceSound.stop();
      }
      
      // Stop all other sounds in the scene
      if (currentScene.sound && currentScene.sound.stopAll) {
        currentScene.sound.stopAll();
      }
    }

    // Clear event listeners
    this.input.off('pointerdown');
    if (this.enterKey) {
      this.enterKey.off('down');
    }
    if (this.spaceKey) {
      this.spaceKey.off('down');
    }

    // Stop ALL currently active scenes to ensure clean transition
    const sceneKeys = Object.keys(this.scene.manager.keys);
    for (let key of sceneKeys) {
      if (key !== "StageSelectScene" && this.scene.isActive(key)) {
        console.log(`Stopping scene: ${key}`);
        this.scene.stop(key);
      }
    }

    // Also stop boss scenes that might be running
    const bossScenes = ["VillageBossScene", "TempleBossScene", "RoyalBossScene", "MountainBossScene"];
    bossScenes.forEach(bossSceneKey => {
      if (this.scene.isActive(bossSceneKey)) {
        console.log(`Stopping boss scene: ${bossSceneKey}`);
        this.scene.stop(bossSceneKey);
      }
    });
    
    // Go to stage select
    this.scene.start("StageSelectScene");
  }

  setupAds(): void {
    // Show interstitial ad on game over (sometimes)
    if (adService.shouldShowAdOnGameOver()) {
      adService.showInterstitial({
        onAdClosed: () => {
          console.log('Game over interstitial ad closed');
        }
      });
    }

    // Setup rewarded video for revive
    if (adService.isRewardedVideoAvailable()) {
      const reviveButton = document.getElementById('revive-button');
      if (reviveButton) {
        reviveButton.style.display = 'block';
        reviveButton.addEventListener('click', () => {
          this.watchAdToRevive();
        });
      }
    }

    // Show banner ad
    adService.showBanner('bottom');
  }

  watchAdToRevive(): void {
    adService.showRewardedVideo({
      onAdRewarded: (reward) => {
        console.log('Player earned revive reward:', reward);
        this.revivePlayer();
      },
      onAdClosed: () => {
        console.log('Rewarded video closed');
      },
      onAdFailedToLoad: (error) => {
        console.log('Failed to load rewarded video:', error);
        // Fallback: just restart the game
        this.restartGame();
      }
    });
  }

  revivePlayer(): void {
    // Prevent multiple triggers
    if (this.isRestarting) return;
    this.isRestarting = true;

    console.log('Reviving player with full health');

    // Stop current level's background music
    const currentScene = this.scene.get(this.currentLevelKey!) as any;
    if (currentScene && currentScene.backgroundMusic) {
      currentScene.backgroundMusic.stop();
    }

    // Hide banner ad
    adService.hideBanner();

    // Clear event listeners
    this.input.off('pointerdown');
    if (this.enterKey) {
      this.enterKey.off('down');
    }
    if (this.spaceKey) {
      this.spaceKey.off('down');
    }

    // Stop all game-related scenes
    this.scene.stop("UIScene");
    this.scene.stop(this.currentLevelKey!);
    
    // Restart current level with full health
    this.scene.start(this.currentLevelKey!, { 
      playerRevived: true, 
      playerHealth: 100 // Full health revive
    });
  }

  update(): void {
    // Game Over UI scene doesn't need special update logic
  }
}