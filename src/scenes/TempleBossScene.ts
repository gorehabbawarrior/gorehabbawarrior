import Phaser from "phaser";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { TempleGuardian } from "../TempleGuardian";
import * as utils from "../utils";
import { LevelManager } from "../LevelManager";
import { enemyConfig } from "../gameConfig.json";

export class TempleBossScene extends Phaser.Scene {
  private player!: GorehabbaWarrior;
  private boss!: TempleGuardian;
  private bullets!: Phaser.GameObjects.Group;
  private enemyBullets!: Phaser.GameObjects.Group;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private shiftKey!: Phaser.Input.Keyboard.Key;
  private escapeKey!: Phaser.Input.Keyboard.Key;
  private bossMusic!: Phaser.Sound.BaseSound;
  private bossDefeated: boolean = false;

  constructor() {
    super({ key: "TempleBossScene" });
  }

  init(data: any) {
    // Restore player state from data
    this.playerInitialHealth = data.playerHealth || 100;
    this.playerMaxHealth = data.playerMaxHealth || 100;
    this.playerCanDoubleJump = data.canDoubleJump !== undefined ? data.canDoubleJump : false;
  }

  private playerInitialHealth: number = 100;
  private playerMaxHealth: number = 100;
  private playerCanDoubleJump: boolean = false;

  create(): void {
    // Set world bounds for boss arena
    const arenaWidth = 1152;
    const arenaHeight = 768;
    this.physics.world.setBounds(0, 0, arenaWidth, arenaHeight);

    // Create background
    this.createBackground();

    // Create groups
    this.bullets = this.add.group();
    this.enemyBullets = this.add.group();

    // Create player
    this.createPlayer();

    // Create boss
    this.createBoss();

    // Setup controls
    this.setupControls();

    // Setup collisions
    this.setupCollisions();

    // Start boss music
    this.startBossMusic();

    // Launch UI
    this.scene.launch("UIScene", { gameSceneKey: this.scene.key });
  }

  update(time: number, delta: number): void {
    if (this.bossDefeated) return;

    // Update player
    this.player.update(time, delta, this.cursors, this.spaceKey, this.shiftKey);

    // Update boss
    if (this.boss && this.boss.active) {
      this.boss.update(time, delta);
    }

    // Check if boss is defeated
    this.checkBossDefeated();
  }

  createBackground(): void {
    // Create temple boss arena background
    const bg = this.add.rectangle(0, 0, 1152, 768, 0x2c1810);
    bg.setOrigin(0, 0);

    // Add temple decorative elements
    for (let i = 0; i < 4; i++) {
      const lamp = this.add.image(
        150 + i * 300,
        700,
        "festival_lamps_variant_1"
      );
      utils.initScale(lamp, { x: 0.5, y: 1.0 }, undefined, 70);
    }

    // Add temple decorations on the walls
    const leftDecor = this.add.image(100, 400, "marigold_garlands_variant_1");
    utils.initScale(leftDecor, { x: 0.5, y: 0.5 }, undefined, 80);
    
    const rightDecor = this.add.image(1052, 400, "marigold_garlands_variant_2");
    utils.initScale(rightDecor, { x: 0.5, y: 0.5 }, undefined, 80);
  }

  createPlayer(): void {
    // Create player in the center-left of arena
    this.player = new GorehabbaWarrior(this, 200, 600);
    this.player.health = this.playerInitialHealth;
    this.player.maxHealth = this.playerMaxHealth;
    this.player.canDoubleJump = this.playerCanDoubleJump;
  }

