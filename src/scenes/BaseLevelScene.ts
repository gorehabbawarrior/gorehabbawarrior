import Phaser from "phaser";
import * as utils from "../utils";
import { LevelManager } from "../LevelManager";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { DungSlingerEnemy } from "../DungSlingerEnemy";
import { HealthPowerup } from "../HealthPowerup";
import { enemyConfig } from "../gameConfig.json";

export abstract class BaseLevelScene extends Phaser.Scene {
  // Scene properties
  gameCompleted: boolean = false;
  mapWidth: number = 0;
  mapHeight: number = 0;
  
  // Game objects
  player!: GorehabbaWarrior;
  enemies!: Phaser.GameObjects.Group;
  enemyMeleeTriggers!: Phaser.GameObjects.Group;
  bullets!: Phaser.GameObjects.Group;
  enemyBullets!: Phaser.GameObjects.Group;
  decorations!: Phaser.GameObjects.Group;
  powerups!: Phaser.GameObjects.Group;
  landmines!: Phaser.GameObjects.Group;
  
  // Input controls
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  spaceKey!: Phaser.Input.Keyboard.Key;
  shiftKey!: Phaser.Input.Keyboard.Key;
  tabKey!: Phaser.Input.Keyboard.Key;
  escapeKey!: Phaser.Input.Keyboard.Key;
  
  // Map objects
  map!: Phaser.Tilemaps.Tilemap;
  groundTileset!: Phaser.Tilemaps.Tileset;
  groundLayer!: Phaser.Tilemaps.TilemapLayer;

  // Background
  backgrounds: Phaser.GameObjects.Image[] = [];

  // Audio
  backgroundMusic!: Phaser.Sound.BaseSound;

  constructor(config: string | Phaser.Types.Scenes.SettingsConfig) {
    super(config);
  }

  // Common creation method
  createBaseElements(): void {
    // Initialize gameCompleted flag
    this.gameCompleted = false;

    // Set map size
    this.setupMapSize();

    // Create background
    this.createBackground();

    // Create map
    this.createTileMap();

    // Create decoration elements
    this.decorations = this.add.group();
    this.createDecorations();

    // First create game object groups
    this.enemies = this.add.group();
    this.enemyMeleeTriggers = this.add.group();
    this.bullets = this.add.group();
    this.enemyBullets = this.add.group();
    this.powerups = this.add.group();
    this.landmines = this.add.group();

    // Create player
    this.createPlayer();

    // Create enemies
    this.createEnemies();

    // Set camera
    this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.cameras.main.startFollow(this.player);
    this.cameras.main.setLerp(0.1, 0.1);

    // Set world boundaries (disable bottom boundary collision for side-scrollers)
    this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight, true, true, true, false);

    // Create input controls
    this.setupInputs();

    // Setup base collisions
    this.setupBaseCollisions();

    // Show UI, pass current scene Key
    this.scene.launch("UIScene", { gameSceneKey: this.scene.key });

