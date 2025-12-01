import Phaser from "phaser";
import * as utils from "../utils";

export default class UIScene extends Phaser.Scene {
  private currentGameSceneKey: string | null;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private player: any;

  constructor() {
    super({
      key: "UIScene",
    });
    this.currentGameSceneKey = null;
    this.uiContainer = null;
    this.player = null;
  }
  
  init(data: { gameSceneKey?: string }) {
    // Receive current game scene key
    this.currentGameSceneKey = data.gameSceneKey || null;
  }

  create(): void {
    this.createDOMUI();
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="game-ui-container" class="fixed top-0 left-0 w-full h-full pointer-events-none z-[1000] font-retro">
        
        <!-- Health Bar Container - Top Left -->
        <div class="absolute top-6 left-6 pointer-events-auto">
          <div class="game-pixel-container-slot-gray-700 p-2 relative w-64">
            <!-- Health Label -->
            <div class="text-white text-xs mb-1 font-bold">WARRIOR HEALTH</div>
            
            <!-- Health Bar Background -->
            <div class="game-pixel-container-slot-gray-700 p-1 relative">
              <!-- Health Fill -->
              <div id="health-fill" class="game-pixel-container-progress-fill-green-500 h-6 transition-all duration-300" style="width: 100%;">
              </div>
            </div>
            
            <!-- Health Text -->
            <div id="health-text" class="text-white text-xs mt-1 font-bold text-center">100/100</div>
          </div>
        </div>

        <!-- Abilities Container - Top Center (moves when boss present) -->
        <div id="abilities-container" class="absolute top-6 left-1/2 transform -translate-x-1/2 pointer-events-auto flex gap-3 transition-all duration-300">
          
          <!-- Double Jump Indicator (only visible when unlocked) -->
          <div id="double-jump-container" class="game-pixel-container-slot-gray-700 p-2" style="display: none;">
            <div class="text-white text-xs mb-1 font-bold text-center">DOUBLE JUMP</div>
            
            <!-- Double Jump Cooldown Bar -->
            <div class="game-pixel-container-slot-gray-700 p-1 relative" style="width: 140px;">
              <div id="double-jump-fill" class="game-pixel-container-progress-fill-blue-500 h-4 transition-all duration-300" style="width: 100%;"></div>
            </div>
            
            <!-- Double Jump Text -->
            <div id="double-jump-text" class="text-white text-xs mt-1 font-bold text-center">READY</div>
          </div>

          <!-- Charge Shot Indicator (only visible when unlocked) -->
          <div id="charge-shot-container" class="game-pixel-container-slot-gray-700 p-2" style="display: none;">
            <div class="text-white text-xs mb-1 font-bold text-center">CHARGE SHOT</div>
            
            <!-- Charge Level Bar -->
            <div class="game-pixel-container-slot-gray-700 p-1 relative" style="width: 140px;">
              <div id="charge-shot-fill" class="game-pixel-container-progress-fill-yellow-500 h-4 transition-all duration-100" style="width: 0%;"></div>
            </div>
            
            <!-- Charge Shot Text -->
            <div id="charge-shot-text" class="text-white text-xs mt-1 font-bold text-center">HOLD SPACE</div>
          </div>

          <!-- Turd Landmine Indicator (only visible when unlocked) -->
          <div id="turd-landmine-container" class="game-pixel-container-slot-gray-700 p-2" style="display: none;">
            <div class="text-white text-xs mb-1 font-bold text-center">TURD LANDMINE</div>
            
            <!-- Landmine Cooldown Bar -->
            <div class="game-pixel-container-slot-gray-700 p-1 relative" style="width: 140px;">
              <div id="turd-landmine-fill" class="game-pixel-container-progress-fill-green-500 h-4 transition-all duration-300" style="width: 100%;"></div>
            </div>
            
            <!-- Landmine Text -->
            <div id="turd-landmine-text" class="text-white text-xs mt-1 font-bold text-center">READY</div>
          </div>

          <!-- Magic TP Ride Indicator (only visible when unlocked) -->
          <div id="magic-tp-container" class="game-pixel-container-slot-gray-700 p-2" style="display: none;">
            <div class="text-white text-xs mb-1 font-bold text-center">MAGIC TP RIDE</div>
            
            <!-- TP Ride Cooldown Bar -->
            <div class="game-pixel-container-slot-gray-700 p-1 relative" style="width: 140px;">
              <div id="magic-tp-fill" class="game-pixel-container-progress-fill-purple-500 h-4 transition-all duration-300" style="width: 100%;"></div>
            </div>
            
            <!-- TP Ride Text -->
            <div id="magic-tp-text" class="text-white text-xs mt-1 font-bold text-center">READY</div>
          </div>

        </div>

        <!-- Boss Health Bar - Top Center (only visible in boss fights) -->
        <div id="boss-health-container" class="absolute top-6 left-1/2 transform -translate-x-1/2 pointer-events-auto" style="display: none;">
          <div class="game-pixel-container-slot-red-700 p-2 relative w-96">
            <!-- Boss Label -->
            <div class="text-white text-xs mb-1 font-bold text-center" id="boss-name">DUNG MAHARAJA</div>
            
            <!-- Boss Health Bar Background -->
            <div class="game-pixel-container-slot-gray-700 p-1 relative">
              <!-- Boss Health Fill -->
              <div id="boss-health-fill" class="game-pixel-container-progress-fill-red-500 h-8 transition-all duration-300" style="width: 100%;">
              </div>
            </div>
            
            <!-- Boss Health Text -->
            <div id="boss-health-text" class="text-white text-xs mt-1 font-bold text-center">200/200</div>
          </div>
        </div>



      </div>
    `;

    // Add DOM element to the scene
    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  update(): void {
    // Get player reference from the game scene
    if (this.currentGameSceneKey) {
      const gameScene = this.scene.get(this.currentGameSceneKey) as any;
      if (gameScene && gameScene.player) {
        this.player = gameScene.player;
        this.updateHealthBar();
        this.updateDoubleJumpIndicator();
        this.updateChargeShotIndicator();
        this.updateTurdLandmineIndicator();
        this.updateMagicTPIndicator();
        this.updateBossHealthBar(gameScene);
      }
    }
  }

  updateHealthBar(): void {
    if (!this.player) return;

    const healthPercentage = this.player.getHealthPercentage();
    
    // Update health bar fill
    const healthFill = document.getElementById('health-fill');
    if (healthFill) {
      healthFill.style.width = `${healthPercentage}%`;
      
      // Change color based on health percentage
      if (healthPercentage > 75) {
        healthFill.className = 'game-pixel-container-progress-fill-green-500 h-6 transition-all duration-300';
      } else if (healthPercentage > 50) {
        healthFill.className = 'game-pixel-container-progress-fill-yellow-500 h-6 transition-all duration-300';
      } else if (healthPercentage > 25) {
        healthFill.className = 'game-pixel-container-progress-fill-orange-500 h-6 transition-all duration-300';
      } else {
        healthFill.className = 'game-pixel-container-progress-fill-red-500 h-6 transition-all duration-300';
      }
    }

    // Update health text
    const healthText = document.getElementById('health-text');
    if (healthText) {
      healthText.textContent = `${this.player.health}/${this.player.maxHealth}`;
    }
  }

  updateDoubleJumpIndicator(): void {
    if (!this.player) return;

    const doubleJumpContainer = document.getElementById('double-jump-container');
    
    // Show/hide double jump indicator based on ability unlock
    if (this.player.canDoubleJump) {
      if (doubleJumpContainer) {
        doubleJumpContainer.style.display = 'block';
      }

      const cooldownPercentage = this.player.getDoubleJumpCooldownPercentage();
      const isReady = this.player.isDoubleJumpReady();
      
      // Update double jump bar fill
      const doubleJumpFill = document.getElementById('double-jump-fill');
      if (doubleJumpFill) {
        doubleJumpFill.style.width = `${cooldownPercentage}%`;
        
        // Change color based on ready status
        if (isReady) {
          doubleJumpFill.className = 'game-pixel-container-progress-fill-blue-500 h-4 transition-all duration-300';
        } else {
          doubleJumpFill.className = 'game-pixel-container-progress-fill-red-500 h-4 transition-all duration-300';
        }
      }

      // Update double jump text
      const doubleJumpText = document.getElementById('double-jump-text');
      if (doubleJumpText) {
        if (isReady) {
          doubleJumpText.textContent = 'READY';
          doubleJumpText.className = 'text-white text-xs mt-1 font-bold text-center';
        } else {
          const remainingTime = Math.ceil((this.player.doubleJumpCooldown - (this.player.scene.time.now - this.player.lastDoubleJumpTime)) / 1000);
          doubleJumpText.textContent = `${remainingTime}s`;
          doubleJumpText.className = 'text-red-400 text-xs mt-1 font-bold text-center';
        }
      }
    } else {
      // Hide double jump indicator if ability not unlocked
      if (doubleJumpContainer) {
        doubleJumpContainer.style.display = 'none';
      }
    }
  }

  updateChargeShotIndicator(): void {
    if (!this.player) return;

    const chargeShotContainer = document.getElementById('charge-shot-container');
    
    // Show/hide charge shot indicator based on ability unlock
    if (this.player.canChargeShot) {
      if (chargeShotContainer) {
        chargeShotContainer.style.display = 'block';
      }
      
      const chargePercentage = this.player.getChargePercentage();
      const isCharging = this.player.isChargingShot;
      
      // Update charge shot bar fill
      const chargeShotFill = document.getElementById('charge-shot-fill');
      if (chargeShotFill) {
        chargeShotFill.style.width = `${chargePercentage}%`;
        
        // Change color based on charge level
        if (chargePercentage >= 50) {
          chargeShotFill.className = 'game-pixel-container-progress-fill-red-500 h-4 transition-all duration-100'; // Fully charged
        } else if (chargePercentage > 0) {
          chargeShotFill.className = 'game-pixel-container-progress-fill-yellow-500 h-4 transition-all duration-100'; // Charging
        } else {
          chargeShotFill.className = 'game-pixel-container-progress-fill-gray-500 h-4 transition-all duration-100'; // Ready
        }
      }

      // Update charge shot text
      const chargeShotText = document.getElementById('charge-shot-text');
      if (chargeShotText) {
        if (isCharging) {
          if (chargePercentage >= 50) {
            chargeShotText.textContent = 'READY!';
            chargeShotText.className = 'text-red-400 text-xs mt-1 font-bold text-center animate-pulse';
          } else {
            chargeShotText.textContent = 'CHARGING...';
            chargeShotText.className = 'text-yellow-400 text-xs mt-1 font-bold text-center';
          }
        } else {
          chargeShotText.textContent = 'HOLD SPACE';
          chargeShotText.className = 'text-white text-xs mt-1 font-bold text-center';
        }
      }
    } else {
      // Hide charge shot indicator if ability not unlocked
      if (chargeShotContainer) {
        chargeShotContainer.style.display = 'none';
      }
    }
  }

  updateTurdLandmineIndicator(): void {
    if (!this.player) return;

    const turdLandmineContainer = document.getElementById('turd-landmine-container');
    
    // Show/hide turd landmine indicator based on ability unlock
    if (this.player.canTurdLandmine) {
      if (turdLandmineContainer) {
        turdLandmineContainer.style.display = 'block';
      }

      const cooldownPercentage = this.player.getLandmineCooldownPercentage();
      const isReady = this.player.isLandmineReady();
      
      // Update turd landmine bar fill
      const turdLandmineFill = document.getElementById('turd-landmine-fill');
      if (turdLandmineFill) {
        turdLandmineFill.style.width = `${cooldownPercentage}%`;
        
        // Change color based on ready status
        if (isReady) {
          turdLandmineFill.className = 'game-pixel-container-progress-fill-green-500 h-4 transition-all duration-300';
        } else {
          turdLandmineFill.className = 'game-pixel-container-progress-fill-red-500 h-4 transition-all duration-300';
        }
      }

      // Update turd landmine text
      const turdLandmineText = document.getElementById('turd-landmine-text');
      if (turdLandmineText) {
        if (isReady) {
          turdLandmineText.textContent = 'READY';
          turdLandmineText.className = 'text-white text-xs mt-1 font-bold text-center';
        } else {
          const remainingTime = Math.ceil((this.player.landmineCooldown - (this.player.scene.time.now - this.player.lastLandmineTime)) / 1000);
          turdLandmineText.textContent = `${remainingTime}s`;
          turdLandmineText.className = 'text-red-400 text-xs mt-1 font-bold text-center';
        }
      }
    } else {
      // Hide turd landmine indicator if ability not unlocked
      if (turdLandmineContainer) {
        turdLandmineContainer.style.display = 'none';
      }
    }
  }

  updateMagicTPIndicator(): void {
    if (!this.player) return;

    const magicTPContainer = document.getElementById('magic-tp-container');
    
    // Show/hide magic TP indicator based on ability unlock
    if (this.player.canMagicTPRide) {
      if (magicTPContainer) {
        magicTPContainer.style.display = 'block';
      }

      const cooldownPercentage = this.player.getTpRideCooldownPercentage();
      const isReady = this.player.isTpRideReady();
      const isRiding = this.player.isRidingTP;
      
      // Update magic TP bar fill
      const magicTPFill = document.getElementById('magic-tp-fill');
      if (magicTPFill) {
        if (isRiding) {
          magicTPFill.style.width = '100%';
          magicTPFill.className = 'game-pixel-container-progress-fill-yellow-500 h-4 transition-all duration-300';
        } else {
          magicTPFill.style.width = `${cooldownPercentage}%`;
          
          // Change color based on ready status
          if (isReady) {
            magicTPFill.className = 'game-pixel-container-progress-fill-purple-500 h-4 transition-all duration-300';
          } else {
            magicTPFill.className = 'game-pixel-container-progress-fill-red-500 h-4 transition-all duration-300';
          }
        }
      }

      // Update magic TP text
      const magicTPText = document.getElementById('magic-tp-text');
      if (magicTPText) {
        if (isRiding) {
          magicTPText.textContent = 'RIDING!';
          magicTPText.className = 'text-yellow-400 text-xs mt-1 font-bold text-center animate-pulse';
        } else if (isReady) {
          magicTPText.textContent = 'READY';
          magicTPText.className = 'text-white text-xs mt-1 font-bold text-center';
        } else {
          const remainingTime = Math.ceil((this.player.tpRideCooldown - (this.player.scene.time.now - this.player.lastTpRideTime)) / 1000);
          magicTPText.textContent = `${remainingTime}s`;
          magicTPText.className = 'text-red-400 text-xs mt-1 font-bold text-center';
        }
      }
    } else {
      // Hide magic TP indicator if ability not unlocked
      if (magicTPContainer) {
        magicTPContainer.style.display = 'none';
      }
    }
  }





  updateBossHealthBar(gameScene: any): void {
    const bossContainer = document.getElementById('boss-health-container');
    const abilitiesContainer = document.getElementById('abilities-container');
    
    // Check if this is a boss scene and if boss exists
    if (gameScene.boss && gameScene.boss.active && !gameScene.boss.isDead) {
      // Show boss health bar
      if (bossContainer) {
        bossContainer.style.display = 'block';
      }
      
      // Move abilities container down when boss health bar is visible (centered)
      if (abilitiesContainer) {
        abilitiesContainer.className = 'absolute top-36 left-1/2 transform -translate-x-1/2 pointer-events-auto flex gap-3 transition-all duration-300';
      }
      
      const boss = gameScene.boss;
      const healthPercentage = (boss.health / boss.maxHealth) * 100;
      
      // Update boss health bar fill
      const bossHealthFill = document.getElementById('boss-health-fill');
      if (bossHealthFill) {
        bossHealthFill.style.width = `${healthPercentage}%`;
      }
      
      // Update boss health text
      const bossHealthText = document.getElementById('boss-health-text');
      if (bossHealthText) {
        bossHealthText.textContent = `${boss.health}/${boss.maxHealth}`;
      }
      
      // Update boss name if needed
      const bossName = document.getElementById('boss-name');
      if (bossName) {
        // Set boss name based on scene
        if (this.currentGameSceneKey?.includes('Village')) {
          bossName.textContent = 'DUNG MAHARAJA';
        } else if (this.currentGameSceneKey?.includes('Temple')) {
          bossName.textContent = 'TEMPLE GUARDIAN';
        } else if (this.currentGameSceneKey?.includes('Royal')) {
          bossName.textContent = 'ROYAL EMPEROR';
        } else if (this.currentGameSceneKey?.includes('Mountain')) {
          bossName.textContent = 'MOUNTAIN LORD';
        } else if (this.currentGameSceneKey?.includes('Factory')) {
          bossName.textContent = 'DOCTOR DUNG';
        }
      }
    } else {
      // Hide boss health bar when no boss or boss is dead
      if (bossContainer) {
        bossContainer.style.display = 'none';
      }
      
      // Move abilities container back to original position (centered)
      if (abilitiesContainer) {
        abilitiesContainer.className = 'absolute top-6 left-1/2 transform -translate-x-1/2 pointer-events-auto flex gap-3 transition-all duration-300';
      }
    }
  }
}