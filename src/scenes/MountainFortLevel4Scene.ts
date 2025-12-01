import Phaser from "phaser";
import { BaseLevelScene } from "./BaseLevelScene";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { DungSlingerEnemy } from "../DungSlingerEnemy";
import { RangoliArtistEnemy } from "../RangoliArtistEnemy";
import { DholPlayerEnemy } from "../DholPlayerEnemy";
import { FlyingCowEnemy } from "../FlyingCowEnemy";
import * as utils from "../utils";

export class MountainFortLevel4Scene extends BaseLevelScene {
  private toiletPortal!: Phaser.GameObjects.Image;
  private toiletTrigger!: Phaser.GameObjects.Zone;
  private bossMusic!: Phaser.Sound.BaseSound;
  private bossFightStarted: boolean = false;

  private toiletFlushSound!: Phaser.Sound.BaseSound;
  private splashSound!: Phaser.Sound.BaseSound;
  
  constructor() {
    super({
      key: "MountainFortLevel4Scene",
    });
  }

  create(): void {
    // Create basic game elements
    this.createBaseElements();
    
    // Setup toilet portal interaction
    this.setupToiletPortal();
  }

  update(time: number, delta: number): void {
    // Call base update method
    this.baseUpdate(time, delta);
    
    // Check toilet portal interaction
    this.checkToiletPortalInteraction();
    
    // Check toilet teleportation with Shift key
    this.checkToiletTeleportation();
  }

  // Set map size method - challenging mountain fortress level
  setupMapSize(): void {
    this.mapWidth = 450 * 64; // 450 tiles * 64px per tile = 28800px (longest level)
    this.mapHeight = 30 * 64; // 30 tiles * 64px per tile = 1920px (tallest level)
  }

  // Create tile map
  createTileMap(): void {
    // Create the tilemap
    this.map = this.make.tilemap({ key: "mountain_fort_level_4" });
    
    // Add the tileset - using mountain stone tileset for this level
    this.groundTileset = this.map.addTilesetImage("mountain_stone_ground", "mountain_stone_ground");
    
    // Create the ground layer
    this.groundLayer = this.map.createLayer("Ground", this.groundTileset);
    
    // Set collision for all tiles except empty tiles (index -1)
    this.groundLayer.setCollisionByExclusion([-1]);
  }

  // Create player
  createPlayer(): void {
    // Player starts at the base of the mountain
    const playerX = 3 * 64; // 3 tiles from left edge
    const playerY = 27 * 64; // Near the bottom of the tall level
    
    this.player = new GorehabbaWarrior(this, playerX, playerY);
  }