  createBoss(): void {
    // Create enemies group for the boss
    const enemies = this.add.group();
    const enemyMeleeTriggers = this.add.group();
    
    // Store these groups on the scene so the boss can access them
    (this as any).enemies = enemies;
    (this as any).enemyMeleeTriggers = enemyMeleeTriggers;
    (this as any).bullets = this.bullets;
    (this as any).enemyBullets = this.enemyBullets;
    (this as any).player = this.player; // Make player accessible to boss
    
    // Create Temple Guardian boss
    this.boss = new TempleGuardian(this, 900, 600);
    this.boss.maxHealth = 300;
    this.boss.health = 300;
    
    // Add boss to enemies group
    enemies.add(this.boss);
    
    // Add boss melee trigger to the group
    enemyMeleeTriggers.add(this.boss.meleeTrigger);
    
    // Set boss tint to distinguish from regular enemies
    this.boss.setTint(0xDDA0DD); // Light purple tint for Temple Guardian
  }

  setupControls(): void {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // Handle escape key to pause game
    this.escapeKey.on("down", () => {
      this.pauseGame();
    });
  }

  // Pause game functionality
  pauseGame(): void {
    // Play UI select sound
    this.sound.play("ui_select", { volume: 0.3 });
    
    // Pause this scene (stops update and input processing)
    this.scene.pause();
    
    // Launch pause UI scene
    this.scene.launch("PauseUIScene", { 
      currentLevelKey: this.scene.key
    });
  }

  setupCollisions(): void {
    // Player and boss collision (contact damage)
    utils.addOverlap(this, this.player, this.boss, 
      (player, boss) => {
        if (!this.player.isInvulnerable && !this.player.isDead && !this.player.isHurting) {
          this.player.takeDamage(enemyConfig.contactDamage.value);
          // Knockback player
          const direction = this.player.x < this.boss.x ? -1 : 1;
          this.player.setVelocityX(direction * 300);
        }
      }
    );

    // Player bullets vs boss - Temple Guardian can be damaged by regular dung throws (Stage 2)
    utils.addOverlap(this, this.bullets, this.boss,
      (bullet, boss) => {
        if ((bullet as any).readyForCollision) {
          // Play splat sound effect
          this.sound.play("improved_dung_splat", { volume: 0.3 });
          this.createDungSplatEffect(this.boss.x, this.boss.y - 30);
          
          // Check if it's a FULLY charged shot (100% charge level required)
          if ((bullet as any).penetratingShot && (bullet as any).damage >= 75) {
            // FULLY charged shots do extra damage
            let damage = 80; // High damage for fully charged shots
            this.boss.takeDamage(damage);
            // Don't destroy penetrating shots
          }
          // Check if it's a downward double jump shot - extra damage!
          else if ((bullet as any).isDoubleJumpProjectile) {
            let damage = 60; // Extra damage for downward dung shot from double jump
            this.boss.takeDamage(damage);
            this.showExtraDamageEffect(this.boss.x, this.boss.y - 60);
            bullet.destroy();
          }
          else {
            // Regular shots do normal damage to Temple Guardian
            this.boss.takeDamage(40); // Good damage for regular shots
            bullet.destroy();
          }
        }
      }
    );

    // Boss bullets vs player
    utils.addOverlap(this, this.enemyBullets, this.player,
      (bullet, player) => {
        if (!this.player.isInvulnerable && !this.player.isDead && !this.player.isHurting) {
          this.player.takeDamage(enemyConfig.rangedDamage.value);
          bullet.destroy();
        }
      }
    );

    // Player melee vs boss
    utils.addOverlap(this, this.player.meleeTrigger, this.boss,
      (trigger, boss) => {
        if (this.player.isThrowing && !this.player.currentMeleeTargets.has(this.boss)) {
          this.player.currentMeleeTargets.add(this.boss);
          this.boss.takeDamage(60); // Higher damage for boss fight
          
          // Knockback boss
          const direction = this.boss.x < this.player.x ? -1 : 1;
          this.boss.setVelocityX(direction * 150);
        }
      }
    );

    // Boss melee vs player
    utils.addOverlap(this, this.boss.meleeTrigger, this.player,
      (trigger, player) => {
        if (this.boss.isAttacking && !this.player.isInvulnerable && !this.player.isDead && !this.player.currentMeleeTargets.has(this.boss)) {
          this.player.currentMeleeTargets.add(this.boss);
          this.player.takeDamage(enemyConfig.meleeDamage.value * 1.5); // Boss does more damage
          
          // Knockback player
          const direction = this.player.x < this.boss.x ? -1 : 1;
          this.player.setVelocityX(direction * 300);
        }
      }
    );

    // Set world bounds collision
    this.player.setCollideWorldBounds(true);
    this.boss.setCollideWorldBounds(true);
  }

