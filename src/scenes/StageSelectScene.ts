import Phaser from "phaser";
import * as utils from "../utils";
import { LevelManager } from "../LevelManager";
import { adService } from "../AdService";

interface StageInfo {
  levelKey: string;
  bossName: string;
  stageName: string;
  bossPortraitKey: string;
  isCompleted: boolean;
  isUnlocked: boolean;
}

export class StageSelectScene extends Phaser.Scene {
  public uiContainer!: Phaser.GameObjects.DOMElement;
  
  // Stage data
  private stages: StageInfo[] = [
    {
      levelKey: "VillageFestivalLevel1Scene",
      bossName: "Dung Maharaja",
      stageName: "Village Festival",
      bossPortraitKey: "dung_maharaja_boss_portrait",
      isCompleted: false,
      isUnlocked: true
    },
    {
      levelKey: "TempleCourtYardLevel2Scene",
      bossName: "Temple Guardian",
      stageName: "Temple Courtyard",
      bossPortraitKey: "temple_guardian_boss_portrait",
      isCompleted: false,
      isUnlocked: true
    },
    {
      levelKey: "RoyalPalaceLevel3Scene",
      bossName: "Royal Dung Emperor",
      stageName: "Royal Palace",
      bossPortraitKey: "royal_emperor_boss_portrait",
      isCompleted: false,
      isUnlocked: true
    },
    {
      levelKey: "MountainFortLevel4Scene",
      bossName: "Mountain Dung Lord",
      stageName: "Mountain Fortress",
      bossPortraitKey: "mountain_lord_boss_portrait",
      isCompleted: false,
      isUnlocked: true
    }
  ];

  // Current selection
  private selectedStageIndex: number = 0;

  // Input references
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private enterKey!: Phaser.Input.Keyboard.Key;
  private escapeKey!: Phaser.Input.Keyboard.Key;

  // Background music
  private backgroundMusic!: Phaser.Sound.BaseSound;

  constructor() {
    super({ key: "StageSelectScene" });
  }

  create(): void {
    console.log("StageSelectScene create() called");
    
    try {
      // Stop any previous music first
      this.stopAllPreviousMusic();

      // Load completion status from localStorage
      console.log("Loading completion status...");
      this.loadCompletionStatus();

      // Create background
      console.log("Creating background...");
      this.createBackground();

      // Create DOM UI
      console.log("Creating DOM UI...");
      this.createDOMUI();

      // Setup input controls
      console.log("Setting up inputs...");
      this.setupInputs();

      // Play background music
      console.log("Playing background music...");
      this.playBackgroundMusic();

      // Update stage display
      console.log("Updating stage display...");
      this.updateStageDisplay();

      // Show banner ad
      adService.showBanner('bottom');
      
      console.log("StageSelectScene create() completed successfully");
    } catch (error) {
      console.error("Error in StageSelectScene create():", error);
    }
  }

  createBackground(): void {
    try {
      console.log("Creating stage select background...");
      
      // First create a solid background as base
      const solidBg = this.add.rectangle(0, 0, this.scale.gameSize.width, this.scale.gameSize.height, 0x1a1a2e);
      solidBg.setOrigin(0, 0);
      console.log("Solid background created");
      
      // Try to load the image background on top
      const bg = this.add.image(0, 0, "stage_select_background");
      bg.setOrigin(0, 0);
      
      console.log("Background image created, size:", bg.width, bg.height);
      
      // Scale to fit screen while maintaining aspect ratio
      const scaleX = this.scale.gameSize.width / bg.width;
      const scaleY = this.scale.gameSize.height / bg.height;
      const scale = Math.max(scaleX, scaleY);
      
      bg.setScale(scale);
      
      // Center the background if it's larger than the screen
      if (bg.displayWidth > this.scale.gameSize.width) {
        bg.x = (this.scale.gameSize.width - bg.displayWidth) / 2;
      }
      if (bg.displayHeight > this.scale.gameSize.height) {
        bg.y = (this.scale.gameSize.height - bg.displayHeight) / 2;
      }
      
      console.log("Background setup complete");
    } catch (error) {
      console.error("Failed to create background:", error);
      // Create a fallback solid background
      const fallback = this.add.rectangle(0, 0, this.scale.gameSize.width, this.scale.gameSize.height, 0x663366);
      fallback.setOrigin(0, 0);
      console.log("Fallback background created");
    }
  }

