import Phaser from "phaser";
import { BaseLevelScene } from "./BaseLevelScene";
import { GorehabbaWarrior } from "../GorehabbaWarrior";
import { DungSlingerEnemy } from "../DungSlingerEnemy";
import { RangoliArtistEnemy } from "../RangoliArtistEnemy";
import { DholPlayerEnemy } from "../DholPlayerEnemy";
import { LevelManager } from "../LevelManager";
import * as utils from "../utils";

export class TempleCourtYardLevel2Scene extends BaseLevelScene {
  private toiletPortal!: Phaser.GameObjects.Image;
  private toiletTrigger!: Phaser.GameObjects.Zone;
  private bossMusic!: Phaser.Sound.BaseSound;
  private bossFightStarted: boolean = false;

  private toiletFlushSound!: Phaser.Sound.BaseSound;
  private splashSound!: Phaser.Sound.BaseSound;
  
  constructor() {
    super({
      key: "TempleCourtYardLevel2Scene",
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
    this.mapWidth = 350 * 64; // 350 tiles * 64px per tile = 22400px
    this.mapHeight = 20 * 64; // 20 tiles * 64px per tile = 1280px
  }

  // Create tile map
  createTileMap(): void {
    console.log("TempleCourtYardLevel2Scene: Creating tilemap...");
    
    try {
      // Create the tilemap
      console.log("Loading tilemap: temple_courtyard_level_2");
      this.map = this.make.tilemap({ key: "temple_courtyard_level_2" });
      console.log("Tilemap loaded:", this.map);
      
      // Add the tileset - using temple stone tileset for this level
      console.log("Loading tileset: temple_stone_ground");
      this.groundTileset = this.map.addTilesetImage("temple_stone_ground", "temple_stone_ground");
      console.log("Tileset loaded:", this.groundTileset);
      
      // Create the ground layer
      console.log("Creating Ground layer");
      this.groundLayer = this.map.createLayer("Ground", this.groundTileset);
      console.log("Ground layer created:", this.groundLayer);
      
      // Set collision for all tiles except empty tiles (index -1)
      this.groundLayer.setCollisionByExclusion([-1]);
      
      console.log("Tilemap creation completed successfully");
      console.log("Map dimensions:", this.map.width, "x", this.map.height, "tiles");
      console.log("Tile size:", this.map.tileWidth, "x", this.map.tileHeight, "px");
    } catch (error) {
      console.error("Error creating tilemap:", error);
    }
  }

  // Create player
  createPlayer(): void {
    // Player starts at the beginning of the level, on the starting ground platform
    // Map is 20 tiles high (1280px), so ground is likely at y=18 (tile 18), player should be on top at y=17
    const playerX = 2 * 64; // 2 tiles from left edge
    const playerY = 17 * 64; // On top of starting ground platform (1088px, well above bottom)
    
    this.player = new GorehabbaWarrior(this, playerX, playerY);
  }

  // Create enemies
  createEnemies(): void {
    // Create many enemies across the much longer temple level
    
    // Starting area enemies
    const enemy1 = new DungSlingerEnemy(this, 12 * 64, 17 * 64);
    this.enemies.add(enemy1);
    
    const enemy2 = new DungSlingerEnemy(this, 20 * 64, 17 * 64);
    this.enemies.add(enemy2);

    // Temple entrance enemies (x: 30-45, y: 15)
    const enemy3 = new DungSlingerEnemy(this, 35 * 64, 15 * 64);
    this.enemies.add(enemy3);
    
    const enemy4 = new DungSlingerEnemy(this, 40 * 64, 15 * 64);
    this.enemies.add(enemy4);

    // First temple level enemies (x: 50-70, y: 13)
    const enemy5 = new DungSlingerEnemy(this, 55 * 64, 13 * 64);
    this.enemies.add(enemy5);
    
    const enemy6 = new DungSlingerEnemy(this, 65 * 64, 13 * 64);
    this.enemies.add(enemy6);

    // High temple platform enemies (x: 75-95, y: 10)
    const enemy7 = new DungSlingerEnemy(this, 80 * 64, 10 * 64);
    this.enemies.add(enemy7);
    
    const enemy8 = new DungSlingerEnemy(this, 90 * 64, 10 * 64);
    this.enemies.add(enemy8);

    // Upper temple area enemies (x: 100-120, y: 7)
    const enemy9 = new DungSlingerEnemy(this, 105 * 64, 7 * 64);
    this.enemies.add(enemy9);
    
    const enemy10 = new DungSlingerEnemy(this, 115 * 64, 7 * 64);
    this.enemies.add(enemy10);
    
    // Add rangoli artist enemy
    const rangoliArtist1 = new RangoliArtistEnemy(this, 110 * 64, 7 * 64);
    this.enemies.add(rangoliArtist1);

    // Peak temple platform enemies (x: 125-145, y: 4)
    const enemy11 = new DungSlingerEnemy(this, 130 * 64, 4 * 64);
    this.enemies.add(enemy11);
    
    const enemy12 = new DungSlingerEnemy(this, 140 * 64, 4 * 64);
    this.enemies.add(enemy12);
    
    // Add dhol player enemy
    const dholPlayer1 = new DholPlayerEnemy(this, 135 * 64, (4 * 64) - 64);
    this.enemies.add(dholPlayer1);

    // Descent platform enemies
    const enemy13 = new DungSlingerEnemy(this, 160 * 64, 7 * 64);
    this.enemies.add(enemy13);
    
    const enemy14 = new DungSlingerEnemy(this, 185 * 64, 10 * 64);
    this.enemies.add(enemy14);

    // Mid-level ground enemies (x: 200-230, y: 17)
    const enemy15 = new DungSlingerEnemy(this, 210 * 64, 17 * 64);
    this.enemies.add(enemy15);
    
    const enemy16 = new DungSlingerEnemy(this, 220 * 64, 17 * 64);
    this.enemies.add(enemy16);
    
    // Add more new enemy types
    const rangoliArtist2 = new RangoliArtistEnemy(this, 215 * 64, 17 * 64);
    this.enemies.add(rangoliArtist2);

    // Challenge ascent enemies (improved jump gaps)
    const enemy17 = new DungSlingerEnemy(this, 240 * 64, 15 * 64);
    this.enemies.add(enemy17);
    
    const enemy18 = new DungSlingerEnemy(this, 255 * 64, 12 * 64);
    this.enemies.add(enemy18);
    
    const enemy19 = new DungSlingerEnemy(this, 270 * 64, 9 * 64);
    this.enemies.add(enemy19);
    
    const enemy20 = new DungSlingerEnemy(this, 285 * 64, 6 * 64);
    this.enemies.add(enemy20);

    // Pre-boss area enemies
    const enemy21 = new DungSlingerEnemy(this, 325 * 64, 17 * 64);
    this.enemies.add(enemy21);
    
    const enemy22 = new DungSlingerEnemy(this, 335 * 64, 17 * 64);
    this.enemies.add(enemy22);
    
    // Final dhol player before boss
    const dholPlayer2 = new DholPlayerEnemy(this, 330 * 64, (17 * 64) - 64);
    this.enemies.add(dholPlayer2);
  }

  // Create decorations
  createDecorations(): void {
    // Add many temple-themed decorations throughout the extended level
    
    // Starting area decorations
    utils.createDecoration(this, this.decorations, "festival_banners_variant_1", 5 * 64, 17 * 64, 100);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_1", 8 * 64, 17 * 64, 60);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_1", 15 * 64, 17 * 64, 20);
    
    // Temple entrance decorations
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_1", 32 * 64, 15 * 64, 70);
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_1", 38 * 64, 15 * 64, 80);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_2", 43 * 64, 15 * 64, 60);
    
    // First temple level decorations
    utils.createDecoration(this, this.decorations, "festival_banners_variant_2", 52 * 64, 13 * 64, 100);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_2", 60 * 64, 13 * 64, 20);
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_2", 68 * 64, 13 * 64, 70);
    
    // High temple platform decorations
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_2", 78 * 64, 10 * 64, 80);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_1", 85 * 64, 10 * 64, 60);
    utils.createDecoration(this, this.decorations, "festival_banners_variant_1", 92 * 64, 10 * 64, 100);
    