  startBossMusic(): void {
    this.bossMusic = this.sound.add("boss_battle_music", {
      volume: 0.6,
      loop: true
    });
    this.bossMusic.play();
  }

  checkBossDefeated(): void {
    if (this.boss && (this.boss.isDead || this.boss.health <= 0) && !this.bossDefeated) {
      this.bossDefeated = true;
      this.onBossDefeated();
    }
  }

  onBossDefeated(): void {
    // Stop boss music
    if (this.bossMusic) {
      this.bossMusic.stop();
    }

    // Stop the background music from the previous level (TempleCourtYardLevel2Scene) if it's still playing
    const previousLevelMusic = this.sound.get('temple_courtyard_music');
    if (previousLevelMusic && previousLevelMusic.isPlaying) {
      previousLevelMusic.stop();
    }

    // Give player new power - increase throwing speed/damage
    // Give player new power - unlock charge shot
    this.player.canChargeShot = true;
    localStorage.setItem('charge_shot_unlocked', 'true'); // Save to localStorage

    // Show power-up message
    this.showPowerUpMessage("Charge Dung Shot Unlocked!", "You can now charge your dung shots!");

    // Delay before victory
    this.time.delayedCall(3000, () => {
      // Check if this was the last level
      if (LevelManager.isLastLevel("TempleCourtYardLevel2Scene")) {
        this.scene.launch("GameCompleteUIScene", { 
          currentLevelKey: "TempleCourtYardLevel2Scene"
        });
      } else {
        this.scene.launch("BossVictoryUIScene", { 
          currentLevelKey: "TempleCourtYardLevel2Scene",
          abilityInfo: {
            name: "Charge Dung Shot",
            description: "Hold SPACE to charge up a mighty dung shot!",
            details: "Charged shots are larger, more powerful, and can penetrate through multiple enemies!"
          }
        });
      }
    });
  }

  showExtraDamageEffect(x: number, y: number): void {
    // Create "EXTRA DAMAGE!" text effect
    const extraDamageText = this.add.text(x, y, "EXTRA DAMAGE!", {
      fontFamily: "RetroPixel",
      fontSize: "24px",
      color: "#FF4500",
      stroke: "#000000",
      strokeThickness: 2
    });
    
    extraDamageText.setOrigin(0.5);
    
    // Animate the extra damage text
    this.tweens.add({
      targets: extraDamageText,
      y: extraDamageText.y - 80,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 1000,
      ease: "Power2",
      onComplete: () => {
        extraDamageText.destroy();
      }
    });
  }

  showPowerUpMessage(title: string, description: string): void {
    // Create power-up notification
    const messageContainer = this.add.container(576, 300);
    
    const bg = this.add.rectangle(0, 0, 600, 200, 0x000000, 0.8);
    const titleText = this.add.text(0, -50, title, {
      fontFamily: "RetroPixel",
      fontSize: "32px",
      color: "#8B4513",
      align: "center"
    }).setOrigin(0.5);
    
    const descText = this.add.text(0, 0, description, {
      fontFamily: "RetroPixel",
      fontSize: "20px",
      color: "#FFFFFF",
      align: "center",
      wordWrap: { width: 550 }
    }).setOrigin(0.5);

    messageContainer.add([bg, titleText, descText]);

    // Animate message
    this.tweens.add({
      targets: messageContainer,
      alpha: { from: 0, to: 1 },
      scaleX: { from: 0.8, to: 1 },
      scaleY: { from: 0.8, to: 1 },
      duration: 500,
      ease: 'Back.easeOut'
    });

    // Auto remove after delay
    this.time.delayedCall(2500, () => {
      this.tweens.add({
        targets: messageContainer,
        alpha: 0,
        duration: 500,
        onComplete: () => {
          messageContainer.destroy();
        }
      });
    });
  }

