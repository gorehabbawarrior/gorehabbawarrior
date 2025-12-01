import Phaser from 'phaser';
import * as utils from '../utils';
import { adService } from '../AdService';

export class GameCompleteUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private isTransitioning: boolean;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({
      key: "GameCompleteUIScene",
    });
    this.currentLevelKey = null;
    this.isTransitioning = false;
    this.uiContainer = null;
  }

  init(data: { currentLevelKey?: string }) {
    // Receive data from level scene
    this.currentLevelKey = data.currentLevelKey || "Level2Scene";
    // Reset transition flag
    this.isTransitioning = false;
  }

  create(): void {
    // Create DOM UI
    this.createDOMUI();
    // Setup input controls
    this.setupInputs();
    // Setup ads
    this.setupAds();
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="game-complete-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro flex flex-col justify-center items-center bg-black bg-opacity-70">
        <!-- Main Content Container -->
        <div class="flex flex-col items-center justify-center gap-16 p-8 text-center pointer-events-auto">
          
          <!-- Game Complete Title -->
          <div id="game-complete-title" class="text-yellow-400 font-bold pointer-events-none animate-pulse" style="
            font-size: clamp(48px, 6rem, 72px);
            text-shadow: 4px 4px 0px #000000;
            animation: glow 1.2s ease-in-out infinite alternate;
          ">GAME COMPLETE!</div>

          <!-- Congratulations Text -->
          <div id="congratulations-text" class="text-white font-bold pointer-events-none" style="
            font-size: clamp(24px, 3rem, 36px);
            text-shadow: 2px 2px 0px #000000;
            line-height: 1.4;
          ">
            Congratulations!<br>
            You are truly a Gorehabba Warrior!
          </div>

          <!-- Control Instructions -->
          <div class="flex flex-col items-center gap-4">
            <div id="press-enter-text" class="text-green-400 font-bold pointer-events-none animate-pulse" style="
              font-size: clamp(20px, 2.5rem, 32px);
              text-shadow: 3px 3px 0px #000000;
              animation: blink 0.8s ease-in-out infinite alternate;
            ">PRESS ENTER TO RETURN TO MENU</div>
            <div id="press-space-text" class="text-blue-400 font-bold pointer-events-none" style="
              font-size: clamp(16px, 1.8rem, 24px);
              text-shadow: 2px 2px 0px #000000;
            ">SPACE - STAGE SELECT</div>
          </div>

        </div>

        <!-- Custom Animations -->
        <style>
          @keyframes glow {
            from { transform: scale(1); }
            to { transform: scale(1.15); }
          }
          
          @keyframes blink {
            from { opacity: 0.3; }
            to { opacity: 1; }
          }
          
          @keyframes rainbow {
            0% { color: #ff0000; }
            16% { color: #ff8000; }
            33% { color: #ffff00; }
            50% { color: #00ff00; }
            66% { color: #00ffff; }
            83% { color: #8000ff; }
            100% { color: #ff0000; }
          }
          
          #congratulations-text {
            animation: rainbow 3s linear infinite;
          }
          
          /* Mobile Responsive */
          @media (max-width: 768px) {
            #game-complete-container > div {
              gap: 1.5rem !important;
              padding: 1.5rem !important;
            }
          }
          
          @media (max-height: 600px) {
            #game-complete-container > div {
              gap: 1rem !important;
              padding: 1rem !important;
            }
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
      this.returnToMenu();
    });

    // Listen for key events
    this.enterKey.on('down', () => {
      this.sound.play("ui_select", { volume: 0.3 });
      this.returnToMenu();
    });
    this.spaceKey.on('down', () => {
      this.sound.play("ui_select", { volume: 0.3 });
      this.goToStageSelect();
    });
  }

  returnToMenu(): void {
    // Prevent multiple triggers
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    console.log("Returning to title screen");

    // Stop current level's background music
    const currentScene = this.scene.get(this.currentLevelKey!) as any;
    if (currentScene && currentScene.backgroundMusic) {
      currentScene.backgroundMusic.stop();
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
      if (key !== "TitleScreen" && this.scene.isActive(key)) {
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
    
    // Start title screen
    this.scene.start("TitleScreen");
  }

  goToStageSelect(): void {
    // Prevent multiple triggers
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    console.log("Going to stage select from game complete screen");

    // Stop current level's background music
    const currentScene = this.scene.get(this.currentLevelKey!) as any;
    if (currentScene && currentScene.backgroundMusic) {
      currentScene.backgroundMusic.stop();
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
    // Show celebration interstitial ad for game completion
    adService.showInterstitial({
      onAdClosed: () => {
        console.log('Game complete celebration ad closed');
      }
    });

    // Show banner ad
    adService.showBanner('bottom');
  }

  update(): void {
    // Game Complete UI scene doesn't need special update logic
  }
}