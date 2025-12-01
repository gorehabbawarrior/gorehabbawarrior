import Phaser from "phaser";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { MountainLord } from "../MountainLord";
import * as utils from "../utils";
import { LevelManager } from "../LevelManager";
import { enemyConfig } from "../gameConfig.json";

export class MountainBossScene extends Phaser.Scene {
  private player!: GorehabbaWarrior;
  private boss!: MountainLord;
  private bullets!: Phaser.GameObjects.Group;
  private enemyBullets!: Phaser.GameObjects.Group;
  private landmines!: Phaser.GameObjects.Group;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private shiftKey!: Phaser.Input.Keyboard.Key;
  private escapeKey!: Phaser.Input.Keyboard.Key;
  private bossMusic!: Phaser.Sound.BaseSound;
  private bossDefeated: boolean = false;

  constructor() {
    super({ key: "MountainBossScene" });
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
    this.landmines = this.add.group();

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

    // Clean up projectiles that have left the visible screen bounds
    this.cleanupOffScreenProjectiles();

    // Check if boss is defeated
    this.checkBossDefeated();
  }

  createBackground(): void {
    // Create mountain fortress boss arena background
    const bg = this.add.image(0, 0, "mountain_fortress_background");
    bg.setOrigin(0, 0);
    
    // Scale to fit arena
    const scaleX = 1152 / bg.width;
    const scaleY = 768 / bg.height;
    const scale = Math.max(scaleX, scaleY); // Cover the entire arena
    bg.setScale(scale);

    // Create visible raised floor platform for boss arena
    const floorPlatform = this.add.rectangle(576, 680, 1152, 120, 0x4A4A4A, 1);
    floorPlatform.setStrokeStyle(4, 0x666666);
    this.physics.add.existing(floorPlatform, true); // true = static body
    
    // Store reference for collision setup
    (this as any).floorPlatform = floorPlatform;

    // Clean boss arena - no decorations to avoid distractions during boss fight
  }

