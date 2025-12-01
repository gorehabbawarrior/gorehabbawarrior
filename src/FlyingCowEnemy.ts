import Phaser from "phaser";
import * as utils from "./utils";
import { enemyConfig, playerConfig } from "./gameConfig.json";

type Direction = "left" | "right";

// Flying Cow Enemy class - unique enemy with aerial movement and milk attacks
export class FlyingCowEnemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  // Character attributes
  facingDirection: Direction;
  flySpeed: number;
  hoverHeight: number;
  originalY: number; // Reference Y position for hovering

  // State flags
  isDead: boolean;
  isHurting: boolean;
  isInvulnerable: boolean;
  isAttacking: boolean;
  hurtingDuration: number;
  invulnerableTime: number;
  hurtingTimer?: Phaser.Time.TimerEvent;

  // Health system
  maxHealth: number;
  health: number;

  // AI and attack system
  attackCooldown: number;
  lastAttackTime: number;
  attackRange: number;
  detectionRange: number;
  
  // Flying behavior
  hoverRadius: number;
  hoverTimer: number;
  hoverDirection: number; // -1 for up, 1 for down
  isFlying: boolean;
  isSwooping: boolean;
  swoopStartTime: number;
  swoopCooldown: number;
  lastSwoopTime: number;
  swoopSpeed: number;
  
  // Movement AI
  lastDirectionChangeTime: number;
  directionChangeDelay: number;

  // Projectiles group reference
  enemyBullets: Phaser.GameObjects.Group;

  // Sound effects
  cowMooSound?: Phaser.Sound.BaseSound;
  wingFlapSound?: Phaser.Sound.BaseSound;
  milkSpraySound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number, enemyBullets: Phaser.GameObjects.Group) {
    super(scene, x, y, "flying_cow_side_view");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "right";
    this.flySpeed = enemyConfig.walkSpeed.value * 1.2; // Faster than ground enemies
    this.hoverHeight = 150; // Height above ground to hover
    this.originalY = y - this.hoverHeight; // Set hovering reference point

    // Initialize state flags
    this.isDead = false;
    this.isHurting = false;
    this.isInvulnerable = false;
    this.isAttacking = false;
    this.hurtingDuration = playerConfig.hurtingDuration.value;
    this.invulnerableTime = playerConfig.invulnerableTime.value;

    // Initialize health system
    this.maxHealth = enemyConfig.maxHealth.value * 0.6; // Less health than ground enemies
    this.health = this.maxHealth;

    // Initialize AI and attack system
    this.attackCooldown = enemyConfig.attackCooldown.value * 0.8; // More frequent attacks
    this.lastAttackTime = 0;
    this.attackRange = 400; // Long range for aerial attacks
    this.detectionRange = 500; // Wide detection range

    // Initialize flying behavior
    this.hoverRadius = 40; // Radius of up/down hovering motion
    this.hoverTimer = 0;
    this.hoverDirection = 1;
    this.isFlying = true;
    this.isSwooping = false;
    this.swoopStartTime = 0;
    this.swoopCooldown = 2000; // Swoop every 2 seconds
    this.lastSwoopTime = 0;
    this.swoopSpeed = this.flySpeed * 4; // Dramatic speed increase during swooping
    
    // Initialize movement AI
    this.lastDirectionChangeTime = 0;
    this.directionChangeDelay = 1500;

    // Set physics properties - no gravity for flying enemy
    this.body.setGravityY(0); // Flying enemies ignore gravity

    // Use utility function to initialize sprite's size, scale, etc.
    const enemyHeight = 2.5 * 64; // Flying cows are medium-sized
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, enemyHeight, 0.7, 0.7);

    // Store projectiles group reference
    this.enemyBullets = enemyBullets;

    // Initialize sound effects
    this.initializeSounds();

    // Start flying animation
    this.playAnimation("flying_cow_fly_anim");
  }

  // Play animation and reset origin and offset
  playAnimation(animKey: string) {
    this.play(animKey, true);
    utils.resetOriginAndOffset(this, this.facingDirection);
  }

  // Main update method
  update(time: number, delta: number) {
    // Safety check
    if (!this.body || !this.active) {
      return;
    }

    // Don't update AI if dead
    if (this.isDead) {
      return;
    }

    // Don't update AI if stationary (during summoning phase)
    if ((this as any).isStationary) {
      this.setVelocity(0, 0); // Stay completely still
      return;
    }

    // Handle hurt state
    if (this.isHurting) {
      this.setVelocity(0, 0); // Stop all movement while hurting
      return;
    }

    // Get player from scene
    const player = (this.scene as any).player;
    if (!player) {
      return;
    }

    // Calculate distance to player
    const distanceToPlayer = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);

    // Handle swooping behavior
    if (this.isSwooping) {
      // Check if swoop duration is over
      if (time - this.swoopStartTime > 1000) {
        this.isSwooping = false;
        this.setVelocity(0, 0);
      }
      // Continue swooping - no other logic needed
    } else {
      // Normal flying cow AI behavior
      if (distanceToPlayer <= this.detectionRange) {
        // Face the player
        this.facingDirection = player.x < this.x ? "left" : "right";
        this.setFlipX(this.facingDirection === "left");

        // Check if can perform swooping attack
        if (time - this.lastSwoopTime > this.swoopCooldown && !this.isAttacking && distanceToPlayer > 100) {
          this.performSwoopAttack(player, time);
        }
        // Check if can perform milk spray attack
        else if (time - this.lastAttackTime > this.attackCooldown && !this.isAttacking && distanceToPlayer <= this.attackRange) {
          this.performMilkSprayAttack(player, time);
        }
        // Move towards player when not attacking
        else if (!this.isAttacking) {
          this.flyTowardsPlayer(player, time, delta);
        }
      } else {
        // Aerial patrol behavior when player not detected
        this.aerialPatrol(time, delta);
      }
    }

    // Update facing direction sprite flip
    this.setFlipX(this.facingDirection === "left");
  }

  // Flying cow's unique attack - milk spray
  performMilkSprayAttack(player: any, time: number) {
    this.isAttacking = true;
    this.lastAttackTime = time;
    this.setVelocity(0, 0); // Stop moving during attack
    
    this.playAnimation("flying_cow_attack_anim");
    this.cowMooSound?.play(); // Moo before attacking
    
    // Create and shoot milk projectile after brief wind-up
    this.scene.time.delayedCall(200, () => {
      this.shootMilk(player);
    });

    // Set up attack completion handler
    this.once('animationcomplete-flying_cow_attack_anim', () => {
      this.isAttacking = false;
      this.playAnimation("flying_cow_fly_anim"); // Return to flying animation
    });
  }

  // Create milk projectile
  shootMilk(player: any) {
    const centerY = this.y - this.body.height / 2;
    const startX = this.facingDirection === "right" ? this.x + 40 : this.x - 40;

    const milkProjectile = this.scene.add.sprite(startX, centerY, "milk_projectile");
    this.scene.physics.add.existing(milkProjectile);
    
    // Scale the milk projectile
    utils.initScale(milkProjectile, { x: 0.5, y: 0.5 }, undefined, 40);

    // Calculate direction to player
    const direction = new Phaser.Math.Vector2(player.x - startX, player.y - centerY);
    direction.normalize();

    // Set milk projectile velocity
    const milkSpeed = 350;
    (milkProjectile.body as Phaser.Physics.Arcade.Body).setVelocity(
      direction.x * milkSpeed,
      direction.y * milkSpeed
    );

    // Add to enemy bullets group
    this.enemyBullets.add(milkProjectile);

    // Mark as ready for collision after brief delay
    this.scene.time.delayedCall(50, () => {
      (milkProjectile as any).readyForCollision = true;
    });

    // Play milk spray sound
    this.milkSpraySound?.play();

    // Auto-destroy milk projectile after time
    this.scene.time.delayedCall(3000, () => {
      if (milkProjectile.active) {
        milkProjectile.destroy();
      }
    });
  }

  // Perform swooping attack towards player
  performSwoopAttack(player: any, time: number) {
    this.isSwooping = true;
    this.swoopStartTime = time;
    this.lastSwoopTime = time;
    
    // Calculate swoop direction towards player
    const swoopDirection = new Phaser.Math.Vector2(player.x - this.x, player.y - this.y);
    swoopDirection.normalize();
    
    // Apply dramatic speed increase for swooping
    this.setVelocity(
      swoopDirection.x * this.swoopSpeed,
      swoopDirection.y * this.swoopSpeed * 0.8 // Slightly less vertical speed
    );
    
    // Play aggressive wing flap sound for swooping
    this.wingFlapSound?.play();
    
    // End swoop after 1 second
    this.scene.time.delayedCall(1000, () => {
      this.isSwooping = false;
      // Return to normal flying behavior
      this.setVelocity(0, 0);
    });
  }

  // Flying movement towards player
  flyTowardsPlayer(player: any, time: number, delta: number) {
    const targetX = player.x;
    const targetY = player.y - this.hoverHeight; // Stay above player
    
    // Calculate direction to hover position
    const directionX = targetX - this.x;
    const directionY = targetY - this.y;
    
    // Normalize and apply speed
    const distance = Math.sqrt(directionX * directionX + directionY * directionY);
    if (distance > 10) { // Only move if not already close enough
      const normalizedX = directionX / distance;
      const normalizedY = directionY / distance;
      
      this.setVelocity(
        normalizedX * this.flySpeed,
        normalizedY * this.flySpeed * 0.7 // Slower vertical movement
      );
    } else {
      // If close to target position, start hovering motion
      this.hover(time, delta);
    }

    // Play wing flap sound occasionally
    if (Math.random() < 0.005) { // 0.5% chance per frame
      this.wingFlapSound?.play();
    }
  }

  // Aerial patrol behavior
  aerialPatrol(time: number, delta: number) {
    // Change direction occasionally
    if (time - this.lastDirectionChangeTime > this.directionChangeDelay) {
      this.facingDirection = this.facingDirection === "right" ? "left" : "right";
      this.lastDirectionChangeTime = time;
    }

    // Move in facing direction with hovering motion
    const moveSpeed = this.flySpeed * 0.6; // Slightly faster patrol speed
    const horizontalVelocity = this.facingDirection === "right" ? moveSpeed : -moveSpeed;
    
    // Add hovering motion
    this.hover(time, delta);
    this.setVelocityX(horizontalVelocity);
  }

  // Hovering up and down motion
  hover(time: number, delta: number) {
    this.hoverTimer += delta;
    
    // Create smooth up and down hovering motion
    const hoverCycle = 2000; // 2 seconds for full hover cycle
    const hoverProgress = (this.hoverTimer % hoverCycle) / hoverCycle;
    const hoverOffset = Math.sin(hoverProgress * Math.PI * 2) * this.hoverRadius;
    
    const targetY = this.originalY + hoverOffset;
    const currentY = this.y;
    
    // Apply gentle vertical movement towards hover position
    const verticalDiff = targetY - currentY;
    this.setVelocityY(verticalDiff * 0.002); // Very gentle hovering
  }

  // Damage method
  takeDamage(damage: number) {
    if (this.isInvulnerable || this.isDead) return;

    this.health -= damage;
    this.isHurting = true;
    this.isInvulnerable = true;

    // Play hurt sound (moo)
    this.cowMooSound?.play();

    // Check if dead
    if (this.health <= 0) {
      this.health = 0;
      this.die();
      return;
    }

    // Start hurt timer
    this.hurtingTimer = this.scene.time.delayedCall(this.hurtingDuration, () => {
      this.isHurting = false;
      this.playAnimation("flying_cow_fly_anim"); // Return to flying animation
      
      // Start invulnerable timer
      this.scene.time.delayedCall(this.invulnerableTime, () => {
        this.isInvulnerable = false;
      });
    });

    // Visual feedback - tint red briefly
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      this.clearTint();
    });
  }

  // Death method
  die() {
    if (this.isDead) return;

    this.isDead = true;
    this.isHurting = false;
    this.isInvulnerable = true;

    // Clear any existing timers
    if (this.hurtingTimer) {
      this.hurtingTimer.destroy();
    }

    // Stop all movement
    this.setVelocity(0, 0);
    
    // Enable gravity for falling death animation
    this.body.setGravityY(enemyConfig.gravityY.value);

    // Play death animation
    this.playAnimation("flying_cow_die_anim");
    
    // Play death sound (sad moo)
    this.cowMooSound?.play();

    // Set up death completion handler
    this.once('animationcomplete-flying_cow_die_anim', () => {
      // Fade out and destroy
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 500,
        onComplete: () => {
          this.destroy();
        }
      });
    });
  }

  // Get health percentage
  getHealthPercentage(): number {
    return (this.health / this.maxHealth) * 100;
  }

  // Initialize sound effects
  initializeSounds() {
    this.cowMooSound = this.scene.sound.add("cow_moo", { volume: 0.3 });
    this.wingFlapSound = this.scene.sound.add("wing_flap", { volume: 0.2 });
    this.milkSpraySound = this.scene.sound.add("milk_spray", { volume: 0.25 });
  }
}