    // Upper temple area decorations
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_1", 102 * 64, 7 * 64, 70);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_1", 110 * 64, 7 * 64, 20);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_2", 118 * 64, 7 * 64, 60);
    
    // Peak temple platform decorations
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_1", 127 * 64, 4 * 64, 80);
    utils.createDecoration(this, this.decorations, "festival_banners_variant_2", 135 * 64, 4 * 64, 100);
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_2", 142 * 64, 4 * 64, 70);
    
    // Descent platform decorations
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_1", 165 * 64, 7 * 64, 60);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_2", 180 * 64, 10 * 64, 20);
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_2", 190 * 64, 10 * 64, 80);
    
    // Mid-level ground decorations
    utils.createDecoration(this, this.decorations, "festival_banners_variant_1", 205 * 64, 17 * 64, 100);
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_1", 215 * 64, 17 * 64, 70);
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_2", 225 * 64, 17 * 64, 60);
    
    // Challenge ascent decorations (improved spacing)
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_1", 245 * 64, 15 * 64, 80);
    utils.createDecoration(this, this.decorations, "rangoli_patterns_variant_1", 260 * 64, 12 * 64, 20);
    utils.createDecoration(this, this.decorations, "festival_banners_variant_2", 275 * 64, 9 * 64, 100);
    utils.createDecoration(this, this.decorations, "festival_lamps_variant_2", 290 * 64, 6 * 64, 70);
    
    // Pre-boss area decorations
    utils.createDecoration(this, this.decorations, "ceremonial_pots_variant_1", 330 * 64, 17 * 64, 60);
    utils.createDecoration(this, this.decorations, "marigold_garlands_variant_2", 338 * 64, 17 * 64, 60);
    
    // Create toilet portal at the end (reduced size)
    this.toiletPortal = this.add.image(347 * 64, 16 * 64, "giant_toilet_portal");
    utils.initScale(this.toiletPortal, { x: 0.5, y: 1.0 }, undefined, 120);
    
    // Create toilet interaction trigger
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
      
      // If close to toilet portal, show visual feedback (always ready in Megaman-style)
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
    this.cameras.main.fadeOut(1000, 0, 100, 200);
    
    this.time.delayedCall(1000, () => {
      // Launch boss scene for Temple level (Temple Guardian)
      this.scene.start("TempleBossScene", {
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
    return "temple_courtyard_music";
  }

  // Play background music
  playBackgroundMusic(): void {
    this.backgroundMusic = this.sound.add(this.getBackgroundMusicKey(), {
      volume: 0.6,
      loop: true
    });
    this.backgroundMusic.play();
  }

  // Override the background creation to use temple background
  createBackground(): void {
    // Create seamless tiled background for the entire level width
    const bgTexture = this.textures.get("temple_courtyard_background");
    const bgWidth = bgTexture.source[0].width;
    const bgHeight = bgTexture.source[0].height;
    
    // Calculate how many tiles we need both horizontally and vertically
    const tilesX = Math.ceil(this.mapWidth / bgWidth) + 2; // +2 for seamless scrolling
    const tilesY = Math.ceil(this.mapHeight / bgHeight) + 1;
    
    for (let x = 0; x < tilesX; x++) {
      for (let y = 0; y < tilesY; y++) {
        const bg = this.add.image(x * bgWidth, y * bgHeight, "temple_courtyard_background");
        bg.setOrigin(0, 0);
        
        // Set parallax scrolling with slightly different factor for variety
        bg.setScrollFactor(0.3);
        
        this.backgrounds.push(bg);
      }
    }
  }


}