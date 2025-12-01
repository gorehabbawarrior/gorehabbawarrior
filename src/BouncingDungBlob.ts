import Phaser from "phaser";
import * as utils from "./utils";

export class BouncingDungBlob extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  public readyForCollision: boolean = false;
  private bounceCount: number = 0;
  private maxBounces: number = 3;
  private lifespan: number = 5000; // 5 seconds
  private lifeTimer: number = 0;
  private bounceSpeed: number = 300;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "cow_dung_projectile");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Set physics properties
    this.body.setBounce(0.8, 0.8); // High bounce on both X and Y
    this.body.setGravityY(600); // Gravity affects the blob
    this.body.setCollideWorldBounds(true); // Bounce off world edges
    this.body.setDragX(50); // Slight air resistance
    
    // Use utility function to initialize sprite's size, scale, etc.
    utils.initScale(this, { x: 0.5, y: 0.5 }, undefined, 40);

    // Start ready for collision after a short delay
    scene.time.delayedCall(100, () => {
      this.readyForCollision = true;
    });

    // Initialize lifespan timer
    this.lifeTimer = this.lifespan;

    // Add bouncing effect - randomly rotate while bouncing
    this.setAngularVelocity(Phaser.Math.Between(-200, 200));
  }

  // Launch the blob in a direction
  launch(velocityX: number, velocityY: number): void {
    this.setVelocity(velocityX, velocityY);
  }

  // Update method called every frame
  update(time: number, delta: number): void {
    // Decrease lifespan
    this.lifeTimer -= delta;

    // Destroy if lifespan is over or too many bounces
    if (this.lifeTimer <= 0 || this.bounceCount >= this.maxBounces) {
      this.destroy();
      return;
    }

    // Check for bounces off world bounds
    if (this.body.blocked.left || this.body.blocked.right || 
        this.body.blocked.up || this.body.blocked.down) {
      this.handleBounce();
    }

    // Add some visual effects - slight pulsing
    const pulseScale = 1 + Math.sin(time * 0.01) * 0.1;
    this.setScale(this.scaleX * pulseScale, this.scaleY * pulseScale);
  }

  private handleBounce(): void {
    this.bounceCount++;
    
    // Play bounce sound
    if (this.scene.sound) {
      this.scene.sound.play("improved_dung_splat", { volume: 0.3 });
    }

    // Create small splat effect on bounce
    this.createBounceEffect();

    // Reduce velocity slightly on each bounce
    this.setVelocity(this.body.velocity.x * 0.9, this.body.velocity.y * 0.9);
  }

  private createBounceEffect(): void {
    // Create a small splat particle effect
    const splat = this.scene.add.image(this.x, this.y, "cow_dung_projectile");
    splat.setTint(0x654321); // Darker brown
    splat.setScale(0.3);
    splat.setAlpha(0.6);

    // Animate the splat
    this.scene.tweens.add({
      targets: splat,
      scaleX: 0.6,
      scaleY: 0.6,
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        splat.destroy();
      }
    });
  }

  // Override destroy to clean up
  destroy(fromScene?: boolean): void {
    // Create final splat effect
    if (this.scene && this.scene.add) {
      this.createBounceEffect();
    }
    super.destroy(fromScene);
  }
}