  createDOMUI(): void {
    console.log("Creating DOM UI...");
    
    const uiHTML = `
      <div id="stage-select-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] flex flex-col" style="font-family: RetroPixel, monospace; background: rgba(0,0,0,0.3);">
        
        <!-- Title -->
        <div class="text-center mt-8 mb-6">
          <h1 class="text-yellow-300 font-bold" style="
            font-size: 48px;
            text-shadow: 4px 4px 0px #8B4513, 8px 8px 0px #000000;
            letter-spacing: 0.1em;
          ">STAGE SELECT</h1>
        </div>

        <!-- Stage Selection Grid -->
        <div class="flex-1 flex items-center justify-center">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px; max-width: 800px;">
            
            <!-- Stage 1: Village Festival -->
            <div id="stage-0" class="stage-item pointer-events-auto cursor-pointer" style="display: flex; flex-direction: column; align-items: center; padding: 16px; background: rgba(0,100,200,0.2); border: 2px solid #0066cc; border-radius: 8px; transition: all 0.3s;">
              <div style="padding: 8px; background: rgba(0,100,200,0.3); border-radius: 4px;">
                <img id="boss-portrait-0" src="" alt="Boss Portrait" style="width: 128px; height: 128px; object-fit: cover; border-radius: 4px;">
              </div>
              <div style="text-align: center; margin-top: 12px;">
                <h2 id="stage-name-0" style="color: white; font-weight: bold; font-size: 20px; margin-bottom: 4px; text-shadow: 2px 2px 0px #000000;"></h2>
                <h3 id="boss-name-0" style="color: #ffdd55; font-weight: bold; font-size: 16px; text-shadow: 1px 1px 0px #8B4513;"></h3>
                <div id="stage-status-0" style="margin-top: 4px; font-size: 14px; font-weight: bold;"></div>
              </div>
            </div>

            <!-- Stage 2: Temple Courtyard -->
            <div id="stage-1" class="stage-item pointer-events-auto cursor-pointer" style="display: flex; flex-direction: column; align-items: center; padding: 16px; background: rgba(200,100,0,0.2); border: 2px solid #cc6600; border-radius: 8px; transition: all 0.3s;">
              <div style="padding: 8px; background: rgba(200,100,0,0.3); border-radius: 4px;">
                <img id="boss-portrait-1" src="" alt="Boss Portrait" style="width: 128px; height: 128px; object-fit: cover; border-radius: 4px;">
              </div>
              <div style="text-align: center; margin-top: 12px;">
                <h2 id="stage-name-1" style="color: white; font-weight: bold; font-size: 20px; margin-bottom: 4px; text-shadow: 2px 2px 0px #000000;"></h2>
                <h3 id="boss-name-1" style="color: #ffdd55; font-weight: bold; font-size: 16px; text-shadow: 1px 1px 0px #8B4513;"></h3>
                <div id="stage-status-1" style="margin-top: 4px; font-size: 14px; font-weight: bold;"></div>
              </div>
            </div>
            
            <!-- Stage 3: Royal Palace -->
            <div id="stage-2" class="stage-item pointer-events-auto cursor-pointer" style="display: flex; flex-direction: column; align-items: center; padding: 16px; background: rgba(128,0,128,0.2); border: 2px solid #8800cc; border-radius: 8px; transition: all 0.3s;">
              <div style="padding: 8px; background: rgba(128,0,128,0.3); border-radius: 4px;">
                <img id="boss-portrait-2" src="" alt="Boss Portrait" style="width: 128px; height: 128px; object-fit: cover; border-radius: 4px;">
              </div>
              <div style="text-align: center; margin-top: 12px;">
                <h2 id="stage-name-2" style="color: white; font-weight: bold; font-size: 20px; margin-bottom: 4px; text-shadow: 2px 2px 0px #000000;"></h2>
                <h3 id="boss-name-2" style="color: #ffdd55; font-weight: bold; font-size: 16px; text-shadow: 1px 1px 0px #8B4513;"></h3>
                <div id="stage-status-2" style="margin-top: 4px; font-size: 14px; font-weight: bold;"></div>
              </div>
            </div>
            
            <!-- Stage 4: Mountain Fort -->
            <div id="stage-3" class="stage-item pointer-events-auto cursor-pointer" style="display: flex; flex-direction: column; align-items: center; padding: 16px; background: rgba(100,50,0,0.2); border: 2px solid #663300; border-radius: 8px; transition: all 0.3s;">
              <div style="padding: 8px; background: rgba(100,50,0,0.3); border-radius: 4px;">
                <img id="boss-portrait-3" src="" alt="Boss Portrait" style="width: 128px; height: 128px; object-fit: cover; border-radius: 4px;">
              </div>
              <div style="text-align: center; margin-top: 12px;">
                <h2 id="stage-name-3" style="color: white; font-weight: bold; font-size: 20px; margin-bottom: 4px; text-shadow: 2px 2px 0px #000000;"></h2>
                <h3 id="boss-name-3" style="color: #ffdd55; font-weight: bold; font-size: 16px; text-shadow: 1px 1px 0px #8B4513;"></h3>
                <div id="stage-status-3" style="margin-top: 4px; font-size: 14px; font-weight: bold;"></div>
              </div>
            </div>

          </div>
        </div>

        <!-- Instructions -->
        <div style="text-align: center; margin-bottom: 32px;">
          <div style="display: inline-block; padding: 16px; background: rgba(100,100,100,0.7); border-radius: 8px;">
            <p style="color: white; font-weight: bold; font-size: 18px; text-shadow: 2px 2px 0px #000000;">
              Arrow Keys: Navigate • Enter: Select • ESC: Return to Title
            </p>
          </div>
        </div>

      </div>
    `;

    // Add DOM element to the scene
    this.uiContainer = utils.initUIDom(this, uiHTML);
    console.log("DOM UI created successfully");
  }