    // Play background music
    this.playBackgroundMusic();
  }

  setupBaseCollisions(): void {
    // Setup world bounds collision
    this.setupWorldBounds();
    
    // Setup ground collisions
    this.setupGroundCollisions();
    
    // Setup contact damage between player and enemies
    this.setupContactDamage();
    
    // Setup melee attack collisions
    this.setupMeleeCollisions();
    
    // Setup ranged combat collisions
    this.setupRangedCombat();
    
    // Setup landmine collisions
    this.setupLandmineCollisions();
  }

  setupInputs(): void {
    // Create input controls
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

  // Setup world bounds collision for player and enemies
  setupWorldBounds(): void {
    this.player.setCollideWorldBounds(true);
    
    this.enemies.children.entries.forEach(enemy => {
      (enemy as any).setCollideWorldBounds(true);
    });
  }

  // Setup collision between characters and ground
  setupGroundCollisions(): void {
    utils.addCollider(this, this.player, this.groundLayer);
    utils.addCollider(this, this.enemies, this.groundLayer);
  }

  // Setup contact damage between player and enemies
  setupContactDamage(): void {
    // Contact damage between player and enemies
    utils.addOverlap(
      this,
      this.player,
      this.enemies,
      (player: any, enemy: any) => {
        // No response if objects are inactive or if player is invulnerable, hurt, or dead
        if (!player.active || !enemy.active || player.isInvulnerable || player.isHurting || player.isDead) {
          return;
        }
        // No response if enemy is dead
        if (enemy.isDead) {
          return;
        }
        
        // Calculate knockback direction
        const knockbackDirection = player.x < enemy.x ? -1 : 1;
        const knockbackForce = 200;
        
        // Apply knockback
        player.setVelocityX(knockbackDirection * knockbackForce);
        
        // Deal damage to player using config value
        player.takeDamage(enemyConfig.contactDamage.value);
      }
    );

    // Player collects powerups
    utils.addOverlap(
      this,
      this.player,
      this.powerups,
      (player: any, powerup: HealthPowerup) => {
        // No response if objects are inactive or if player is dead
        if (!player.active || !powerup.active || player.isDead) return;
        
        // Collect the powerup
        powerup.collect(player);
      }
    );
  }

  // Setup melee attack collisions
  setupMeleeCollisions(): void {
    // Player melee attack vs enemies (if player has melee capabilities)
    if (this.player.meleeTrigger) {
      utils.addOverlap(
        this,
        this.player.meleeTrigger,
        this.enemies,
        (trigger: any, enemy: any) => {
          if (!trigger.active || !enemy.active || enemy.isDead) return;
          if (!this.player.isThrowing || this.player.currentMeleeTargets.has(enemy)) return;
          // Also check if enemy is already dying to prevent hitting during death animation
          if (enemy.fsm && enemy.fsm.state === "dying") return;
          
          // Add enemy to attacked list
          this.player.currentMeleeTargets.add(enemy);
          
          // Calculate knockback direction
          const knockbackDirection = this.player.facingDirection === "right" ? 1 : -1;
          const knockbackForce = 300;
          
          // Apply knockback to enemy
          enemy.setVelocityX(knockbackDirection * knockbackForce);
          
          // Deal damage to enemy
          enemy.takeDamage(40);
        }
      );
    }

    // Enemy melee attacks vs player
    utils.addOverlap(
      this,
      this.enemyMeleeTriggers,
      this.player,
      (trigger: any, player: any) => {
        if (!trigger.active || !player.active || player.isDead) return;
        if (player.isInvulnerable || player.isHurting) return;
        
        const enemy = trigger.owner;
        if (!enemy || !enemy.active || enemy.isDead || !enemy.isAttacking) return;
        
        // Calculate knockback direction
        const knockbackDirection = enemy.facingDirection === "right" ? 1 : -1;
        const knockbackForce = 250;
        
        // Apply knockback to player
        player.setVelocityX(knockbackDirection * knockbackForce);
        
        // Deal damage to player using config value
        player.takeDamage(enemyConfig.meleeDamage.value);
      }
    );
  }

  // Setup ranged combat collisions
  setupRangedCombat(): void {
    // Player bullets vs enemies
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

    // Enemy bullets vs player
    utils.addOverlap(
      this,
      this.enemyBullets,
      this.player,
      (bullet: any, player: any) => {
        // No response if player is invulnerable, hurt, or dead, or if objects are inactive
        if (player.isInvulnerable || player.isHurting || player.isDead || !bullet.active || !player.active) {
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
        
        // Deal damage to player using config value
        player.takeDamage(enemyConfig.rangedDamage.value);
      }
    );

    // Bullets vs ground (destroy on contact)
    utils.addCollider(
      this,
      this.bullets,
      this.groundLayer,
      (bullet: any) => {
        if (bullet.active) {
          bullet.destroy();
        }
      }
    );

    utils.addCollider(
      this,
      this.enemyBullets,
      this.groundLayer,
      (bullet: any) => {
        if (bullet.active) {
          bullet.destroy();
        }
      }
    );
  }

  // Setup landmine collisions
  setupLandmineCollisions(): void {
    // Enemies step on landmines - enhanced detection for flying enemies
    utils.addOverlap(
      this,
      this.landmines,
      this.enemies,
      (landmine: any, enemy: any) => {
        if (!landmine.active || !enemy.active || enemy.isDead) return;
        if (!landmine.isArmed) return;
        
        // For flying enemies, check if they're within trigger distance
        const enemyObj = enemy as any;
        const distance = Phaser.Math.Distance.Between(landmine.x, landmine.y, enemyObj.x, enemyObj.y);
        const triggerDistance = 60; // Larger trigger distance for flying enemies
        
        if (distance <= triggerDistance) {
          // Explode landmine
          this.explodeLandmine(landmine, enemy);
        }
      }
    );

    // Landmines collide with ground
    utils.addCollider(this, this.landmines, this.groundLayer);
  }

  // Explode landmine and damage nearby enemies
  explodeLandmine(landmine: any, triggeringEnemy?: any): void {
    if (!landmine.active) return;
    
    // Play warning sound first
    this.sound.play("turd_landmine_warning", { volume: 0.3 });
    
    // Very small delay before explosion for almost instant detonation
    this.time.delayedCall(50, () => {
      if (!landmine.active) return;
      
      // Play unique explosion sound
      this.sound.play("turd_landmine_explosion", { volume: 0.5 });
      
      // Create large explosion effect
      this.createLandmineExplosionEffect(landmine.x, landmine.y);
      
      // Damage all nearby enemies
      const explosionRadius = landmine.explosionRadius || 80;
      const flyingEnemyRadius = explosionRadius * 1.5; // Larger radius for flying enemies
      
      this.enemies.children.entries.forEach(enemy => {
        const enemySprite = enemy as any;
        if (!enemy.active || enemySprite.isDead) return;
        
        const distance = Phaser.Math.Distance.Between(landmine.x, landmine.y, enemySprite.x, enemySprite.y);
        
        // Check if enemy is within explosion radius (use larger radius for flying enemies)
        const isFlying = enemySprite.constructor.name === 'FlyingCowEnemy';
        const effectiveRadius = isFlying ? flyingEnemyRadius : explosionRadius;
        
        if (distance <= effectiveRadius) {
          // Damage enemy
          enemySprite.takeDamage(landmine.damage || 60);
          
          // Strong knockback effect
          const angle = Phaser.Math.Angle.Between(landmine.x, landmine.y, enemySprite.x, enemySprite.y);
          const knockbackForce = 600; // Increased knockback for landmine
          const knockbackX = Math.cos(angle) * knockbackForce;
          const knockbackY = Math.sin(angle) * knockbackForce;
          
          enemySprite.setVelocity(knockbackX, knockbackY);
        }
      });
      
      // Destroy landmine
      landmine.destroy();
    });
  }

  // Create landmine explosion visual effect
  createLandmineExplosionEffect(x: number, y: number): void {
    // Create large explosion sprite
    const explosion = this.add.image(x, y, "turd_landmine_explosion");
    utils.initScale(explosion, { x: 0.5, y: 0.5 }, undefined, 120, 1.0, 1.0);
    explosion.setAlpha(0.9);
    
    // Explosion animation - scale up and fade out
    this.tweens.add({
      targets: explosion,
      scaleX: explosion.scaleX * 1.5,
      scaleY: explosion.scaleY * 1.5,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => {
        explosion.destroy();
      }
    });
    
    // Add screen shake effect for dramatic impact
    this.cameras.main.shake(300, 0.02);
  }

  // Create explosion visual effect (legacy for other explosions)
  createExplosionEffect(x: number, y: number): void {
    // Create multiple explosion particles
    for (let i = 0; i < 8; i++) {
      const particle = this.add.image(x, y, "cow_dung_projectile");
      particle.setTint(0xFF4500); // Orange-red explosion color
      
      // Random direction and speed
      const angle = (i * 45) + Phaser.Math.Between(-20, 20);
      const distance = Phaser.Math.Between(40, 80);
      const endX = x + Math.cos(Phaser.Math.DegToRad(angle)) * distance;
      const endY = y + Math.sin(Phaser.Math.DegToRad(angle)) * distance;
      
      // Animate explosion particle
      this.tweens.add({
        targets: particle,
        x: endX,
        y: endY,
        scaleX: 0.1,
        scaleY: 0.1,
        alpha: 0,
        duration: 400,
        ease: 'Power2',
        onComplete: () => {
          particle.destroy();
        }
      });
    }
  }

  // Common update method
  baseUpdate(time: number, delta: number): void {
    // Update player
    this.player.update(time, delta, this.cursors, this.spaceKey, this.shiftKey, this.tabKey);

    // Update enemies
    this.enemies.children.entries.forEach(enemy => {
      if (enemy.active) {
        // Update method exists on all enemy types
        (enemy as any).update(time, delta);
      }
    });

    // Update powerups
    this.powerups.children.entries.forEach(powerup => {
      if (powerup.active) {
        (powerup as any).update(time, delta);
      }
    });

    // Update bouncing dung blobs
    this.enemyBullets.children.entries.forEach(bullet => {
      if (bullet.active && (bullet as any).update) {
        (bullet as any).update(time, delta);
      }
    });

    // Clean up projectiles that have left the visible screen bounds
    this.cleanupOffScreenProjectiles();

    // Enemy defeat logic removed
  }

  // Clean up projectiles that have left the visible screen bounds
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
  }

  // Enemy defeat logic removed - level progression now handled manually

  // Create parallax background
  createBackground(): void {
    const backgroundKey = "indian_festival_background";
    
    // Calculate how many backgrounds we need to tile horizontally
    const bgImage = this.textures.get(backgroundKey).getSourceImage();
    const bgWidth = bgImage.width;
    const bgHeight = bgImage.height;
    
    // Calculate scale to fit map height
    const scale = this.mapHeight / bgHeight;
    const scaledBgWidth = bgWidth * scale;
    
    // Calculate how many background images we need to cover the map width
    const numBGs = Math.ceil(this.mapWidth / scaledBgWidth);
    
    // Create background images
    for (let i = 0; i < numBGs; i++) {
      const bg = this.add.image(i * scaledBgWidth, 0, backgroundKey);
      bg.setOrigin(0, 0);
      bg.setScale(scale);
      bg.setScrollFactor(0.2); // Parallax effect
      this.backgrounds.push(bg);
    }
  }

  // Play background music
  playBackgroundMusic(): void {
    const musicKey = this.getBackgroundMusicKey();
    this.backgroundMusic = this.sound.add(musicKey, {
      volume: 0.6,
      loop: true
    });
    this.backgroundMusic.play();
  }

  // Abstract method for subclasses to override
  getBackgroundMusicKey(): string {
    return "festival_theme"; // Default fallback
  }

  // Create chunky dung splatter effect when dung hits target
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

  // Create dung chunks that fall to ground and stick briefly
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
            y: endY,
            duration: 150, // Reduced from 300ms
            ease: 'Power2',
            onComplete: () => {
              // Start fading immediately - no delay for 0.5 second total
              this.tweens.add({
                targets: chunk,
                alpha: 0,
                scaleX: chunk.scaleX * 0.5,
                scaleY: chunk.scaleY * 0.5,
                duration: 250, // Remaining time: 500ms - 100ms - 150ms = 250ms
                ease: 'Linear',
                onComplete: () => {
                  chunk.destroy();
                }
              });
            }
          });
        }
      });
      
      // Add slight rotation to each chunk - adjusted duration to match total effect time
      this.tweens.add({
        targets: chunk,
        rotation: Phaser.Math.Between(-90, 90) * Math.PI / 180,
        duration: 500, // Total effect duration
        ease: 'Linear'
      });
    }
  }

  // Abstract methods that subclasses need to override
  abstract setupMapSize(): void;
  abstract createPlayer(): void;
  abstract createEnemies(): void;
  abstract createTileMap(): void;
  abstract createDecorations(): void;
}