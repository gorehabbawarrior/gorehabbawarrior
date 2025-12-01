import Phaser from "phaser";
import { BaseLevelScene } from "./BaseLevelScene";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { DoctorDung } from "../DoctorDung";
import { FlyingCowEnemy } from "../FlyingCowEnemy";
import * as utils from "../utils";

export class FactoryBossScene extends BaseLevelScene {
  public boss!: DoctorDung;
  public bossBullets!: Phaser.GameObjects.Group;
  public conveyorBelts!: Phaser.GameObjects.Group;
  declare public landmines: Phaser.GameObjects.Group;
  declare public backgroundMusic: Phaser.Sound.BaseSound;
  public factoryAmbienceSound!: Phaser.Sound.BaseSound;
  
  // Input controls
  declare cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  declare spaceKey: Phaser.Input.Keyboard.Key;
  declare shiftKey: Phaser.Input.Keyboard.Key;
  declare tabKey: Phaser.Input.Keyboard.Key;
  declare escapeKey: Phaser.Input.Keyboard.Key;
  
  // Player state from previous level
  private playerInitialHealth: number = 100;
  private playerMaxHealth: number = 100;
  private playerCanDoubleJump: boolean = false;

  constructor() {
    super({
      key: "FactoryBossScene",
    });
  }

  init(data: any) {
    // Restore player state from data
    this.playerInitialHealth = data.playerHealth || 100;
    this.playerMaxHealth = data.playerMaxHealth || 100;
    this.playerCanDoubleJump = data.canDoubleJump !== undefined ? data.canDoubleJump : false;
  }

  create(): void {
    // Create landmines group
    this.landmines = this.add.group();
    
    // Setup controls FIRST - before creating player
    this.setupControls();
    
    // Create basic game elements (this will call playBackgroundMusic automatically)
    this.createBaseElements();

    // Add factory ambience sound
    this.factoryAmbienceSound = this.sound.add("factory_ambience", {
      volume: 0.2,
      loop: true
    });
    this.factoryAmbienceSound.play();

    // Conveyor belts removed - flat arena design
  }
  
  // Setup input controls
  setupControls(): void {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.tabKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // Handle escape key to pause game
    this.escapeKey.on("down", () => {
      this.pauseGame();
    });
  }

