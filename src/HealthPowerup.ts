import Phaser from "phaser";
import * as utils from "./utils";
import { powerupConfig } from "./gameConfig.json";

export class HealthPowerup extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private healAmount: number;
  private collectSound?: Phaser.Sound.BaseSound;
  private bobTimer: number;
  private bobSpeed: number;
  private bobAmount: number;
  private originalY: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "milk_health_powerup");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize properties
    this.healAmount = powerupConfig.healthRestoreAmount.value;
    this.bobTimer = 0;
    this.bobSpeed = 0.003;
    this.bobAmount = 10;
    this.originalY = y;

    // Set physics properties - make it static so it doesn't fall through ground
    this.body.setImmovable(true);
    this.body.setGravityY(0); // No gravity to prevent falling through ground
    this.body.setCollideWorldBounds(true);

    // Use utility function to initialize sprite's size, scale, etc.
    // Health powerups should be small and noticeable
    utils.initScale(this, { x: 0.5, y: 0.5 }, undefined, 48, 0.8, 0.8);

    // Initialize sound effects
    this.initializeSounds();

    // Set up auto-cleanup (disappear after 15 seconds)
    this.scene.time.delayedCall(15000, () => {
      this.destroy();
    });
  }

  update(time: number, delta: number): void {
    // Bob up and down animation
    this.bobTimer += delta * this.bobSpeed;
    const bobOffset = Math.sin(this.bobTimer) * this.bobAmount;
    
    // Only apply bobbing when on ground or nearly at rest
    if (this.body.onFloor() || Math.abs(this.body.velocity.y) < 50) {
      this.y = this.originalY + bobOffset;
    } else {
      this.originalY = this.y;
    }


  }

  collect(player: any): void {
    // Play collect sound with immediate response
    console.log("HealthPowerup: Playing instant milk gulp sound!");
    if (this.collectSound) {
      this.collectSound.play();
      console.log("HealthPowerup: Sound object exists and play() called");
    } else {
      console.error("HealthPowerup: collectSound is null/undefined!");
      // Fallback - try to play directly from scene
      this.scene.sound.play("instant_milk_gulp", { volume: 0.8 });
    }

    // Heal player
    const oldHealth = player.health;
    player.health = Math.min(player.maxHealth, player.health + this.healAmount);
    const actualHealing = player.health - oldHealth;

    console.log(`HealthPowerup: Healed player for ${actualHealing} HP (${oldHealth} -> ${player.health})`);

    // Store position and scene reference before destruction
    const splashX = this.x;
    const splashY = this.y;
    const sceneRef = this.scene;

    // Show healing effect
    this.showHealingEffect(actualHealing);

    // Show milk splash effect with stored references
    this.showMilkSplashEffect(sceneRef, splashX, splashY);

    // Remove powerup
    this.destroy();
  }

  private showHealingEffect(healAmount: number): void {
    if (healAmount <= 0) return;

    // Create floating heal text
    const healText = this.scene.add.text(this.x, this.y - 30, `+${healAmount}`, {
      fontFamily: "RetroPixel",
      fontSize: "24px",
      color: "#00FF00",
      stroke: "#000000",
      strokeThickness: 3
    });

    healText.setOrigin(0.5);

    // Animate the heal text
    this.scene.tweens.add({
      targets: healText,
      y: healText.y - 60,
      alpha: 0,
      duration: 1500,
      ease: "Power2",
      onComplete: () => {
        healText.destroy();
      }
    });
  }

  private showMilkSplashEffect(scene: Phaser.Scene, x: number, y: number): void {
    console.log("HealthPowerup: Creating milk splash effect!");

    // Safety check
    if (!scene || !scene.add) {
      console.error("HealthPowerup: Scene is invalid for milk splash effect");
      return;
    }

    // Create main milk splash circle
    const mainSplash = scene.add.circle(x, y, 15, 0xFFFFFF, 0.9);
    
    // Animate main splash expanding and fading
    scene.tweens.add({
      targets: mainSplash,
      scaleX: 3,
      scaleY: 3,
      alpha: 0,
      duration: 600,
      ease: "Power2.Out",
      onComplete: () => mainSplash.destroy()
    });

    // Create secondary splash ring
    const splashRing = scene.add.circle(x, y, 20, 0xF0F8FF, 0.6); // Alice blue
    
    scene.tweens.add({
      targets: splashRing,
      scaleX: 4,
      scaleY: 4,
      alpha: 0,
      duration: 800,
      ease: "Power2.Out",
      onComplete: () => splashRing.destroy()
    });

    // Create milk droplets flying outward
    const dropletCount = 12;
    for (let i = 0; i < dropletCount; i++) {
      const angle = (i / dropletCount) * Math.PI * 2;
      const droplet = scene.add.circle(x, y, 3, 0xFFFFFF, 0.8);
      
      // Calculate target position for droplet
      const distance = 40 + Math.random() * 30;
      const targetX = x + Math.cos(angle) * distance;
      const targetY = y + Math.sin(angle) * distance;
      
      // Animate droplet flying outward with arc motion
      scene.tweens.add({
        targets: droplet,
        x: targetX,
        y: targetY - 20, // Arc upward first
        duration: 300,
        ease: "Power2.Out",
        onComplete: () => {
          // Droplet falls down and fades
          scene.tweens.add({
            targets: droplet,
            y: targetY + 10,
            alpha: 0,
            scaleX: 0.5,
            scaleY: 0.5,
            duration: 400,
            ease: "Power2.In",
            onComplete: () => droplet.destroy()
          });
        }
      });
    }

    // Create small milk bubbles for extra effect - use scene timers instead of setTimeout
    for (let i = 0; i < 6; i++) {
      scene.time.delayedCall(i * 50, () => {
        // Additional safety check since this runs after delay
        if (!scene || !scene.add) return;
        
        const bubble = scene.add.circle(
          x + (Math.random() - 0.5) * 40,
          y + (Math.random() - 0.5) * 40,
          2 + Math.random() * 4,
          0xFFFFF0, // Ivory white
          0.7
        );

        // Bubble floats up and pops
        scene.tweens.add({
          targets: bubble,
          y: bubble.y - 30,
          scaleX: 1.5,
          scaleY: 1.5,
          alpha: 0,
          duration: 800,
          ease: "Power1.Out",
          onComplete: () => bubble.destroy()
        });
      });
    }
  }

  private initializeSounds(): void {
    console.log("HealthPowerup: Initializing instant_milk_gulp sound...");
    this.collectSound = this.scene.sound.add("instant_milk_gulp", {
      volume: 0.8, // Clear volume for instant milk gulp sound
    });
    if (this.collectSound) {
      console.log("HealthPowerup: instant_milk_gulp sound successfully initialized");
    } else {
      console.error("HealthPowerup: Failed to initialize instant_milk_gulp sound!");
    }
  }
}