  // Create enemies
  createEnemies(): void {
    // Mountain fortress has the most challenging enemies
    
    // Base camp guards
    const base1 = new DungSlingerEnemy(this, 20 * 64, 27 * 64);
    this.enemies.add(base1);
    
    const base2 = new RangoliArtistEnemy(this, 35 * 64, 27 * 64);
    this.enemies.add(base2);
    
    const base3 = new DholPlayerEnemy(this, 50 * 64, (27 * 64) - 64);
    this.enemies.add(base3);

    // First ascent guards (multiple platforms)
    const ascent1 = new DungSlingerEnemy(this, 75 * 64, 24 * 64);
    this.enemies.add(ascent1);
    
    const ascent2 = new RangoliArtistEnemy(this, 95 * 64, 21 * 64);
    this.enemies.add(ascent2);
    
    const ascent3 = new DholPlayerEnemy(this, 115 * 64, (18 * 64) - 64);
    this.enemies.add(ascent3);
    
    const ascent4 = new DungSlingerEnemy(this, 135 * 64, 15 * 64);
    this.enemies.add(ascent4);

    // Mid-mountain fortress walls
    const wall1 = new RangoliArtistEnemy(this, 160 * 64, 12 * 64);
    this.enemies.add(wall1);
    
    const wall2 = new DholPlayerEnemy(this, 180 * 64, (12 * 64) - 64);
    this.enemies.add(wall2);
    
    const wall3 = new DungSlingerEnemy(this, 200 * 64, 12 * 64);
    this.enemies.add(wall3);
    
    const wall4 = new RangoliArtistEnemy(this, 220 * 64, 12 * 64);
    this.enemies.add(wall4);

    // Upper towers (improved jump progression)
    const tower1 = new DholPlayerEnemy(this, 250 * 64, (10 * 64) - 64);
    this.enemies.add(tower1);
    
    const tower2 = new DungSlingerEnemy(this, 265 * 64, 8 * 64);
    this.enemies.add(tower2);
    
    const tower3 = new RangoliArtistEnemy(this, 280 * 64, 6 * 64);
    this.enemies.add(tower3);
    
    const tower4 = new DholPlayerEnemy(this, 295 * 64, (4 * 64) - 64);
    this.enemies.add(tower4);

    // Peak fortress guards (improved positioning)
    const peak1 = new DungSlingerEnemy(this, 315 * 64, 4 * 64);
    this.enemies.add(peak1);
    
    const peak2 = new RangoliArtistEnemy(this, 335 * 64, 6 * 64);
    this.enemies.add(peak2);
    
    const peak3 = new DholPlayerEnemy(this, 355 * 64, (8 * 64) - 64);
    this.enemies.add(peak3);

    // Extended peak fortress guards (filling the gap in second half)
    const extendedPeak1 = new RangoliArtistEnemy(this, 365 * 64, 4 * 64);
    this.enemies.add(extendedPeak1);
    
    const extendedPeak2 = new DungSlingerEnemy(this, 385 * 64, 4 * 64);
    this.enemies.add(extendedPeak2);

    // Final descent to boss chamber (gentler slope)
    const descent1 = new DungSlingerEnemy(this, 400 * 64, 8 * 64);
    this.enemies.add(descent1);
    
    const descent2 = new RangoliArtistEnemy(this, 410 * 64, 11 * 64);
    this.enemies.add(descent2);

    // Boss chamber guards (accessible from descent)
    const chamber1 = new DholPlayerEnemy(this, 415 * 64, (22 * 64) - 64);
    this.enemies.add(chamber1);
    
    const chamber2 = new DungSlingerEnemy(this, 425 * 64, 25 * 64);
    this.enemies.add(chamber2);
    
    const chamber3 = new RangoliArtistEnemy(this, 435 * 64, 25 * 64);
    this.enemies.add(chamber3);

    // Additional enemies in final quarter (requested by user)
    const finalQuarter1 = new DungSlingerEnemy(this, 385 * 64, 16 * 64);
    this.enemies.add(finalQuarter1);
    
    const finalQuarter2 = new RangoliArtistEnemy(this, 405 * 64, 20 * 64);
    this.enemies.add(finalQuarter2);

    // Flying Cow Enemies - unique to Stage 4!
    // Base camp aerial patrol
    const flyingCow1 = new FlyingCowEnemy(this, 25 * 64, 22 * 64, this.enemyBullets);
    this.enemies.add(flyingCow1);
    
    // Ascent aerial defenders
    const flyingCow2 = new FlyingCowEnemy(this, 85 * 64, 19 * 64, this.enemyBullets);
    this.enemies.add(flyingCow2);
    
    const flyingCow3 = new FlyingCowEnemy(this, 125 * 64, 13 * 64, this.enemyBullets);
    this.enemies.add(flyingCow3);
    
    // Mid-mountain aerial patrol
    const flyingCow4 = new FlyingCowEnemy(this, 175 * 64, 7 * 64, this.enemyBullets);
    this.enemies.add(flyingCow4);
    
    const flyingCow5 = new FlyingCowEnemy(this, 215 * 64, 7 * 64, this.enemyBullets);
    this.enemies.add(flyingCow5);
    
    // Peak aerial guards
    const flyingCow6 = new FlyingCowEnemy(this, 275 * 64, 1 * 64, this.enemyBullets);
    this.enemies.add(flyingCow6);
    
    const flyingCow7 = new FlyingCowEnemy(this, 305 * 64, 1 * 64, this.enemyBullets);
    this.enemies.add(flyingCow7);
    
    // Boss chamber aerial sentries
    const flyingCow8 = new FlyingCowEnemy(this, 385 * 64, 15 * 64, this.enemyBullets);
    this.enemies.add(flyingCow8);
    
    const flyingCow9 = new FlyingCowEnemy(this, 405 * 64, 20 * 64, this.enemyBullets);
    this.enemies.add(flyingCow9);
  }

  // Create decorations
  createDecorations(): void {
    // All decorations removed for cleaner gameplay experience
    
    // Create toilet portal at the end (reduced size)
    this.toiletPortal = this.add.image(440 * 64, 23 * 64, "giant_toilet_portal");
    utils.initScale(this.toiletPortal, { x: 0.5, y: 1.0 }, undefined, 120);
    
    // Create toilet interaction trigger
    this.toiletTrigger = utils.createTrigger(this, this, 440 * 64, 23 * 64, 80, 90);
  }

  setupToiletPortal(): void {

    
    // Initialize toilet sounds
    this.toiletFlushSound = this.sound.add("toilet_flush", { volume: 0.5 });
    this.splashSound = this.sound.add("splash_effect", { volume: 0.4 });
  }
  