  update(time: number, delta: number): void {
    // Call base update method (this already updates the player)
    this.baseUpdate(time, delta);

    // No conveyor belts to update in flat arena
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

  // Set map size method - must match factory boss level dimensions
  setupMapSize(): void {
    this.mapWidth = 35 * 64; // 2240px
    this.mapHeight = 20 * 64; // 1280px
  }

  // Override to return the correct background music key for Doctor Dung boss fight
  getBackgroundMusicKey(): string {
    return "doctor_dung_boss_theme";
  }

  // Create background
  createBackground(): void {
    // Use the epic Doctor Dung boss arena background
    const bg = this.add.image(0, 0, "doctor_dung_boss_arena_background");
    bg.setOrigin(0, 0);
    
    // Calculate scale to fit map height while maintaining aspect ratio
    const scaleY = this.mapHeight / bg.height;
    bg.setScale(scaleY, scaleY);
    
    // If background width is less than map width after scaling, tile it horizontally
    const scaledBgWidth = bg.width * scaleY;
    if (scaledBgWidth < this.mapWidth) {
      const tilesNeeded = Math.ceil(this.mapWidth / scaledBgWidth);
      for (let i = 1; i < tilesNeeded; i++) {
        const bgTile = this.add.image(i * scaledBgWidth, 0, "doctor_dung_boss_arena_background");
        bgTile.setOrigin(0, 0);
        bgTile.setScale(scaleY, scaleY);
        bgTile.setScrollFactor(0.2);
      }
    }
    
    // Set parallax scrolling
    bg.setScrollFactor(0.2);
  }

  // Create tile map
  createTileMap(): void {
    // Create visible factory floor platforms using rectangles since tileset is missing
    this.createFactoryFloorPlatforms();
  }

  createFactoryFloorPlatforms(): void {
    // Create a simple flat arena floor for Doctor Dung boss fight
    const floorColor = 0x444444; // Dark gray industrial floor
    
    // Main ground floor platform - full width, flat arena
    const mainFloor = this.add.rectangle(17.5 * 64, 19 * 64, 35 * 64, 2 * 64, floorColor, 1);
    mainFloor.setStrokeStyle(4, 0x777777);
    this.physics.add.existing(mainFloor, true);
    
    // Create invisible side walls to prevent falling off
    const leftWall = this.add.rectangle(-32, this.mapHeight / 2, 64, this.mapHeight, 0x000000, 0);
    leftWall.setVisible(false);
    this.physics.add.existing(leftWall, true);
    
    const rightWall = this.add.rectangle(this.mapWidth + 32, this.mapHeight / 2, 64, this.mapHeight, 0x000000, 0);
    rightWall.setVisible(false);
    this.physics.add.existing(rightWall, true);

    // Store platforms for collision setup - only ground level platforms remain
    (this as any).factoryPlatforms = [mainFloor, leftWall, rightWall];
  }

  // Create decorations
  createDecorations(): void {
    // No decorations in boss fight room for clean gameplay experience
  }

  // Create player
  createPlayer(): void {
    // Place player at the left side of the flat arena
    const spawnX = 5 * 64; // 5 tiles from left
    const spawnY = 18 * 64; // On the ground level
    
    this.player = new GorehabbaWarrior(this, spawnX, spawnY);
    
    // Always give player full health for final boss fight
    this.player.health = this.player.maxHealth;
    
    console.log(`Doctor Dung Boss Fight: Player health restored to full (${this.player.health}/${this.player.maxHealth})`);
    
    // Don't override abilities - let the player constructor handle localStorage reading
    // This allows developer mode (Shift+D) to work properly by reading unlocked abilities
    // The constructor already correctly reads from localStorage, so no need to override
  }

  // Create enemies (boss)
  createEnemies(): void {
    // Create boss bullets group
    this.bossBullets = this.add.group();
    
    // Make landmines accessible to player
    (this as any).landmines = this.landmines;
    
    // Create Doctor Dung boss at the right side of the flat arena
    const bossX = 30 * 64; // 30 tiles from left (right side of arena)
    const bossY = 18 * 64; // On the ground level
    
    this.boss = new DoctorDung(this, bossX, bossY);
    this.enemies.add(this.boss);
    
    // Add a flying cow enemy to make the boss fight more challenging  
    const flyingCow = new FlyingCowEnemy(this, 15 * 64, 10 * 64, this.enemyBullets);
    this.enemies.add(flyingCow);
  }



  // Setup base collisions (override to add boss-specific collisions)
  setupBaseCollisions(): void {
    // Override world bounds to enable ALL boundaries (including bottom) for boss room
    this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight, true, true, true, true);
    
    // Setup world bounds collision for player and boss
    this.setupWorldBounds();
    
    // Setup platform collisions first
    this.setupPlatformCollisions();
    
    // Setup boss bullet collisions
    this.setupBossBulletCollisions();
    
    // Setup landmine collisions
    this.setupLandmineCollisions();
    
    // Setup ranged combat collisions (for Flying Cow bullets vs player, and player bullets vs Flying Cow)
    this.setupRangedCombat();
    
    // Setup standard enemy collisions
    this.setupStandardCollisions();
  }

  // Override setupWorldBounds to ensure boss also has world bounds collision  
  setupWorldBounds(): void {
    this.player.setCollideWorldBounds(true);
    
    // Ensure boss and all enemies have world bounds collision
    this.enemies.children.entries.forEach(enemy => {
      (enemy as any).setCollideWorldBounds(true);
    });
    
    // Specifically ensure boss has world bounds collision
    if (this.boss) {
      this.boss.setCollideWorldBounds(true);
    }
  }

  setupPlatformCollisions(): void {
    // Player collision with factory platforms
    (this as any).factoryPlatforms.forEach((platform: Phaser.GameObjects.Rectangle) => {
      utils.addCollider(this, this.player, platform);
      utils.addCollider(this, this.enemies, platform);
    });
  }

