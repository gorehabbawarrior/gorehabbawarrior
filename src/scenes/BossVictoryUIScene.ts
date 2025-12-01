import Phaser from 'phaser';
import * as utils from '../utils';
import { LevelManager } from '../LevelManager.js';

interface AbilityInfo {
  name: string;
  description: string;
  details: string;
}

export class BossVictoryUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private abilityInfo: AbilityInfo | null;
  private isPreFinalBoss: boolean;

  constructor() {
    super({
      key: "BossVictoryUIScene",
    });
    this.currentLevelKey = null;
    this.uiContainer = null;
    this.abilityInfo = null;
    this.isPreFinalBoss = false;
  }

  init(data: { currentLevelKey?: string, abilityInfo?: AbilityInfo, isPreFinalBoss?: boolean }) {
    // Receive data from boss scene
    this.currentLevelKey = data.currentLevelKey || null;
    this.abilityInfo = data.abilityInfo || null;
    this.isPreFinalBoss = data.isPreFinalBoss || false;
  }

  create(): void {
    // Play boss defeated sound
    this.sound.play("boss_defeated", { volume: 0.5 });
    
    // Play ability learned sound after a brief delay
    this.time.delayedCall(1000, () => {
      this.sound.play("ability_learned", { volume: 0.4 });
    });

    // Create DOM UI
    this.createDOMUI();
    
    // Setup input controls
    this.setupInputs();
  }

  createDOMUI(): void {
    const abilityName = this.abilityInfo?.name || "New Ability Unlocked!";
    const abilityDescription = this.abilityInfo?.description || "You have gained a new power!";
    const abilityDetails = this.abilityInfo?.details || "";

    const uiHTML = `
      <div id="boss-victory-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro flex flex-col justify-center items-center bg-black bg-opacity-80">
        <!-- Main Content Container -->
        <div class="flex flex-col items-center justify-center gap-8 p-8 text-center pointer-events-auto max-w-4xl">
          
          <!-- Boss Defeated Title -->
          <div id="boss-defeated-title" class="text-red-500 font-bold pointer-events-none" style="
            font-size: clamp(36px, 4rem, 48px);
            text-shadow: 3px 3px 0px #000000;
            animation: victoryPulse 1.5s ease-in-out infinite alternate;
          ">BOSS DEFEATED!</div>

          <!-- Ability Unlock Container -->
          <div class="game-pixel-container-yellow-600 p-6 rounded-lg border-4 border-yellow-400" style="
            box-shadow: 0 0 20px rgba(255, 215, 0, 0.5);
            background: linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 165, 0, 0.2));
            animation: abilityGlow 2s ease-in-out infinite alternate;
          ">
            
            <!-- New Ability Title -->
            <div id="new-ability-title" class="text-yellow-300 font-bold pointer-events-none mb-4" style="
              font-size: clamp(28px, 3rem, 36px);
              text-shadow: 2px 2px 0px #000000;
            ">NEW ABILITY UNLOCKED!</div>
            
            <!-- Ability Name -->
            <div id="ability-name" class="text-white font-bold pointer-events-none mb-3" style="
              font-size: clamp(24px, 2.5rem, 32px);
              text-shadow: 2px 2px 0px #000000;
              color: #FFD700;
            ">${abilityName}</div>

            <!-- Ability Description -->
            <div id="ability-description" class="text-cyan-300 font-bold pointer-events-none mb-2" style="
              font-size: clamp(18px, 1.8rem, 24px);
              text-shadow: 1px 1px 0px #000000;
              line-height: 1.4;
            ">${abilityDescription}</div>

            <!-- Ability Details -->
            ${abilityDetails ? `
            <div id="ability-details" class="text-gray-300 pointer-events-none" style="
              font-size: clamp(14px, 1.2rem, 18px);
              text-shadow: 1px 1px 0px #000000;
              line-height: 1.3;
              margin-top: 8px;
            ">${abilityDetails}</div>
            ` : ''}

          </div>

          <!-- Control Instructions -->
          <div class="flex flex-col items-center gap-4 mt-6">
            <div id="continue-text" class="text-green-400 font-bold pointer-events-none" style="
              font-size: clamp(20px, 2.2rem, 28px);
              text-shadow: 2px 2px 0px #000000;
              animation: blink 1s ease-in-out infinite alternate;
            ">PRESS ENTER OR SPACE</div>
            <div id="return-text" class="text-blue-400 font-bold pointer-events-none" style="
              font-size: clamp(16px, 1.6rem, 20px);
              text-shadow: 2px 2px 0px #000000;
            ">${this.isPreFinalBoss ? 'TO CONTINUE TO FINAL BOSS' : 'TO RETURN TO STAGE SELECT'}</div>
          </div>

        </div>

        <!-- Custom Animations -->
        <style>
          @keyframes victoryPulse {
            from { 
              transform: scale(1);
              filter: brightness(1);
            }
            to { 
              transform: scale(1.05);
              filter: brightness(1.3);
            }
          }
          
          @keyframes abilityGlow {
            from { 
              box-shadow: 0 0 15px rgba(255, 215, 0, 0.4);
              transform: scale(1);
            }
            to { 
              box-shadow: 0 0 25px rgba(255, 215, 0, 0.7);
              transform: scale(1.02);
            }
          }
          
          @keyframes blink {
            from { opacity: 0.4; }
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
      this.goToStageSelect();
    });

    // Listen for key events
    this.enterKey.on('down', () => {
      this.sound.play("ui_select", { volume: 0.3 });
      this.goToStageSelect();
    });
    
    this.spaceKey.on('down', () => {
      this.sound.play("ui_select", { volume: 0.3 });
      this.goToStageSelect();
    });
  }

  goToStageSelect(): void {
    // Mark current level as completed
    this.markLevelCompleted();

    // Get current level scene to stop background music
    const currentScene = this.scene.get(this.currentLevelKey!) as any;

    // Stop current level's background music
    if (currentScene && currentScene.backgroundMusic) {
      currentScene.backgroundMusic.stop();
    }
    if (currentScene && currentScene.bossMusic) {
      currentScene.bossMusic.stop();
    }

    // Clear event listeners
    this.input.off('pointerdown');
    if (this.enterKey) {
      this.enterKey.off('down');
    }
    if (this.spaceKey) {
      this.spaceKey.off('down');
    }

    // Check if this should lead to final boss transition
    if (this.isPreFinalBoss) {
      console.log("Transitioning to final boss announcement...");
      this.showFinalBossTransition();
      return;
    }

    // Normal flow - return to stage select
    console.log("Returning to stage select from boss victory screen");

    // Clean restart approach - stop all game scenes and start fresh
    console.log("Transitioning to StageSelectScene...");
    
    // Stop any running level or boss scenes first
    const scenesToStop = ["UIScene"];
    if (this.currentLevelKey) {
      scenesToStop.push(this.currentLevelKey);
    }
    // Add all boss scene keys
    scenesToStop.push("VillageBossScene", "TempleBossScene", "RoyalBossScene", "MountainBossScene");
    
    // Stop each scene that's currently active
    scenesToStop.forEach(sceneKey => {
      if (this.scene.isActive(sceneKey)) {
        console.log(`Stopping scene: ${sceneKey}`);
        this.scene.stop(sceneKey);
      }
    });
    
    // Use a timer to ensure clean transition
    this.time.delayedCall(100, () => {
      console.log("Starting StageSelectScene...");
      // Stop this scene and start stage select
      this.scene.start("StageSelectScene");
    });
  }

  showFinalBossTransition(): void {
    // Clear the current UI
    if (this.uiContainer) {
      this.uiContainer.destroy();
    }

    // Show dramatic message about Doctor Dung with better spacing
    const uiHTML = `
      <div id="final-boss-transition-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro flex flex-col justify-center items-center bg-black bg-opacity-90">
        <div class="flex flex-col items-center justify-center gap-8 p-8 text-center pointer-events-auto max-w-4xl">
          
          <!-- Main Title -->
          <div class="text-red-600 font-bold pointer-events-none" style="
            font-size: clamp(28px, 3.5rem, 42px);
            text-shadow: 3px 3px 0px #000000;
            animation: dramaticPulse 1.5s ease-in-out infinite alternate;
          ">The True Mastermind Awaits!</div>
          
          <!-- Description -->
          <div class="text-white pointer-events-none text-center leading-relaxed" style="
            font-size: clamp(18px, 2rem, 24px);
            text-shadow: 2px 2px 0px #000000;
            max-width: 800px;
            line-height: 1.6;
          ">Doctor Dung has been watching from his industrial fortress.<br/>
          The final battle awaits in the Mechanical Factory!</div>
          
          <!-- Continue Instructions -->
          <div class="flex flex-col items-center gap-4 mt-8">
            <div class="text-yellow-400 font-bold pointer-events-none" style="
              font-size: clamp(20px, 2.5rem, 30px);
              text-shadow: 2px 2px 0px #000000;
              animation: blink 1s ease-in-out infinite alternate;
            ">PRESS ENTER OR SPACE</div>
            <div class="text-orange-400 font-bold pointer-events-none" style="
              font-size: clamp(16px, 1.8rem, 22px);
              text-shadow: 2px 2px 0px #000000;
            ">TO FACE THE FINAL BOSS!</div>
          </div>
          
        </div>
        
        <!-- Custom Animations -->
        <style>
          @keyframes dramaticPulse {
            from { 
              transform: scale(1);
              filter: brightness(1) drop-shadow(0 0 10px rgba(255,0,0,0.5));
            }
            to { 
              transform: scale(1.05);
              filter: brightness(1.3) drop-shadow(0 0 20px rgba(255,0,0,0.8));
            }
          }
        </style>
      </div>
    `;

    // Add new DOM element
    this.uiContainer = utils.initUIDom(this, uiHTML);

    // Setup new input handlers for final boss transition
    const enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    const spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    
    const handleFinalBossInput = () => {
      enterKey.off('down', handleFinalBossInput);
      spaceKey.off('down', handleFinalBossInput);
      
      // Get player data from the mountain boss scene
      const mountainScene = this.scene.get("MountainBossScene") as any;
      const playerData = {
        playerHealth: mountainScene?.player?.health || 100,
        playerMaxHealth: mountainScene?.player?.maxHealth || 100,
        canDoubleJump: mountainScene?.player?.canDoubleJump || false
      };
      
      // Transition to factory boss scene
      this.scene.start("FactoryBossScene", playerData);
    };
    
    enterKey.on('down', handleFinalBossInput);
    spaceKey.on('down', handleFinalBossInput);
  }

  markLevelCompleted(): void {
    // Store completion status in local storage
    if (this.currentLevelKey) {
      localStorage.setItem(`level_completed_${this.currentLevelKey}`, 'true');
    }
  }

  update(): void {
    // Boss victory UI scene doesn't need special update logic
  }
}