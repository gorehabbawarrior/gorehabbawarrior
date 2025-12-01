import Phaser from "phaser";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { RoyalEmperor } from "../RoyalEmperor";
import * as utils from "../utils";
import { LevelManager } from "../LevelManager";
import { enemyConfig } from "../gameConfig.json";

export class RoyalBossScene extends Phaser.Scene {
  private player!: GorehabbaWarrior;
  private boss!: RoyalEmperor;
  private bullets!: Phaser.GameObjects.Group;
  private enemyBullets!: Phaser.GameObjects.Group;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private shiftKey!: Phaser.Input.Keyboard.Key;
  private escapeKey!: Phaser.Input.Keyboard.Key;
  private bossMusic!: Phaser.Sound.BaseSound;
  private bossDefeated: boolean = false;

  constructor() {
    super({ key: "RoyalBossScene" });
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
      this.boss.update(time, delta, this.player);
    }

    // Check if boss is defeated
    this.checkBossDefeated();
  }

  createBackground(): void {
    // Create royal palace boss arena background
    const bg = this.add.rectangle(0, 0, 1152, 768, 0x4B0082);
    bg.setOrigin(0, 0);

    // Add royal decorative elements
    for (let i = 0; i < 3; i++) {
      const pot = this.add.image(
        200 + i * 400,
        700,
        "ceremonial_pots_variant_2"
      );
      utils.initScale(pot, { x: 0.5, y: 1.0 }, undefined, 70);
    }

    // Add royal banners
    const leftBanner = this.add.image(50, 300, "festival_banners_variant_1");
    utils.initScale(leftBanner, { x: 0.5, y: 0.5 }, undefined, 120);
    
    const rightBanner = this.add.image(1102, 300, "festival_banners_variant_2");
    utils.initScale(rightBanner, { x: 0.5, y: 0.5 }, undefined, 120);

    // Add golden rangoli pattern in center
    const centerPattern = this.add.image(576, 650, "rangoli_patterns_variant_1");
    utils.initScale(centerPattern, { x: 0.5, y: 1.0 }, undefined, 40);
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
    
    // Create Royal Emperor boss
    this.boss = new RoyalEmperor(this, 900, 600, this.enemyBullets);
    
    // Add boss to enemies group
    enemies.add(this.boss);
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
        if (!this.player.isInvulnerable && !this.player.isDead) {
          this.player.takeDamage(enemyConfig.contactDamage.value);
          // Knockback player
          const direction = this.player.x < this.boss.x ? -1 : 1;
          this.player.setVelocityX(direction * 300);
        }
      }
    );

    // Player bullets vs boss - ONLY CHARGED SHOTS CAN DAMAGE ROYAL EMPEROR (Stage 3)
    utils.addOverlap(this, this.bullets, this.boss,
      (bullet, boss) => {
        if ((bullet as any).readyForCollision) {
          // Check if it's a charged shot
          const isChargedShot = (bullet as any).penetratingShot || (bullet as any).texture.key === "charge_dung_shot";
          
          if (isChargedShot) {
            // Play splat sound effect
            this.sound.play("improved_dung_splat", { volume: 0.3 });
            
            // Create visual splat effect on boss when hit by dung
            this.createDungSplatEffect(this.boss.x, this.boss.y - 30);
            
            // Increased damage for charged shots against Royal Emperor
            this.boss.takeDamage(100); // High damage for charged shots
            bullet.destroy();
          } else {
            // Regular shots bounce off harmlessly - create bounce effect
            this.createBounceEffect(bullet.x, bullet.y);
            this.sound.play("metal_clang_bounce", { volume: 0.3 }); // Bounce sound
            bullet.destroy();
          }
        }
      }
    );

    // Boss bullets vs player
    utils.addOverlap(this, this.enemyBullets, this.player,
      (bullet, player) => {
        if (!this.player.isInvulnerable && !this.player.isDead) {
          // Different damage for different projectile types
          let damage = enemyConfig.rangedDamage.value;
          if ((bullet as any).texture.key === "royal_golden_orb") {
            damage = 40; // Golden orb does more damage
          } else if ((bullet as any).texture.key === "golden_wave_effect") {
            damage = 45; // Wave attack does high damage
          }
          
          this.player.takeDamage(damage);
          bullet.destroy();
        }
      }
    );

    // Player melee vs boss - MELEE ATTACKS HAVE NO EFFECT ON ROYAL EMPEROR
    utils.addOverlap(this, this.player.meleeTrigger, this.boss,
      (trigger, boss) => {
        if (this.player.isThrowing && !this.player.currentMeleeTargets.has(this.boss)) {
          this.player.currentMeleeTargets.add(this.boss);
          // Melee attacks don't damage Royal Emperor - create bounce effect instead
          this.createBounceEffect(this.boss.x, this.boss.y - 30);
          this.sound.play("metal_clang_bounce", { volume: 0.3 }); // Bounce sound
          
          // Knockback player instead of boss (failed attack)
          const direction = this.player.x < this.boss.x ? -1 : 1;
          this.player.setVelocityX(direction * 200);
        }
      }
    );

    // Boss melee vs player (Royal Emperor scepter slam)
    if (this.boss.meleeTrigger) {
      utils.addOverlap(this, this.boss.meleeTrigger, this.player,
        (trigger, player) => {
          if (this.boss.currentAttack === "scepterSlam" && !this.player.isInvulnerable && !this.player.isDead) {
            this.player.takeDamage(50); // Scepter slam does high damage
            
            // Strong knockback from scepter slam
            const direction = this.player.x < this.boss.x ? -1 : 1;
            this.player.setVelocityX(direction * 400);
          }
        }
      );
    }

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

    // Give player new power - unlock turd landmine
    this.player.canTurdLandmine = true;
    this.player.health = this.player.maxHealth; // Full heal
    localStorage.setItem('turd_landmine_unlocked', 'true'); // Save to localStorage

    // Show power-up message
    this.showPowerUpMessage("Turd Landmine Unlocked!", "You can now deploy explosive landmines!");

    // Delay before victory
    this.time.delayedCall(3000, () => {
      // Check if this was the last level
      if (LevelManager.isLastLevel("RoyalPalaceLevel3Scene")) {
        this.scene.launch("GameCompleteUIScene", { 
          currentLevelKey: "RoyalPalaceLevel3Scene"
        });
      } else {
        this.scene.launch("BossVictoryUIScene", { 
          currentLevelKey: "RoyalPalaceLevel3Scene",
          abilityInfo: {
            name: "Turd Landmine",
            description: "Press DOWN ARROW to deploy an explosive landmine!",
            details: "Landmines explode when enemies step on them, dealing massive damage!"
          }
        });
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
      color: "#8A2BE2",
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