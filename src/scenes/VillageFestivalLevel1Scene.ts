import Phaser from "phaser";
import { BaseLevelScene } from "./BaseLevelScene";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { DungSlingerEnemy } from "../DungSlingerEnemy";
import { RangoliArtistEnemy } from "../RangoliArtistEnemy";
import { DholPlayerEnemy } from "../DholPlayerEnemy";
import { LevelManager } from "../LevelManager";
import * as utils from "../utils";

export class VillageFestivalLevel1Scene extends BaseLevelScene {
  private toiletPortal!: Phaser.GameObjects.Image;
  private toiletTrigger!: Phaser.GameObjects.Zone;
  private bossMusic!: Phaser.Sound.BaseSound;
  private bossFightStarted: boolean = false;

  private toiletFlushSound!: Phaser.Sound.BaseSound;
  private splashSound!: Phaser.Sound.BaseSound;
  
  constructor() {
    super({
      key: "VillageFestivalLevel1Scene",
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



  // Set map size method - must match the width and height in the map asset info
  setupMapSize(): void {
    this.mapWidth = 300 * 64; // 300 tiles * 64px per tile = 19200px
    this.mapHeight = 20 * 64; // 20 tiles * 64px per tile = 1280px
  }

  // Create tile map
  createTileMap(): void {
    // Create the tilemap
    this.map = this.make.tilemap({ key: "village_festival_level_1" });
    
    // Add the tileset
    this.groundTileset = this.map.addTilesetImage("indian_village_ground", "indian_village_ground");
    
    // Create the ground layer
    this.groundLayer = this.map.createLayer("Ground", this.groundTileset);
    
    // Set collision for all tiles except empty tiles (index -1)
    this.groundLayer.setCollisionByExclusion([-1]);
  }

  // Create player
  createPlayer(): void {
    // Player starts at the beginning of the level, on the main ground platform
    // Map is 20 tiles high (1280px), so ground is likely at y=18 (tile 18), player should be on top at y=17
    const playerX = 2 * 64; // 2 tiles from left edge
    const playerY = 17 * 64; // On top of main ground platform (1088px, well above bottom)
    
    this.player = new GorehabbaWarrior(this, playerX, playerY);
  }

  // Create enemies
  createEnemies(): void {
    // Create many enemies across the much longer level
    // Distribute enemies across different platform sections
    
    // Starting area enemies
    const enemy1 = new DungSlingerEnemy(this, 15 * 64, 17 * 64);
    this.enemies.add(enemy1);
    
    const enemy2 = new DungSlingerEnemy(this, 25 * 64, 17 * 64);
    this.enemies.add(enemy2);

    // First platform section enemies (x: 35-50, y: 16)
    const enemy3 = new DungSlingerEnemy(this, 40 * 64, 16 * 64);
    this.enemies.add(enemy3);
    
    const enemy4 = new DungSlingerEnemy(this, 45 * 64, 16 * 64);
    this.enemies.add(enemy4);

    // Second platform section enemies (x: 55-70, y: 14)
    const enemy5 = new DungSlingerEnemy(this, 60 * 64, 14 * 64);
    this.enemies.add(enemy5);
    
    const enemy6 = new DungSlingerEnemy(this, 65 * 64, 14 * 64);
    this.enemies.add(enemy6);

    // Third platform section enemies (x: 75-90, y: 12)
    const enemy7 = new DungSlingerEnemy(this, 80 * 64, 12 * 64);
    this.enemies.add(enemy7);
    
    const enemy8 = new DungSlingerEnemy(this, 85 * 64, 12 * 64);
    this.enemies.add(enemy8);

    // Mid-level ground enemies (x: 95-125, y: 17)
    const enemy9 = new DungSlingerEnemy(this, 105 * 64, 17 * 64);
    this.enemies.add(enemy9);
    
    const enemy10 = new DungSlingerEnemy(this, 115 * 64, 17 * 64);
    this.enemies.add(enemy10);
    
    // Add some new enemy types to the mix
    const rangoliArtist1 = new RangoliArtistEnemy(this, 110 * 64, 17 * 64);
    this.enemies.add(rangoliArtist1);

    // Elevated challenge area enemies (x: 130-150, y: 10)
    const enemy11 = new DungSlingerEnemy(this, 135 * 64, 10 * 64);
    this.enemies.add(enemy11);
    
    const enemy12 = new DungSlingerEnemy(this, 145 * 64, 10 * 64);
    this.enemies.add(enemy12);
    
    // Add dhol player enemy (positioned ON TOP of platform, not inside it)
    const dholPlayer1 = new DholPlayerEnemy(this, 140 * 64, (10 * 64) - 64);
    this.enemies.add(dholPlayer1);

    // Upper platform chain enemies
    const enemy13 = new DungSlingerEnemy(this, 160 * 64, 8 * 64);
    this.enemies.add(enemy13);
    
    const enemy14 = new DungSlingerEnemy(this, 180 * 64, 6 * 64);
    this.enemies.add(enemy14);
    
    const enemy15 = new DungSlingerEnemy(this, 200 * 64, 4 * 64);
    this.enemies.add(enemy15);

    // Descent area enemies
    const enemy16 = new DungSlingerEnemy(this, 220 * 64, 8 * 64);
    this.enemies.add(enemy16);
    
    const enemy17 = new DungSlingerEnemy(this, 240 * 64, 12 * 64);
    this.enemies.add(enemy17);
    
    // Add more new enemy types
    const rangoliArtist2 = new RangoliArtistEnemy(this, 235 * 64, 12 * 64);
    this.enemies.add(rangoliArtist2);

    // Pre-boss area enemies
    const enemy18 = new DungSlingerEnemy(this, 260 * 64, 17 * 64);
    this.enemies.add(enemy18);
    
    const enemy19 = new DungSlingerEnemy(this, 270 * 64, 17 * 64);
    this.enemies.add(enemy19);
    
    // Final dhol player before boss (positioned ON TOP of platform, not inside it)
    const dholPlayer2 = new DholPlayerEnemy(this, 265 * 64, (17 * 64) - 64);
    this.enemies.add(dholPlayer2);
  }

  // Create decorations
  createDecorations(): void {
    // Add many decorations throughout the extended level
    
    // Starting area decorations
    utils.createDecoration(this, this.decorations, "festival_banners_variant_1", 6 * 64, 17 * 64, 100);
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_1", 10 * 64, 17 * 64, 80);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_1", 4 * 64, 17 * 64, 60);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_1", 12 * 64, 17 * 64, 20);
    
    // Platform section decorations
    utils.createDecoration(this, this.decorations, "festival_banners_variant_2", 42 * 64, 16 * 64, 100);
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_1", 37 * 64, 16 * 64, 70);
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_2", 48 * 64, 16 * 64, 80);
    
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_2", 62 * 64, 14 * 64, 60);
    utils.createDecoration(this, this.decorations, "festival_banners_variant_1", 57 * 64, 14 * 64, 100);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_2", 68 * 64, 14 * 64, 20);
    
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_2", 82 * 64, 12 * 64, 70);
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_1", 77 * 64, 12 * 64, 80);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_1", 88 * 64, 12 * 64, 60);
    
    // Mid-level ground decorations
    utils.createDecoration(this, this.decorations, "festival_banners_variant_2", 100 * 64, 17 * 64, 100);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_1", 110 * 64, 17 * 64, 20);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_2", 120 * 64, 17 * 64, 60);
    
    // Challenge area decorations
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_1", 140 * 64, 10 * 64, 70);
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_2", 133 * 64, 10 * 64, 80);
    
    // Upper platforms decorations
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_1", 165 * 64, 8 * 64, 60);
    utils.createDecoration(this, this.decorations, "festival_banners_variant_1", 185 * 64, 6 * 64, 100);
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_2", 205 * 64, 4 * 64, 70);
    
    // Descent area decorations
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_1", 225 * 64, 8 * 64, 80);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_2", 245 * 64, 12 * 64, 20);
    
