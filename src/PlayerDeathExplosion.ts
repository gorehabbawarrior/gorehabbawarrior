import Phaser from "phaser";
import * as utils from "./utils";

export class PlayerDeathExplosion extends Phaser.GameObjects.Container {
  private explosionSprite: Phaser.GameObjects.Sprite;
  private dungBlobs: Phaser.GameObjects.Sprite[] = [];
  private explosionSound?: Phaser.Sound.BaseSound;
  private animationComplete: boolean = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);

    // Add to scene
    scene.add.existing(this);

    // Create central explosion animation sprite
    this.explosionSprite = scene.add.sprite(0, 0, "death_explosion_frame1");
    utils.initScale(this.explosionSprite, { x: 0.5, y: 0.5 }, undefined, 120);
    this.add(this.explosionSprite);

    // Initialize sound effect
    this.explosionSound = scene.sound.add("player_death_explosion", {
      volume: 0.4,
    });

    // Start the explosion animation
    this.startExplosion();
  }

  private startExplosion(): void {
    // Play explosion sound
    this.explosionSound?.play();

    // Create animation sequence using the three explosion frames
    this.scene.tweens.addCounter({
      from: 0,
      to: 2,
      duration: 600, // Total duration of frames
      ease: 'Linear',
      onUpdate: (tween) => {
        const frame = Math.floor(tween.getValue());
        switch (frame) {
          case 0:
            this.explosionSprite.setTexture("death_explosion_frame1");
            break;
          case 1:
            this.explosionSprite.setTexture("death_explosion_frame2");
            break;
          case 2:
            this.explosionSprite.setTexture("death_explosion_frame3");
            break;
        }
      },
      onComplete: () => {
        // Hide the main explosion sprite after frame sequence
        this.explosionSprite.setVisible(false);
      }
    });

    // Create individual flying dung blobs for enhanced effect
    this.createFlyingDungBlobs();

    // Fade out the entire explosion after animation
    this.scene.time.delayedCall(2500, () => {
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 500,
        onComplete: () => {
          this.animationComplete = true;
          this.destroy();
        }
      });
    });
  }

  private createFlyingDungBlobs(): void {
    const blobCount = 8; // Number of dung blobs to create
    
    for (let i = 0; i < blobCount; i++) {
      // Create a small dung blob using existing cow dung projectile
      const blob = this.scene.add.sprite(0, 0, "cow_dung_projectile");
      utils.initScale(blob, { x: 0.5, y: 0.5 }, undefined, 25); // Small blob size
      
      // Add random brown tint variations
      const brownTints = [0x8B4513, 0x654321, 0x5D4037, 0x795548];
      blob.setTint(brownTints[Math.floor(Math.random() * brownTints.length)]);
      
      this.add(blob);
      this.dungBlobs.push(blob);

      // Calculate random direction for blob to fly
      const angle = (i / blobCount) * Math.PI * 2 + Math.random() * 0.5 - 0.25;
      const distance = 150 + Math.random() * 100; // Random distance
      const targetX = Math.cos(angle) * distance;
      const targetY = Math.sin(angle) * distance;

      // Delay each blob slightly for staggered effect
      const delay = Math.random() * 200;

      this.scene.time.delayedCall(delay, () => {
        // Animate blob flying outward with rotation and scaling
        this.scene.tweens.add({
          targets: blob,
          x: targetX,
          y: targetY,
          rotation: Math.random() * Math.PI * 2,
          scaleX: blob.scaleX * (0.5 + Math.random() * 0.5),
          scaleY: blob.scaleY * (0.5 + Math.random() * 0.5),
          alpha: 0,
          duration: 1500 + Math.random() * 500,
          ease: 'Power2'
        });

        // Add some physics-like movement with gravity
        this.scene.tweens.add({
          targets: blob,
          y: blob.y + 50 + Math.random() * 100, // Fall down effect
          duration: 2000,
          ease: 'Power1',
          delay: 500
        });
      });
    }
  }

  public isComplete(): boolean {
    return this.animationComplete;
  }

  // Get duration of the entire death explosion (in milliseconds)
  public static getDuration(): number {
    return 3000; // 3 seconds total
  }
}