  setupInputs(): void {
    console.log("Setting up input controls");
    
    // Create input controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // Add click handlers for all stage items
    this.stages.forEach((stage, index) => {
      const stageElement = this.uiContainer.getChildByID(`stage-${index}`);
      if (stageElement) {
        stageElement.addEventListener('click', () => {
          console.log(`Clicked stage ${index + 1}: ${stage.stageName}`);
          if (stage.isUnlocked) {
            this.selectedStageIndex = index;
            this.updateStageDisplay();
            this.selectStage();
          } else {
            console.log(`Stage ${index + 1} is locked`);
            // Play locked sound or show message
            this.sound.play("ui_select", { volume: 0.1 });
          }
        });
      }
    });
  }

  update(): void {
    // Handle left/right navigation
    if (Phaser.Input.Keyboard.JustDown(this.cursors.left!)) {
      this.selectedStageIndex = Math.max(0, this.selectedStageIndex - 1);
      this.updateStageDisplay();
      this.sound.play("ui_select", { volume: 0.3 });
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.right!)) {
      this.selectedStageIndex = Math.min(this.stages.length - 1, this.selectedStageIndex + 1);
      this.updateStageDisplay();
      this.sound.play("ui_select", { volume: 0.3 });
    }

    // Handle up/down navigation (for grid layout)
    if (Phaser.Input.Keyboard.JustDown(this.cursors.up!)) {
      // Move to upper row (if exists)
      if (this.selectedStageIndex >= 2) {
        this.selectedStageIndex -= 2;
        this.updateStageDisplay();
        this.sound.play("ui_select", { volume: 0.3 });
      }
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down!)) {
      // Move to lower row (if exists)
      if (this.selectedStageIndex + 2 < this.stages.length) {
        this.selectedStageIndex += 2;
        this.updateStageDisplay();
        this.sound.play("ui_select", { volume: 0.3 });
      }
    }

    // Handle enter key for selection
    if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
      this.selectStage();
    }

    // Handle escape key to return to title
    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.returnToTitle();
    }
  }

  updateStageDisplay(): void {
    console.log("Updating all stage displays");
    
    this.stages.forEach((stage, index) => {
      const stageElement = this.uiContainer.getChildByID(`stage-${index}`);
      const portraitElement = this.uiContainer.getChildByID(`boss-portrait-${index}`) as HTMLImageElement;
      const stageNameElement = this.uiContainer.getChildByID(`stage-name-${index}`);
      const bossNameElement = this.uiContainer.getChildByID(`boss-name-${index}`);
      const statusElement = this.uiContainer.getChildByID(`stage-status-${index}`);

      if (stageElement && portraitElement && stageNameElement && bossNameElement && statusElement) {
        // Set boss portrait - use direct asset URLs
        const assetMap: Record<string, string> = {
          'dung_maharaja_boss_portrait': 'https://cdn-game-mcp.gambo.ai/3dc6b417-758d-4982-88cf-e0e9d50ee199/images/dung_maharaja_boss_portrait.png',
          'temple_guardian_boss_portrait': 'https://cdn-game-mcp.gambo.ai/8d7875cd-f83e-4538-83c9-e7ab99988dad/images/temple_guardian_boss_portrait.png',
          'royal_emperor_boss_portrait': 'https://cdn-game-mcp.gambo.ai/041e2325-51d1-42b6-be2b-0ddc1fbe6c4a/images/royal_emperor_boss_portrait.png',
          'mountain_lord_boss_portrait': 'https://cdn-game-mcp.gambo.ai/a18c8cfb-f6f3-47ee-909d-ff4af03127d2/images/mountain_lord_boss_portrait.png'
        };
        
        const assetUrl = assetMap[stage.bossPortraitKey];
        if (assetUrl) {
          portraitElement.src = assetUrl;
        } else {
          console.warn(`Boss portrait URL not found for key: ${stage.bossPortraitKey}`);
          portraitElement.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iIzMzMzMzMyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmaWxsPSIjY2NjY2NjIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Qk9TUzwvdGV4dD48L3N2Zz4=';
        }

        // Set stage and boss names
        stageNameElement.textContent = stage.stageName;
        bossNameElement.textContent = stage.bossName;

        // Set status based on completion and unlock status
        const stageHtmlElement = stageElement as HTMLElement;
        if (stage.isCompleted) {
          statusElement.innerHTML = `<div style="color: #22c55e; font-size: 24px;">✓</div><div style="color: #22c55e;">COMPLETED</div>`;
          stageHtmlElement.style.opacity = '0.8';
          stageHtmlElement.style.borderColor = '#22c55e';
        } else if (stage.isUnlocked) {
          statusElement.innerHTML = `<div style="color: #3b82f6;">READY</div>`;
          stageHtmlElement.style.opacity = '1.0';
        } else {
          statusElement.innerHTML = `<div style="color: #ef4444;">🔒 LOCKED</div>`;
          stageHtmlElement.style.opacity = '0.5';
          stageHtmlElement.style.filter = 'grayscale(0.7)';
        }

        // Update selection highlight
        if (index === this.selectedStageIndex && stage.isUnlocked) {
          stageHtmlElement.style.transform = 'scale(1.05)';
          stageHtmlElement.style.boxShadow = '0 0 20px rgba(255, 255, 0, 0.5)';
          stageHtmlElement.style.borderColor = '#ffff00';
        } else {
          stageHtmlElement.style.transform = 'scale(1.0)';
          stageHtmlElement.style.boxShadow = 'none';
        }
      } else {
        console.warn(`Could not find UI elements for stage ${index}`);
      }
    });
    
    console.log(`Updated ${this.stages.length} stage displays`);
  }

  selectStage(): void {
    const selectedStage = this.stages[this.selectedStageIndex];
    
    if (!selectedStage.isUnlocked) {
      // Play error sound or show locked message
      return;
    }

    // Play selection sound
    this.sound.play("ui_select", { volume: 0.3 });

    // Stop background music
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Start the selected level
    this.scene.start(selectedStage.levelKey);
  }

  returnToTitle(): void {
    // Play selection sound
    this.sound.play("ui_select", { volume: 0.3 });

    // Stop background music
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
    }

    // Return to title screen
    this.scene.start("TitleScreen");
  }

  stopAllPreviousMusic(): void {
    // Stop all currently playing music to prevent overlap
    this.sound.stopAll();
    console.log("Stopped all previous music");
  }

  playBackgroundMusic(): void {
    try {
      this.backgroundMusic = this.sound.add("stage_select_music", {
        volume: 0.6,
        loop: true
      });
      this.backgroundMusic.play();
    } catch (error) {
      console.warn("Failed to play stage select music:", error);
    }
  }

  // Method to update stage completion status (called from other scenes)
  public updateStageCompletion(levelKey: string, completed: boolean): void {
    const stageIndex = this.stages.findIndex(stage => stage.levelKey === levelKey);
    if (stageIndex >= 0) {
      this.stages[stageIndex].isCompleted = completed;
      // Unlock next stage if current stage is completed
      if (completed && stageIndex + 1 < this.stages.length) {
        this.stages[stageIndex + 1].isUnlocked = true;
      }
    }
  }

  // Load completion status from localStorage
  loadCompletionStatus(): void {
    this.stages.forEach((stage, index) => {
      const isCompleted = localStorage.getItem(`level_completed_${stage.levelKey}`) === 'true';
      stage.isCompleted = isCompleted;
      
      // In Megaman style, all stages are unlocked from the start (players can choose any order)
      // Only keep the first stage logic for progressive unlocking if you want that instead
      stage.isUnlocked = true; // Megaman style: all stages available
      
      // Alternative progressive unlocking (comment out the line above and uncomment below for linear progression):
      // if (index === 0) {
      //   stage.isUnlocked = true; // First stage always unlocked
      // } else {
      //   // Unlock if previous stage is completed
      //   const prevStageCompleted = localStorage.getItem(`level_completed_${this.stages[index - 1].levelKey}`) === 'true';
      //   stage.isUnlocked = prevStageCompleted;
      // }
    });
  }
}