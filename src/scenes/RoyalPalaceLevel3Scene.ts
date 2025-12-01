import Phaser from "phaser";
import { BaseLevelScene } from "./BaseLevelScene";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { DungSlingerEnemy } from "../DungSlingerEnemy";
import { RangoliArtistEnemy } from "../RangoliArtistEnemy";
import { DholPlayerEnemy } from "../DholPlayerEnemy";
import * as utils from "../utils";

export class RoyalPalaceLevel3Scene extends BaseLevelScene {
  private toiletPortal!: Phaser.GameObjects.Image;
  private toiletTrigger!: Phaser.GameObjects.Zone;

  private bossFightStarted: boolean = false;

  private toiletFlushSound!: Phaser.Sound.BaseSound;
  private splashSound!: Phaser.Sound.BaseSound;
  
  constructor() {
    super({
      key: "RoyalPalaceLevel3Scene",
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

  // Set map size method - use temple level dimensions since we're using temple tilemap
  setupMapSize(): void {
    // Use same dimensions as temple level since we're using temple_courtyard_level_2 tilemap
    this.mapWidth = 350 * 64; // 350 tiles * 64px per tile = 22400px
    this.mapHeight = 20 * 64; // 20 tiles * 64px per tile = 1280px
  }

  // Create tile map
  createTileMap(): void {
    // Use proper royal palace tilemap and tileset
    this.map = this.make.tilemap({ key: "royal_palace_level_3" });
    this.groundTileset = this.map.addTilesetImage("royal_marble_ground", "royal_marble_ground");
    
    // Create the ground layer
    this.groundLayer = this.map.createLayer("Ground", this.groundTileset);
    
    // Set collision for all tiles except empty tiles (index -1)
    this.groundLayer.setCollisionByExclusion([-1]);
  }

  // Create player
  createPlayer(): void {
    // Use same starting position as temple level since we're using temple tilemap
    const playerX = 2 * 64; // 2 tiles from left edge
    const playerY = 18 * 64; // On top of starting ground platform (temple level ground)
    
    this.player = new GorehabbaWarrior(this, playerX, playerY);
  }

  // Create enemies
  createEnemies(): void {
    // Royal Palace guards positioned on temple level platforms
    
    // Starting area guards (on ground level)
    const guard1 = new DholPlayerEnemy(this, 15 * 64, (18 * 64) - 64);
    this.enemies.add(guard1);
    
    const guard2 = new RangoliArtistEnemy(this, 25 * 64, 18 * 64);
    this.enemies.add(guard2);

    // Temple platform guards (using temple level platform positions)
    const platform1 = new DungSlingerEnemy(this, 35 * 64, 15 * 64);
    this.enemies.add(platform1);
    
    const platform2 = new DholPlayerEnemy(this, 55 * 64, (13 * 64) - 64);
    this.enemies.add(platform2);
    
    const platform3 = new RangoliArtistEnemy(this, 80 * 64, 10 * 64);
    this.enemies.add(platform3);
    
    const platform4 = new DungSlingerEnemy(this, 105 * 64, 7 * 64);
    this.enemies.add(platform4);

    // High platform guards
    const high1 = new DholPlayerEnemy(this, 130 * 64, (4 * 64) - 64);
    this.enemies.add(high1);
    
    const high2 = new RangoliArtistEnemy(this, 140 * 64, 4 * 64);
    this.enemies.add(high2);
    
    // Descent guards
    const descent1 = new DungSlingerEnemy(this, 160 * 64, 7 * 64);
    this.enemies.add(descent1);
    
    const descent2 = new DholPlayerEnemy(this, 185 * 64, (10 * 64) - 64);
    this.enemies.add(descent2);

    // Mid-level guards
    const mid1 = new RangoliArtistEnemy(this, 210 * 64, 18 * 64);
    this.enemies.add(mid1);
    
    const mid2 = new DungSlingerEnemy(this, 220 * 64, 18 * 64);
    this.enemies.add(mid2);

    // Challenge ascent guards
    const ascent1 = new DholPlayerEnemy(this, 240 * 64, (15 * 64) - 64);
    this.enemies.add(ascent1);
    
    const ascent2 = new RangoliArtistEnemy(this, 260 * 64, 12 * 64);
    this.enemies.add(ascent2);
    
    const ascent3 = new DungSlingerEnemy(this, 280 * 64, 9 * 64);
    this.enemies.add(ascent3);
    
    const ascent4 = new DholPlayerEnemy(this, 305 * 64, (6 * 64) - 64);
    this.enemies.add(ascent4);

    // Final guards before boss
    const final1 = new RangoliArtistEnemy(this, 325 * 64, 18 * 64);
    this.enemies.add(final1);
    
    const final2 = new DungSlingerEnemy(this, 335 * 64, 18 * 64);
    this.enemies.add(final2);
  }

  // Create decorations
  createDecorations(): void {
    // Royal palace themed decorations based on actual map layout
    
    // Starting platform decorations
    utils.createDecoration(this, this.decorations, "royal_banners_variant_1", 5 * 64, 20 * 64, 120);
    utils.createDecoration(this, this.decorations, "golden_vases_variant_1", 15 * 64, 20 * 64, 80);
    
    // First ascending platform
    utils.createDecoration(this, this.decorations, "marble_pillars_variant_1", 35 * 64, 17 * 64, 150);
    utils.createDecoration(this, this.decorations, "royal_banners_variant_2", 40 * 64, 17 * 64, 120);
    
    // Second platform group
    utils.createDecoration(this, this.decorations, "golden_vases_variant_2", 65 * 64, 15 * 64, 80);
    utils.createDecoration(this, this.decorations, "marble_pillars_variant_2", 75 * 64, 15 * 64, 150);
    
    // High royal balcony
    utils.createDecoration(this, this.decorations, "royal_banners_variant_1", 110 * 64, 9 * 64, 120);
    utils.createDecoration(this, this.decorations, "golden_vases_variant_1", 125 * 64, 9 * 64, 80);
    utils.createDecoration(this, this.decorations, "marble_pillars_variant_1", 135 * 64, 9 * 64, 150);
    
    // Upper chambers platform
    utils.createDecoration(this, this.decorations, "royal_banners_variant_2", 165 * 64, 9 * 64, 120);
    utils.createDecoration(this, this.decorations, "golden_vases_variant_2", 175 * 64, 9 * 64, 80);
    
    // Throne room descent
    utils.createDecoration(this, this.decorations, "marble_pillars_variant_2", 205 * 64, 12 * 64, 150);
    utils.createDecoration(this, this.decorations, "royal_banners_variant_1", 215 * 64, 12 * 64, 120);
    
    // Main throne area
    utils.createDecoration(this, this.decorations, "golden_vases_variant_1", 250 * 64, 20 * 64, 80);
    utils.createDecoration(this, this.decorations, "marble_pillars_variant_1", 265 * 64, 20 * 64, 150);
    utils.createDecoration(this, this.decorations, "royal_banners_variant_2", 280 * 64, 20 * 64, 120);
    
    // Final ascent to portal
    utils.createDecoration(this, this.decorations, "golden_vases_variant_2", 315 * 64, 14 * 64, 80);
    utils.createDecoration(this, this.decorations, "marble_pillars_variant_2", 325 * 64, 14 * 64, 150);
    
    // Create toilet portal at the portal platform - positioned above ground
    this.toiletPortal = this.add.image(347 * 64, 16 * 64, "giant_toilet_portal");
    utils.initScale(this.toiletPortal, { x: 0.5, y: 1.0 }, undefined, 120);
    
    // Create toilet interaction trigger - positioned above ground
    this.toiletTrigger = utils.createTrigger(this, this, 347 * 64, 16 * 64, 80, 90);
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
      
      // If close to toilet portal, show visual feedback
      if (distance < 120) {
        // Portal is always active - red tint and ready for teleportation
        this.toiletPortal.setTint(0xFF0000); // Red tint when ready
      } else {
        this.toiletPortal.clearTint();
      }
    }
  }
  
  checkToiletTeleportation(): void {
    // Check if player is touching the toilet trigger and pressing Shift
    if (this.toiletTrigger && this.player && this.player.shiftKey) {
      const isPlayerInToilet = this.physics.overlap(this.player, this.toiletTrigger);
      
      if (isPlayerInToilet && Phaser.Input.Keyboard.JustDown(this.player.shiftKey)) {
        // Toilet portal is always available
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
    this.cameras.main.fadeOut(1000, 100, 50, 0);
    
    this.time.delayedCall(1000, () => {
      // Launch boss scene for Royal Palace level (Royal Emperor)
      this.scene.start("RoyalBossScene", {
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
    return "royal_palace_serene_music";
  }

  // Override the background creation to use palace background
  createBackground(): void {
    // Use stage_select_background with golden tint to create unique royal palace atmosphere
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
    
    // Create background images with golden tint for royal atmosphere
    for (let i = 0; i < numBGs; i++) {
      const bg = this.add.image(i * scaledBgWidth, 0, backgroundKey);
      bg.setOrigin(0, 0);
      bg.setScale(scale);
      bg.setScrollFactor(0.25); // Royal palace parallax
      bg.setTint(0xFFD700); // Golden tint for royal atmosphere
      this.backgrounds.push(bg);
    }
  }
}