  createPlayer(): void {
    // Create player in the center-left of arena, above raised floor
    this.player = new GorehabbaWarrior(this, 200, 550);
    this.player.health = this.playerInitialHealth;
    this.player.maxHealth = this.playerMaxHealth;
    this.player.canDoubleJump = this.playerCanDoubleJump;
    
    // Explicitly ensure all previously unlocked abilities are available
    // By Stage 4, player should have all abilities from previous stages
    this.player.canChargeShot = localStorage.getItem('charge_shot_unlocked') === 'true';
    this.player.canTurdLandmine = localStorage.getItem('turd_landmine_unlocked') === 'true';
    
    // Since this is Stage 4 boss, ensure landmine ability is available 
    // (it gets unlocked after Stage 3 boss defeat)
    if (!this.player.canTurdLandmine) {
      console.warn("Stage 4 Boss: Landmine ability not found in localStorage, enabling it manually");
      this.player.canTurdLandmine = true;
      localStorage.setItem('turd_landmine_unlocked', 'true');
    }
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
    (this as any).landmines = this.landmines; // Make landmines accessible to player
    
    // Create Mountain Lord boss, above raised floor
    this.boss = new MountainLord(this, 900, 550, this.enemyBullets);
    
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

    // Player bullets vs boss
    utils.addOverlap(this, this.bullets, this.boss,
      (bullet, boss) => {
        if ((bullet as any).readyForCollision) {
          // Play splat sound effect
          this.sound.play("improved_dung_splat", { volume: 0.3 });
          
          // Create visual splat effect on boss when hit by dung
          this.createDungSplatEffect(this.boss.x, this.boss.y - 30);
          
          this.boss.takeDamage(30); // Mountain Lord has more health, so less damage per shot
          bullet.destroy();
        }
      }
    );

    // Boss bullets vs player
    utils.addOverlap(this, this.enemyBullets, this.player,
      (bullet, player) => {
        if (!this.player.isInvulnerable && !this.player.isDead) {
          // Different damage for different projectile types
          let damage = enemyConfig.rangedDamage.value;
          if ((bullet as any).texture.key === "mountain_boulder") {
            damage = 50; // Boulder does more damage
          } else if ((bullet as any).texture.key === "stone_spear_projectile") {
            damage = 35; // Spear does medium damage
          } else if ((bullet as any).texture.key === "earthquake_crack_effect") {
            damage = 40; // Earthquake cracks do high damage
          }
          
          this.player.takeDamage(damage);
          bullet.destroy();
        }
      }
    );

    // Player melee vs boss
    utils.addOverlap(this, this.player.meleeTrigger, this.boss,
      (trigger, boss) => {
        if (this.player.isThrowing && !this.player.currentMeleeTargets.has(this.boss)) {
          this.player.currentMeleeTargets.add(this.boss);
          this.boss.takeDamage(50); // Mountain Lord has very high health
          
          // Knockback boss
          const direction = this.boss.x < this.player.x ? -1 : 1;
          this.boss.setVelocityX(direction * 150); // Less knockback for heavier boss
        }
      }
    );

    // Boss melee vs player (Mountain Lord melee attacks)
    if (this.boss.meleeTrigger) {
      utils.addOverlap(this, this.boss.meleeTrigger, this.player,
        (trigger, player) => {
          if (this.boss.isAttacking && !this.player.isInvulnerable && !this.player.isDead) {
            let damage = 45; // High base melee damage
            if (this.boss.currentAttack === "earthquakeStomp") {
              damage = 55; // Earthquake stomp does maximum damage
            }
            
            this.player.takeDamage(damage);
            
            // Strong knockback from Mountain Lord
            const direction = this.player.x < this.boss.x ? -1 : 1;
            this.player.setVelocityX(direction * 350);
          }
        }
      );
    }

    // Landmine vs boss collision (extra damage to Mountain Lord)
    utils.addOverlap(this, this.landmines, this.boss,
      (landmine, boss) => {
        if ((landmine as any).isArmed) {
          // Play explosion sound
          this.sound.play("turd_landmine_explosion", { volume: 0.4 });
          
          // Create explosion effect
          this.createLandmineExplosion(landmine.x, landmine.y);
          
          // Deal extra damage to Mountain Lord (120 damage vs normal 60)
          this.boss.takeDamage(120);
          
          // Strong knockback effect
          const direction = this.boss.x < landmine.x ? -1 : 1;
          this.boss.setVelocityX(direction * 200);
          
          // Destroy landmine
          landmine.destroy();
        }
      }
    );

    // No ground tiles in boss arena - landmines will stay on the arena floor

    // Set world bounds collision to prevent walking off screen edges
    this.player.setCollideWorldBounds(true);
    this.boss.setCollideWorldBounds(true);
    
    // Set collision with raised floor platform
    utils.addCollider(this, this.player, (this as any).floorPlatform);
    utils.addCollider(this, this.boss, (this as any).floorPlatform);
    
    // Landmine collision with raised floor platform
    utils.addCollider(this, this.landmines, (this as any).floorPlatform);
    
    // Set collision for future landmines added to the group
    this.landmines.on('add', (event: any, landmine: any) => {
      if (landmine.body) {
        // Add collision with raised floor platform for new landmines
        utils.addCollider(this, landmine, (this as any).floorPlatform);
      }
    });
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

    // Give player final power - unlock magic TP ride
    this.player.canMagicTPRide = true;
    localStorage.setItem('magic_tp_ride_unlocked', 'true'); // Save to localStorage

    // Mark level as completed
    localStorage.setItem(`level_completed_MountainFortLevel4Scene`, 'true');

    // Use standard boss victory screen first
    this.time.delayedCall(1000, () => {
      this.scene.launch("BossVictoryUIScene", { 
        currentLevelKey: "MountainFortLevel4Scene",
        abilityInfo: {
          name: "Magic TP Ride",
          description: "Press TAB to ride on toilet paper!",
          details: "Ride toilet paper to reach new heights and cross dangerous gaps!"
        },
        isPreFinalBoss: true // Special flag to indicate this leads to final boss
      });
    });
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

  createLandmineExplosion(x: number, y: number): void {
    // Create explosion visual effect using the correct landmine explosion asset
    const explosion = this.add.sprite(x, y, "turd_landmine_explosion");
    utils.initScale(explosion, { x: 0.5, y: 0.5 }, undefined, 120);
    
    // Animate explosion
    this.tweens.add({
      targets: explosion,
      scaleX: 2.5,
      scaleY: 2.5,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => explosion.destroy()
    });
    
    // Screen shake for landmine explosion
    this.cameras.main.shake(200, 0.03);
  }

  cleanupOffScreenProjectiles(): void {
    const camera = this.cameras.main;
    const buffer = 200; // Extra buffer beyond screen edges
    
    // Get camera bounds with buffer
    const leftBound = camera.scrollX - buffer;
    const rightBound = camera.scrollX + camera.width + buffer;
    const topBound = camera.scrollY - buffer;
    const bottomBound = camera.scrollY + camera.height + buffer;
    
    // Clean up player bullets
    this.bullets.children.entries.forEach(bullet => {
      const bulletObj = bullet as any;
      if (bullet.active && 
          (bulletObj.x < leftBound || bulletObj.x > rightBound || 
           bulletObj.y < topBound || bulletObj.y > bottomBound)) {
        bullet.destroy();
      }
    });
    
    // Clean up enemy bullets
    this.enemyBullets.children.entries.forEach(bullet => {
      const bulletObj = bullet as any;
      if (bullet.active && 
          (bulletObj.x < leftBound || bulletObj.x > rightBound || 
           bulletObj.y < topBound || bulletObj.y > bottomBound)) {
        bullet.destroy();
      }
    });

    // Clean up landmines that fall off the world
    this.landmines.children.entries.forEach(landmine => {
      const landmineObj = landmine as any;
      if (landmine.active && landmineObj.y > camera.scrollY + camera.height + buffer) {
        landmine.destroy();
      }
    });
  }
}