  // Create bounce effect when attacks fail against armored boss
  createBounceEffect(x: number, y: number): void {
    // Create 4-6 white spark particles that fly outward
    const numSparks = Phaser.Math.Between(4, 6);
    
    for (let i = 0; i < numSparks; i++) {
      // Create small white spark
      const spark = this.add.image(x, y, "cow_dung_projectile");
      spark.setTint(0xFFFFFF); // Pure white color for sparks
      spark.setAlpha(0.9);
      
      // Make sparks smaller (8-12px)
      const sparkSize = Phaser.Math.Between(8, 12);
      utils.initScale(spark, { x: 0.5, y: 0.5 }, undefined, sparkSize);
      
      // Random direction and distance for each spark
      const angle = Phaser.Math.Between(0, 360);
      const distance = Phaser.Math.Between(30, 80);
      const endX = x + Math.cos(Phaser.Math.DegToRad(angle)) * distance;
      const endY = y + Math.sin(Phaser.Math.DegToRad(angle)) * distance;
      
      // Animate spark flying out quickly
      this.tweens.add({
        targets: spark,
        x: endX,
        y: endY,
        scaleX: spark.scaleX * 0.5, // Shrink as it flies
        scaleY: spark.scaleY * 0.5,
        alpha: 0,
        duration: Phaser.Math.Between(200, 400),
        ease: 'Power2',
        onComplete: () => {
          spark.destroy();
        }
      });
      
      // Add rotation to sparks
      this.tweens.add({
        targets: spark,
        rotation: Phaser.Math.Between(-360, 360) * Math.PI / 180,
        duration: Phaser.Math.Between(300, 500),
        ease: 'Linear'
      });
    }
  }

  // Create chunky dung splatter effect when dung hits target
  createDungSplatEffect(x: number, y: number): void {
    // Create 6-10 small dung chunks that splatter in different directions
    const numChunks = Phaser.Math.Between(6, 10);
    
    for (let i = 0; i < numChunks; i++) {
      // Create small dung chunk
      const chunk = this.add.image(x, y, "cow_dung_projectile");
      chunk.setTint(0x8B4513); // Saddle brown color for chunks
      
      // Make chunks larger (12-18px)
      const chunkSize = Phaser.Math.Between(12, 18);
      utils.initScale(chunk, { x: 0.5, y: 0.5 }, undefined, chunkSize);
      chunk.setAlpha(0.9);
      
      // Random direction and distance for each chunk
      const angle = Phaser.Math.Between(0, 360);
      const distance = Phaser.Math.Between(40, 120);
      const endX = x + Math.cos(Phaser.Math.DegToRad(angle)) * distance;
      const endY = y + Math.sin(Phaser.Math.DegToRad(angle)) * distance;
      
      // Animate chunk flying out
      this.tweens.add({
        targets: chunk,
        x: endX,
        y: endY,
        scaleX: chunk.scaleX * 0.7, // Shrink as it flies
        scaleY: chunk.scaleY * 0.7,
        alpha: 0.3,
        duration: Phaser.Math.Between(300, 500),
        ease: 'Power2',
        onComplete: () => {
          // Final fade out
          this.tweens.add({
            targets: chunk,
            alpha: 0,
            duration: 800,
            ease: 'Linear',
            onComplete: () => {
              chunk.destroy();
            }
          });
        }
      });
      
      // Add slight rotation to each chunk
      this.tweens.add({
        targets: chunk,
        rotation: Phaser.Math.Between(-180, 180) * Math.PI / 180,
        duration: Phaser.Math.Between(400, 700),
        ease: 'Linear'
      });
    }
  }
}