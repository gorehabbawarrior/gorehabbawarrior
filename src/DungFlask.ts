import Phaser from "phaser";
import * as utils from "./utils";

export class DungFlask extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  // Flask properties
  public damage: number;
  public explosionRadius: number;
  public hasExploded: boolean;
  public throwSound?: Phaser.Sound.BaseSound;
  public explosionSound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "dung_flask");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize properties
    this.damage = 25;
    this.explosionRadius = 100;
    this.hasExploded = false;

    // Set physics properties
    this.body.setGravityY(600); // Flask is affected by gravity
    
    // Initialize scale and size
    utils.initScale(this, { x: 0.5, y: 0.5 }, 40, 60, 0.8, 0.8);

    // Initialize sounds
    this.initializeSounds();

    // Auto-destroy after 5 seconds if it hasn't exploded
    this.scene.time.delayedCall(5000, () => {
      if (this.active && !this.hasExploded) {
        this.explode();
      }
    });
  }

  // Initialize sound effects
  initializeSounds() {
    this.explosionSound = this.scene.sound.add("dung_flask_explosion", {
      volume: 0.4,
    });
  }

  // Throw the flask towards a target
  throwTowards(targetX: number, targetY: number, throwForce: number = 500) {
    // Play throw sound
    this.scene.sound.play("dung_flask_throw", { volume: 0.3 });

    // Calculate direction to target
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Normalize direction and apply throw force
    const normalizedX = (dx / distance) * throwForce;
    const normalizedY = (dy / distance) * throwForce * 0.7; // Reduce Y force for arc trajectory
    
    this.setVelocity(normalizedX, normalizedY);

    // Set rotation to face direction of travel
    const angle = Math.atan2(dy, dx);
    this.setRotation(angle);
  }

  // Handle collision with ground/terrain
  handleGroundCollision() {
    if (!this.hasExploded && this.body.velocity.y > 0 && this.body.onFloor()) {
      this.explode();
    }
  }

  // Handle collision with player
  handlePlayerCollision(player: any) {
    if (!this.hasExploded) {
      // Only damage the player if boss is still alive
      const factoryScene = this.scene as any;
      if (player.takeDamage && factoryScene.boss && factoryScene.boss.health > 0) {
        player.takeDamage(this.damage);
      }
      this.explode();
    }
  }

  // Create explosion effect
  explode() {
    if (this.hasExploded) return;
    
    this.hasExploded = true;
    
    // Play explosion sound
    this.explosionSound?.play();

    // Create explosion visual effect
    this.createExplosionEffect();

    // Create damage area for a short time
    this.createDamageArea();

    // Destroy the flask
    this.destroy();
  }

  // Create visual explosion effect
  createExplosionEffect() {
    // Create main explosion sprite
    const explosion = this.scene.add.sprite(this.x, this.y, "dung_explosion_effect");
    utils.initScale(explosion, { x: 0.5, y: 0.5 }, this.explosionRadius * 2, this.explosionRadius * 2);

    // Animate the explosion
    this.scene.tweens.add({
      targets: explosion,
      scaleX: explosion.scaleX * 1.5,
      scaleY: explosion.scaleY * 1.5,
      alpha: { from: 1, to: 0 },
      duration: 800,
      ease: 'Power2',
      onComplete: () => {
        explosion.destroy();
      }
    });

    // Create multiple dung particles for extra effect
    for (let i = 0; i < 8; i++) {
      const particle = this.scene.add.circle(
        this.x + (Math.random() - 0.5) * this.explosionRadius,
        this.y + (Math.random() - 0.5) * this.explosionRadius,
        5 + Math.random() * 10,
        0x8B4513, // Brown color for dung
        0.8
      );
      
      // Animate particles flying outward
      const angle = Math.random() * Math.PI * 2;
      const distance = 50 + Math.random() * 50;
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: 600 + Math.random() * 400,
        ease: 'Power2',
        onComplete: () => particle.destroy()
      });
    }
  }

  // Create temporary damage area
  createDamageArea() {
    // Create invisible damage trigger
    const damageZone = utils.createTrigger(
      this.scene,
      this,
      this.x,
      this.y,
      this.explosionRadius * 2,
      this.explosionRadius * 2
    );

    // Check for player in damage area
    const player = (this.scene as any).player;
    if (player && !player.isDead) {
      const distanceToPlayer = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
      
      if (distanceToPlayer <= this.explosionRadius) {
        // Only damage player if boss is still alive
        const factoryScene = this.scene as any;
        if (player.takeDamage && factoryScene.boss && factoryScene.boss.health > 0) {
          player.takeDamage(this.damage);
        }

        // Apply knockback effect
        const knockbackForce = 300;
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.max(distanceToPlayer, 1); // Avoid division by zero
        
        const knockbackX = (dx / distance) * knockbackForce;
        const knockbackY = Math.min((dy / distance) * knockbackForce, -200); // Ensure upward knockback
        
        if (player.body) {
          player.body.setVelocity(knockbackX, knockbackY);
        }
      }
    }

    // Remove damage zone after short time
    this.scene.time.delayedCall(100, () => {
      if (damageZone.active) {
        damageZone.destroy();
      }
    });
  }

  // Update method
  update() {
    // Check if flask should explode on ground impact
    this.handleGroundCollision();

    // Update rotation based on velocity for realistic physics
    if (this.body.velocity.x !== 0 || this.body.velocity.y !== 0) {
      const angle = Math.atan2(this.body.velocity.y, this.body.velocity.x);
      this.setRotation(angle);
    }
  }
}