  // Setup boss bullet collisions
  setupBossBulletCollisions(): void {
    // Boss bullets hit player
    utils.addOverlap(
      this,
      this.player,
      this.bossBullets,
      (player, bullet) => {
        if (!this.player.isInvulnerable && !this.player.isDead && this.boss.health > 0) {
          // Check if it's a dung flask
          if (bullet.constructor.name === 'DungFlask') {
            // Handle flask collision with player
            (bullet as any).handlePlayerCollision(player);
          } else {
            // Regular bullet
            bullet.destroy();
            this.player.takeDamage(40);
          }
        }
      }
    );

    // Boss bullets hit platforms
    (this as any).factoryPlatforms.forEach((platform: Phaser.GameObjects.Rectangle) => {
      utils.addCollider(
        this,
        this.bossBullets,
        platform,
        (bullet) => {
          // Check if it's a dung flask
          if (bullet.constructor.name === 'DungFlask') {
            // Flask will handle ground collision in its update method
            // No need to destroy it here
          } else {
            // Regular bullet
            bullet.destroy();
          }
        }
      );
    });

    // Player bullets hit boss
    utils.addOverlap(
      this,
      this.bullets,
      this.boss,
      (bullet, boss) => {
        if ((bullet as any).readyForCollision) {
          // Get bullet damage and check if it's a max charged shot (75 damage)
          const bulletDamage = (bullet as any).damage || 25;
          const isMaxChargedShot = bulletDamage === 75;
          
          console.log(`🎯 Bullet hit Doctor Dung! Damage: ${bulletDamage}, Max Charged: ${isMaxChargedShot}`);
          
          bullet.destroy();
          this.boss.takeDamage(bulletDamage, isMaxChargedShot);
        }
      }
    );
  }

  // Setup ranged combat collisions (copied from BaseLevelScene)
  setupRangedCombat(): void {
    // Player bullets vs enemies (includes Flying Cow)
    utils.addOverlap(
      this,
      this.bullets,
      this.enemies,
      (bullet: any, enemy: any) => {
        if (enemy.isDead || !bullet.active || !enemy.active) return;
        
        // Check if bullet is ready for collision
        if (!bullet.readyForCollision) return;
        
        // Check if this enemy was already hit by this bullet (for penetrating shots)
        if (bullet.hitEnemies && bullet.hitEnemies.has(enemy)) return;
        
        // Also check if enemy is already dying to prevent hitting during death animation
        if (enemy.fsm && enemy.fsm.state === "dying") return;
        
        // Play splat sound effect
        this.sound.play("improved_dung_splat", { volume: 0.3 });
        
        // Create visual splat effect on enemy when hit by dung
        this.createDungSplatEffect(enemy.x, enemy.y - 30);
        
        // Handle penetrating shots
        if (bullet.penetratingShot) {
          // Mark this enemy as hit by this bullet
          if (!bullet.hitEnemies) {
            bullet.hitEnemies = new Set();
          }
          bullet.hitEnemies.add(enemy);
          
          // Deal damage based on bullet damage property
          const damage = bullet.damage || 50;
          enemy.takeDamage(damage);
          
          // Don't destroy bullet - it can hit more enemies
        } else {
          // Regular bullet - destroy immediately
          bullet.destroy();
          
          // Deal damage 
          const damage = bullet.damage || 25;
          enemy.takeDamage(damage);
        }
      }
    );

    // Enemy bullets vs player (Flying Cow attacks)
    utils.addOverlap(
      this,
      this.enemyBullets,
      this.player,
      (bullet: any, player: any) => {
        // No response if player is invulnerable, hurt, or dead, or if objects are inactive, or if boss is dead
        if (player.isInvulnerable || player.isHurting || player.isDead || !bullet.active || !player.active || this.boss.health <= 0) {
          return;
        }
        
        // Critical fix: Don't process collision if bullet isn't ready yet
        if (!bullet.readyForCollision) {
          return;
        }
        
        // Store velocity before destroying bullet
        const bulletVelocityX = bullet.body ? bullet.body.velocity.x : 0;
        
        // Play splat sound effect
        this.sound.play("improved_dung_splat", { volume: 0.3 });
        
        // Create visual splat effect on player when hit by dung
        this.createDungSplatEffect(player.x, player.y - 30);
        
        // Destroy bullet
        bullet.destroy();
        
        // Calculate knockback direction
        const knockbackDirection = bulletVelocityX > 0 ? 1 : -1;
        const knockbackForce = 150;
        
        // Apply knockback
        player.setVelocityX(knockbackDirection * knockbackForce);
        
        // Deal damage to player
        player.takeDamage(25); // Flying Cow dung damage
      }
    );

    // Bullets vs platforms (destroy on contact)
    (this as any).factoryPlatforms.forEach((platform: Phaser.GameObjects.Rectangle) => {
      utils.addCollider(
        this,
        this.bullets,
        platform,
        (bullet: any) => {
          if (bullet.active) {
            bullet.destroy();
          }
        }
      );

      utils.addCollider(
        this,
        this.enemyBullets,
        platform,
        (bullet: any) => {
          if (bullet.active) {
            bullet.destroy();
          }
        }
      );
    });
  }