    // Pre-boss area decorations
    utils.createDecoration(this, this.decorations, "festival_banners_variant_2", 265 * 64, 17 * 64, 100);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_2", 275 * 64, 17 * 64, 60);
    
    // Create toilet portal near the end (reduced size)
    this.toiletPortal = this.add.image(290 * 64, 16 * 64, "giant_toilet_portal");
    utils.initScale(this.toiletPortal, { x: 0.5, y: 1.0 }, undefined, 120); // Reasonable size
    
    // Create toilet interaction trigger
    this.toiletTrigger = utils.createTrigger(this, this, 290 * 64, 16 * 64, 80, 90);
  }

  setupToiletPortal(): void {
    // Initialize toilet sounds
    this.toiletFlushSound = this.sound.add("toilet_flush", { volume: 0.5 });
    this.splashSound = this.sound.add("splash_effect", { volume: 0.4 });
  }
  
  checkToiletTeleportation(): void {
    // Check if player is touching the toilet trigger and pressing Shift
    if (this.toiletTrigger && this.player && this.player.shiftKey) {
      const isPlayerInToilet = this.physics.overlap(this.player, this.toiletTrigger);
      
      if (isPlayerInToilet && Phaser.Input.Keyboard.JustDown(this.player.shiftKey)) {
        // No longer require enemies to be defeated - can use toilet anytime
        if (!this.bossFightStarted) {
          this.teleportToBossFight();
        }
      }
    }
  }
  
  teleportToBossFight(): void {
    // Play toilet flush sound
    this.toiletFlushSound.play();
    
    // Play splash sound effect
    this.splashSound.play();
    
    // Create splash effect
    this.createSplashEffect();
    
    // Disable player controls temporarily
    this.player.setVelocity(0, 0);
    
    // Stop current level music
    if (this.backgroundMusic && this.backgroundMusic.isPlaying) {
      this.backgroundMusic.stop();
    }
    
    // Fade screen and teleport to boss room
    this.cameras.main.fadeOut(1000, 0, 100, 200);
    
    this.time.delayedCall(1000, () => {
      // Launch boss scene for Village level (Dung Maharaja)
      this.scene.start("VillageBossScene", {
        playerHealth: this.player.health,
        playerMaxHealth: this.player.maxHealth,
        canDoubleJump: this.player.canDoubleJump
      });
    });
  }
  
  createSplashEffect(): void {
    // Create multiple water splash effects around player
    for (let i = 0; i < 8; i++) {
      const offsetX = (Math.random() - 0.5) * 150;
      const offsetY = (Math.random() - 0.5) * 150;
      
      const splash = this.add.image(
        this.player.x + offsetX,
        this.player.y + offsetY - 50,
        "water_splash_vfx"
      );
      
      utils.initScale(splash, { x: 0.5, y: 0.5 }, undefined, 100 + Math.random() * 60);
      splash.setAlpha(0.9);
      splash.setTint(0x4FC3F7); // Light blue tint
      
      // Animate splash
      this.tweens.add({
        targets: splash,
        scaleX: splash.scaleX * 2.0,
        scaleY: splash.scaleY * 2.0,
        alpha: 0,
        duration: 1000,
        ease: 'Power2',
        onComplete: () => {
          splash.destroy();
        }
      });
    }
    
    // Also create a bright white flash effect for better visibility
    const flash = this.add.rectangle(this.player.x, this.player.y - 50, 200, 200, 0xFFFFFF);
    flash.setAlpha(0.7);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        flash.destroy();
      }
    });
  }
  
  checkToiletPortalInteraction(): void {
    // Check if player is near toilet portal
    if (this.player && this.toiletPortal && this.toiletTrigger) {
      const isPlayerInToilet = this.physics.overlap(this.player, this.toiletTrigger);
      
      // Show visual feedback when player is near toilet portal
      if (isPlayerInToilet && !this.bossFightStarted) {
        // Visual feedback that portal is active and ready to use
        this.toiletPortal.setTint(0x00FF00); // Green tint when ready
        // Add pulsing effect to make it more obvious
        this.toiletPortal.setScale(1.05);
      } else {
        this.toiletPortal.clearTint();
        this.toiletPortal.setScale(1.0);
      }
    }
  }

  
  getBackgroundMusicKey(): string {
    return "festival_theme";
  }

  // Override the background creation to use different background if needed
  createBackground(): void {
    // Create seamless tiled background for the entire level width
    const bgTexture = this.textures.get("indian_festival_background");
    const bgWidth = bgTexture.source[0].width;
    const bgHeight = bgTexture.source[0].height;
    
    // Calculate how many tiles we need both horizontally and vertically
    const tilesX = Math.ceil(this.mapWidth / bgWidth) + 2; // +2 for seamless scrolling
    const tilesY = Math.ceil(this.mapHeight / bgHeight) + 1;
    
    for (let x = 0; x < tilesX; x++) {
      for (let y = 0; y < tilesY; y++) {
        const bg = this.add.image(x * bgWidth, y * bgHeight, "indian_festival_background");
        bg.setOrigin(0, 0);
        
        // Set parallax scrolling
        bg.setScrollFactor(0.2);
        
        this.backgrounds.push(bg);
      }
    }
  }
}