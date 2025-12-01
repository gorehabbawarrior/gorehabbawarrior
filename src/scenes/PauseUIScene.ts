import Phaser from "phaser";
import * as utils from "../utils";

export class PauseUIScene extends Phaser.Scene {
  uiContainer!: Phaser.GameObjects.DOMElement;
  currentLevelKey!: string;
  escapeKey!: Phaser.Input.Keyboard.Key;
  enterKey!: Phaser.Input.Keyboard.Key;
  pausedMusic: Phaser.Sound.BaseSound[] = [];

  constructor() {
    super({
      key: "PauseUIScene",
    });
  }

  init(data: { currentLevelKey: string }): void {
    this.currentLevelKey = data.currentLevelKey;
  }

  create(): void {
    // Pause background music from the game scene
    this.pauseBackgroundMusic();

    // Create DOM UI
    this.createDOMUI();

    // Create input controls
    this.setupInputs();
  }

  setupInputs(): void {
    this.escapeKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

    // Handle escape key to resume
    this.escapeKey.on("down", () => {
      this.resumeGame();
    });

    // Handle enter key to resume 
    this.enterKey.on("down", () => {
      this.resumeGame();
    });
  }

  pauseBackgroundMusic(): void {
    // Get the game scene and pause all its audio
    const gameScene = this.scene.get(this.currentLevelKey) as any;
    
    // Pause background music
    if (gameScene && gameScene.backgroundMusic && gameScene.backgroundMusic.isPlaying) {
      gameScene.backgroundMusic.pause();
      this.pausedMusic.push(gameScene.backgroundMusic);
    }
    
    // Also check for boss music in boss scenes
    if (gameScene && gameScene.bossMusic && gameScene.bossMusic.isPlaying) {
      gameScene.bossMusic.pause();
      this.pausedMusic.push(gameScene.bossMusic);
    }
    
    // Factory boss scene specific audio handling
    if (gameScene && gameScene.factoryAmbienceSound && gameScene.factoryAmbienceSound.isPlaying) {
      gameScene.factoryAmbienceSound.pause();
      this.pausedMusic.push(gameScene.factoryAmbienceSound);
    }
    
    // Pause all other potentially playing sounds in the scene
    if (gameScene && gameScene.sound && gameScene.sound.sounds) {
      gameScene.sound.sounds.forEach((sound: any) => {
        if (sound.isPlaying && !this.pausedMusic.includes(sound)) {
          sound.pause();
          this.pausedMusic.push(sound);
        }
      });
    }
  }

  resumeBackgroundMusic(): void {
    // Resume all paused music
    this.pausedMusic.forEach(music => {
      if (music.isPaused) {
        music.resume();
      }
    });
    this.pausedMusic = [];
  }

  resumeGame(): void {
    // Play UI select sound
    this.sound.play("ui_select", { volume: 0.3 });
    
    // Resume background music
    this.resumeBackgroundMusic();
    
    // Resume the paused scene
    this.scene.resume(this.currentLevelKey);
    
    // Stop this pause UI scene
    this.scene.stop();
  }

  createDOMUI(): void {
    let uiHTML = `
      <div id="pause-screen-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[2000] font-retro flex items-center justify-center" 
           style="image-rendering: pixelated; background-color: rgba(0, 0, 0, 0.8);">
        
        <!-- Main Pause Content -->
        <div class="game-pixel-container-[#2C3E50] p-8 pointer-events-auto max-w-2xl w-full mx-4" style="border: 4px solid #34495E;">
          
          <!-- Pause Title -->
          <div class="text-center mb-8">
            <h1 class="text-white font-bold mb-2" style="
              font-size: 48px;
              text-shadow: 4px 4px 0px #000000;
              color: #F39C12;
            ">PAUSED</h1>
            <p class="text-white" style="
              font-size: 24px;
              text-shadow: 2px 2px 0px #000000;
            ">Press ESCAPE or ENTER to resume</p>
          </div>

          <!-- Controls Section -->
          <div class="bg-black bg-opacity-50 p-6 rounded border-2 border-gray-600">
            <h2 class="text-center text-white font-bold mb-6" style="
              font-size: 32px;
              text-shadow: 3px 3px 0px #000000;
              color: #E74C3C;
            ">CONTROLS</h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-white">
              <!-- Movement Controls -->
              <div>
                <h3 class="font-bold mb-3" style="
                  font-size: 20px;
                  text-shadow: 2px 2px 0px #000000;
                  color: #3498DB;
                ">MOVEMENT</h3>
                <div class="space-y-2">
                  <div class="flex justify-between">
                    <span>Move Left:</span>
                    <span class="text-yellow-300">← Arrow Key</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Move Right:</span>
                    <span class="text-yellow-300">→ Arrow Key</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Jump:</span>
                    <span class="text-yellow-300">↑ Arrow Key</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Deploy Landmine:</span>
                    <span class="text-yellow-300">↓ Arrow Key</span>
                  </div>
                </div>
              </div>

              <!-- Action Controls -->
              <div>
                <h3 class="font-bold mb-3" style="
                  font-size: 20px;
                  text-shadow: 2px 2px 0px #000000;
                  color: #9B59B6;
                ">ACTIONS</h3>
                <div class="space-y-2">
                  <div class="flex justify-between">
                    <span>Throw Dung:</span>
                    <span class="text-yellow-300">SPACE</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Use Toilet:</span>
                    <span class="text-yellow-300">SHIFT</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Charge Shot:</span>
                    <span class="text-yellow-300">Hold SPACE</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Double Jump:</span>
                    <span class="text-yellow-300">SHIFT (in air)</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Magic TP Ride:</span>
                    <span class="text-yellow-300">TAB (in air)</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Pause:</span>
                    <span class="text-yellow-300">ESCAPE</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Game Info -->
            <div class="mt-6 text-center">
              <p class="text-gray-300 text-sm" style="text-shadow: 1px 1px 0px #000000;">
                Defeat enemies by throwing cow dung at them during the Gorehabba Festival!<br>
                Collect abilities from bosses to unlock new powers.
              </p>
            </div>
          </div>

        </div>

      </div>
    `;

    // Add DOM element to the scene
    this.uiContainer = utils.initUIDom(this, uiHTML);
  }
}