  setupStandardCollisions(): void {
    // Player melee vs boss
    utils.addOverlap(this, this.player.meleeTrigger, this.boss,
      (trigger, boss) => {
        if (this.player.isThrowing && !this.player.currentMeleeTargets.has(this.boss)) {
          this.player.currentMeleeTargets.add(this.boss);
          this.boss.takeDamage(50);
          
          // Knockback boss
          const direction = this.boss.x < this.player.x ? -1 : 1;
          this.boss.setVelocityX(direction * 150);
        }
      }
    );

    // Contact damage between player and enemies (includes Flying Cow)
    utils.addOverlap(this, this.player, this.enemies,
      (player, enemy) => {
        if (!this.player.isInvulnerable && !this.player.isDead && this.boss.health > 0) {
          this.player.takeDamage(30);
          // Knockback player
          const direction = this.player.x < enemy.x ? -1 : 1;
          this.player.setVelocityX(direction * 200);
        }
      }
    );
  }

  // Setup landmine collisions
  setupLandmineCollisions(): void {
    // Landmine collision with platforms so they don't fall through
    (this as any).factoryPlatforms.forEach((platform: Phaser.GameObjects.Rectangle) => {
      utils.addCollider(this, this.landmines, platform);
    });

    // Landmine vs boss collision (extra damage to Doctor Dung)
    utils.addOverlap(this, this.landmines, this.boss,
      (landmine, boss) => {
        if ((landmine as any).isArmed) {
          // Play explosion sound
          this.sound.play("turd_landmine_explosion", { volume: 0.4 });
          
          // Create explosion effect
          this.createLandmineExplosion(landmine.x, landmine.y);
          
          // Deal massive damage to Doctor Dung (150 damage - equivalent to double damage)
          // Pass true for isMaxChargedShot and "landmine" source to trigger landmine double damage visual effects
          this.boss.takeDamage(150, true, "landmine");
          
          // Strong knockback effect
          const direction = this.boss.x < landmine.x ? -1 : 1;
          this.boss.setVelocityX(direction * 250);
          
          // Destroy landmine
          landmine.destroy();
        }
      }
    );

    // Landmine vs flying cow collision (explosive damage to aerial enemies)
    utils.addOverlap(this, this.landmines, this.enemies,
      (landmine, enemy) => {
        // Check if landmine is armed and enemy is a flying cow
        if ((landmine as any).isArmed && (enemy as any).constructor.name === 'FlyingCowEnemy') {
          // Play explosion sound
          this.sound.play("turd_landmine_explosion", { volume: 0.4 });
          
          // Create explosion effect
          this.createLandmineExplosion(landmine.x, landmine.y);
          
          // Deal significant damage to flying cow (100 damage)
          (enemy as any).takeDamage(100);
          
          // Strong knockback effect for flying enemies
          const direction = enemy.x < landmine.x ? -1 : 1;
          enemy.setVelocityX(direction * 200);
          enemy.setVelocityY(-150); // Upward knockback for flying enemies
          
          // Destroy landmine
          landmine.destroy();
        }
      }
    );

    // Set collision for future landmines added to the group
    this.landmines.on('add', (event: any, landmine: any) => {
      if (landmine.body) {
        // Add collision with all factory platforms for new landmines
        (this as any).factoryPlatforms.forEach((platform: Phaser.GameObjects.Rectangle) => {
          utils.addCollider(this, landmine, platform);
        });
      }
    });
  }

  // Create landmine explosion effect
  createLandmineExplosion(x: number, y: number): void {
    // Create explosion sprite
    const explosion = this.add.image(x, y, "turd_landmine_explosion");
    utils.initScale(explosion, { x: 0.5, y: 0.5 }, undefined, 128);
    explosion.setOrigin(0.5);
    
    // Animate explosion
    this.tweens.add({
      targets: explosion,
      scaleX: explosion.scaleX * 2,
      scaleY: explosion.scaleY * 2,
      alpha: { from: 1, to: 0 },
      duration: 600,
      ease: 'Power2',
      onComplete: () => {
        explosion.destroy();
      }
    });

    // Create explosion particles
    for (let i = 0; i < 8; i++) {
      const particle = this.add.image(x, y, "cow_dung_projectile");
      particle.setTint(0x8B4513); // Brown explosion chunks
      utils.initScale(particle, { x: 0.5, y: 0.5 }, undefined, 16);
      
      // Random direction and distance
      const angle = (i / 8) * 360 + Phaser.Math.Between(-20, 20);
      const distance = Phaser.Math.Between(60, 120);
      const endX = x + Math.cos(Phaser.Math.DegToRad(angle)) * distance;
      const endY = y + Math.sin(Phaser.Math.DegToRad(angle)) * distance;
      
      // Animate particles flying out
      this.tweens.add({
        targets: particle,
        x: endX,
        y: endY,
        alpha: 0,
        duration: 800,
        ease: 'Power2',
        onComplete: () => {
          particle.destroy();
        }
      });
    }
  }