  checkToiletPortalInteraction(): void {
    // Check if player is near toilet portal
    if (this.player && this.toiletPortal) {
      const distance = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        this.toiletPortal.x, this.toiletPortal.y
      );
      
      // If close to toilet portal, show visual feedback (always ready in Megaman-style)
      if (distance < 120) {
        // Portal is always active - red tint and ready for teleportation
        this.toiletPortal.setTint(0xFF0000); // Red tint when ready
      } else {
        this.toiletPortal.clearTint();
      }
    }
  }
  
  // Override base collision setup to add Flying Cow specific collisions
  setupBaseCollisions(): void {
    // Call parent collision setup
    super.setupBaseCollisions();
    
    // Flying cow milk vs player
    utils.addOverlap(this, this.enemyBullets, this.player,
      (bullet, player) => {
        // Check if this is a milk projectile
        if ((bullet as any).texture.key === "milk_projectile" && (bullet as any).readyForCollision && !this.player.isInvulnerable && !this.player.isDead) {
          this.player.takeDamage(25); // Milk splash damage
          
          // Create milk splash effect
          const splashEffect = this.add.sprite(bullet.x, bullet.y, "water_splash_vfx");
          utils.initScale(splashEffect, { x: 0.5, y: 0.5 }, undefined, 60);
          splashEffect.play("water_splash_anim");
          splashEffect.once('animationcomplete', () => {
            splashEffect.destroy();
          });
          
          bullet.destroy();
        }
      }
    );
  }

  checkToiletTeleportation(): void {
    // Check if player is touching the toilet trigger and pressing Shift
    if (this.toiletTrigger && this.player && this.player.shiftKey) {
      const isPlayerInToilet = this.physics.overlap(this.player, this.toiletTrigger);
      
      if (isPlayerInToilet && Phaser.Input.Keyboard.JustDown(this.player.shiftKey)) {
        // In Megaman-style, can always go to boss without defeating all enemies
        this.teleportToBossFight();
      }
    }
  }
  
  teleportToBossFight(): void {
    // Play toilet flush sound
    this.toiletFlushSound.play();
    
    // Create splash effect
    this.createSplashEffect();
    
    // Disable player controls temporarily
    this.player.setVelocity(0, 0);
    
    // Stop current level music
    if (this.backgroundMusic && this.backgroundMusic.isPlaying) {
      this.backgroundMusic.stop();
    }
    
    // Fade screen and teleport to boss room
    this.cameras.main.fadeOut(1000, 50, 50, 50);
    
    this.time.delayedCall(1000, () => {
      // Launch boss scene for Mountain level (Mountain Lord)
      this.scene.start("MountainBossScene", {
        playerHealth: this.player.health,
        playerMaxHealth: this.player.maxHealth,
        canDoubleJump: this.player.canDoubleJump
      });
    });
  }
  
  createSplashEffect(): void {
    // Create water splash VFX at toilet location
    const splash = this.add.image(this.toiletPortal.x, this.toiletPortal.y, "water_splash_vfx");
    utils.initScale(splash, { x: 0.5, y: 1.0 }, undefined, 80);
    
    // Play splash sound
    this.splashSound.play();
    
    // Animate splash effect
    this.tweens.add({
      targets: splash,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 500,
      ease: 'Power2',
      onComplete: () => {
        splash.destroy();
      }
    });
  }

  
  getBackgroundMusicKey(): string {
    return "mountain_fortress_music";
  }

  // Override the background creation to use mountain background
  createBackground(): void {
    // Use stage_select_background with darker tint to create unique mountain fortress atmosphere
    const backgroundKey = "stage_select_background";
    
    // Calculate how many backgrounds we need to tile horizontally
    const bgImage = this.textures.get(backgroundKey).getSourceImage();
    const bgWidth = bgImage.width;
    const bgHeight = bgImage.height;
    
    // Calculate scale to fit map height
    const scale = this.mapHeight / bgHeight;
    const scaledBgWidth = bgWidth * scale;
    
    // Calculate how many background images we need to cover the map width
    const numBGs = Math.ceil(this.mapWidth / scaledBgWidth) + 1;
    
    // Create background images with dark tint for mountain fortress atmosphere
    for (let i = 0; i < numBGs; i++) {
      const bg = this.add.image(i * scaledBgWidth, 0, backgroundKey);
      bg.setOrigin(0, 0);
      bg.setScale(scale);
      bg.setScrollFactor(0.15); // Mountain parallax
      bg.setTint(0x606060); // Dark gray tint for mountain fortress atmosphere
      this.backgrounds.push(bg);
    }
  }
}