  // Override checkEnemiesDefeated to handle boss victory
  checkEnemiesDefeated(): void {
    // Check if boss is defeated
    if (this.boss && this.boss.isDead && !this.gameCompleted) {
      this.gameCompleted = true;
      
      // Stop factory ambience
      this.factoryAmbienceSound?.stop();
      // Stop background music
      this.backgroundMusic?.stop();
      
      console.log("Final Boss Defeated! Game Complete!");
      // The boss will handle launching GameCompleteUIScene in its death state
    }
  }

  // Create chunky dung splatter effect when dung hits target (copied from BaseLevelScene)
  createDungSplatEffect(x: number, y: number): void {
    // Create main splatter VFX animation at impact point
    const splatVFX = this.add.sprite(x, y, "improved_dung_splatter_vfx_frame1");
    utils.initScale(splatVFX, { x: 0.5, y: 1.0 }, undefined, 100);
    splatVFX.setOrigin(0.5, 1.0);
    
    // Play the improved splatter animation
    splatVFX.play("improved_dung_splatter_vfx_anim");
    
    // Play improved dung splat sound effect
    this.sound.play("improved_dung_splat", { volume: 0.4 });
    
    // Destroy VFX after animation completes
    splatVFX.once('animationcomplete', () => {
      splatVFX.destroy();
    });

    // Create dung chunks that stick to the ground briefly
    this.createDungGroundChunks(x, y);
  }

  // Create dung chunks that fall to ground and stick briefly (copied from BaseLevelScene)
  createDungGroundChunks(centerX: number, centerY: number): void {
    const numChunks = Phaser.Math.Between(4, 8);
    
    for (let i = 0; i < numChunks; i++) {
      // Create small dung chunk
      const chunk = this.add.image(centerX, centerY, "cow_dung_projectile");
      chunk.setTint(0x654321); // Darker brown for ground chunks
      
      // Make chunks smaller for ground sticking effect
      const chunkSize = Phaser.Math.Between(8, 14);
      utils.initScale(chunk, { x: 0.5, y: 0.5 }, undefined, chunkSize);
      chunk.setAlpha(0.9);
      
      // Random direction and shorter distance for ground chunks
      const angle = Phaser.Math.Between(0, 360);
      const distance = Phaser.Math.Between(20, 60);
      const endX = centerX + Math.cos(Phaser.Math.DegToRad(angle)) * distance;
      const endY = centerY + Math.sin(Phaser.Math.DegToRad(angle)) * distance;
      
      // Animate chunk flying out with arc motion - faster timing for 0.5 second total effect
      this.tweens.add({
        targets: chunk,
        x: endX,
        y: endY - 15, // Smaller arc for faster effect
        duration: 100, // Reduced from 200ms
        ease: 'Power2',
        onComplete: () => {
          // Fall down to ground quickly
          this.tweens.add({
            targets: chunk,
            y: endY + 10, // Drop to ground
            duration: 100, // Quick fall
            ease: 'Power2',
            onComplete: () => {
              // Stick briefly then fade away
              this.tweens.add({
                targets: chunk,
                alpha: 0,
                scaleX: chunk.scaleX * 0.7,
                scaleY: chunk.scaleY * 0.7,
                duration: 300, // Brief stick time
                ease: 'Linear',
                onComplete: () => {
                  chunk.destroy();
                }
              });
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

  // Override base update to check for player death and stop music
  baseUpdate(time: number, delta: number): void {
    // Call parent base update
    super.baseUpdate(time, delta);
    
    // Update dung flasks
    this.bossBullets.children.entries.forEach((bullet: any) => {
      if (bullet.constructor.name === 'DungFlask' && bullet.update) {
        bullet.update();
      }
    });
    
    // Check if player died - stop all music
    if (this.player && this.player.isDead) {
      if (this.backgroundMusic && this.backgroundMusic.isPlaying) {
        this.backgroundMusic.stop();
      }
      if (this.factoryAmbienceSound && this.factoryAmbienceSound.isPlaying) {
        this.factoryAmbienceSound.stop();
      }
    }
  }
}