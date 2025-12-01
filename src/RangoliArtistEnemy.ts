import Phaser from "phaser";
import FSM from "phaser3-rex-plugins/plugins/fsm.js";
import * as utils from "./utils";
import { enemyConfig, powerupConfig } from "./gameConfig.json";
import { HealthPowerup } from "./HealthPowerup";

type Direction = "left" | "right";

// Rangoli Artist Enemy class - creates colorful powder patterns as projectiles
export class RangoliArtistEnemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  // Enemy FSM
  fsm: RangoliArtistFSM;

  // Character attributes
  facingDirection: Direction;
  walkSpeed: number;

  // State flags
  isDead: boolean;
  isAttacking: boolean;
  isHurting: boolean;
  hasDroppedPowerup: boolean;

  // Health system
  maxHealth: number;
  health: number;

  // Attack system
  meleeTrigger: Phaser.GameObjects.Zone;
  attackCooldown: number;
  lastAttackTime: number;

  // Movement AI
  lastDirectionChangeTime: number;
  directionChangeDelay: number;

  // Sound effects
  attackSound?: Phaser.Sound.BaseSound;
  deathSounds: string[];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "rangoli_artist_idle_frame1");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "left";
    this.walkSpeed = enemyConfig.walkSpeed.value * 1.0; // Same speed as normal enemies

    // Initialize state flags
    this.isDead = false;
    this.isAttacking = false;
    this.isHurting = false;
    this.hasDroppedPowerup = false;

    // Initialize health system
    this.maxHealth = enemyConfig.maxHealth.value * 0.7; // Lower health than normal enemies
    this.health = this.maxHealth;

    // Initialize attack system
    this.attackCooldown = enemyConfig.attackCooldown.value * 0.9; // Slightly reduced cooldown
    this.lastAttackTime = 0;

    // Initialize movement AI
    this.lastDirectionChangeTime = 0;
    this.directionChangeDelay = enemyConfig.directionChangeDelay.value * 0.8; // More frequent direction changes

    // Initialize female death sounds array with 3 variations
    this.deathSounds = ["rangoli_artist_death_1", "rangoli_artist_death_2", "rangoli_artist_death_3"];

    // Set physics properties (side-scroller needs gravity)
    this.body.setGravityY(enemyConfig.gravityY.value);

    // Use utility function to initialize sprite's size, scale, etc.
    const standardHeight = 120; // Slightly smaller than standard enemies
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, standardHeight, 0.9, 0.9);

    // Create attack trigger (smaller range for ranged enemy)
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 200, 80);
    
    // Add to enemy melee triggers group
    if ((this.scene as any).enemyMeleeTriggers) {
      (this.scene as any).enemyMeleeTriggers.add(this.meleeTrigger);
    }

    // Initialize sound effects
    this.initializeSounds();

    // Initialize FSM
    this.fsm = new RangoliArtistFSM(scene, this);
  }

  // Play animation and reset origin and offset
  playAnimation(animKey: string) {
    this.play(animKey, true);
    utils.resetOriginAndOffset(this, this.facingDirection);
  }

  // Main update method - called every frame
  update(time: number, delta: number) {
    // Safety check
    if (!this.body || !this.active) {
      return;
    }

    // Update attack trigger position (only if not dying)
    if (!this.isDead) {
      utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 200, 80);
    }

    // Use state machine update (allow it to run even when dying for death animation)
    this.fsm.update(time, delta);
  }

  // Damage method
  takeDamage(damage: number) {
    // Completely ignore damage if dead or already dying
    if (this.isDead || (this.fsm && this.fsm.state === "dying")) return;

    this.health -= damage;

    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      
      // Stop any current animation to ensure death animation plays
      this.stop();
      
      // Drop health powerup with chance
      this.dropHealthPowerup();
      
      // Force immediate transition to dying state to ensure death animation plays
      this.fsm.goto("dying");
    } else {
      this.isHurting = true;
      this.fsm.goto("hurting");
    }
  }

  // Drop health powerup with percentage chance
  private dropHealthPowerup(): void {
    if (this.hasDroppedPowerup) return;

    const dropChance = powerupConfig.dropRate.value;
    if (Math.random() * 100 < dropChance) {
      this.hasDroppedPowerup = true;
      // Create health powerup at enemy position
      const powerup = new HealthPowerup(this.scene, this.x, this.y - 20);
      
      // Add to powerups group if it exists
      if ((this.scene as any).powerups) {
        (this.scene as any).powerups.add(powerup);
      }
    }
  }

  // Initialize sound effects
  initializeSounds() {
    this.attackSound = this.scene.sound.add("dung_throw", {
      volume: 0.3,
    });
  }
}

// Rangoli Artist FSM class
class RangoliArtistFSM extends FSM {
  declare scene: Phaser.Scene;
  enemy: RangoliArtistEnemy;

  constructor(scene: Phaser.Scene, enemy: RangoliArtistEnemy) {
    super({
      extend: {
        eventEmitter: new Phaser.Events.EventEmitter(),
      },
    });
    this.scene = scene;
    this.enemy = enemy;
    
    this.goto("patrolling");
  }

  // Patrolling state
  enter_patrolling() {
    this.enemy.playAnimation("rangoli_artist_walk_anim");
  }

  update_patrolling(time: number, delta: number) {
    if (this.enemy.isDead) return;

    // Check if player is in attack range
    const player = (this.scene as any).player;
    if (player && this.isPlayerInRange(player)) {
      // Check attack cooldown
      if (time - this.enemy.lastAttackTime > this.enemy.attackCooldown) {
        this.goto("attacking");
        return;
      }
    }

    // Player detection and chasing behavior
    if (player) {
      const distance = Phaser.Math.Distance.Between(this.enemy.x, this.enemy.y, player.x, player.y);
      
      // If player is within detection range, chase them
      if (distance < 450) { // Longer detection range for ranged enemy
        // Face towards player
        this.enemy.facingDirection = player.x > this.enemy.x ? "right" : "left";
        
        // Check for cliff edge to prevent falling while chasing
        const groundLayer = (this.scene as any).groundLayer;
        let canMoveTowardsPlayer = true;
        
        if (groundLayer && this.enemy.body.onFloor()) {
          // Calculate check position in front of the enemy (towards player)
          const checkDistance = 32; // Check 32px ahead
          const checkX = this.enemy.facingDirection === "right" 
            ? this.enemy.x + this.enemy.body.width / 2 + checkDistance 
            : this.enemy.x - this.enemy.body.width / 2 - checkDistance;
          const checkY = this.enemy.y + 10; // Check slightly below feet

          // Convert to tile coordinates
          const tileX = groundLayer.worldToTileX(checkX);
          const tileY = groundLayer.worldToTileY(checkY);

          // Check if there's a tile ahead
          const tile = groundLayer.getTileAt(tileX, tileY);
          
          // If no tile ahead (cliff edge), don't move towards player
          if (!tile || tile.index === -1) {
            canMoveTowardsPlayer = false;
          }
        }

        // Move towards player (or stop if at cliff edge) - ranged enemy moves slower when chasing
        if (canMoveTowardsPlayer) {
          const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed * 0.8 : -this.enemy.walkSpeed * 0.8;
          this.enemy.setVelocityX(velocity);
        } else {
          this.enemy.setVelocityX(0);
        }
      } else {
        // Player not in detection range - simple patrol behavior with direction changes
        if (time - this.enemy.lastDirectionChangeTime > this.enemy.directionChangeDelay * 3) {
          // Check for cliff edge during patrol
          const groundLayer = (this.scene as any).groundLayer;
          if (groundLayer && this.enemy.body.onFloor()) {
            const checkDistance = 32;
            const checkX = this.enemy.facingDirection === "right" 
              ? this.enemy.x + this.enemy.body.width / 2 + checkDistance 
              : this.enemy.x - this.enemy.body.width / 2 - checkDistance;
            const checkY = this.enemy.y + 10;

            const tileX = groundLayer.worldToTileX(checkX);
            const tileY = groundLayer.worldToTileY(checkY);
            const tile = groundLayer.getTileAt(tileX, tileY);
            
            // If cliff ahead or random chance, turn around
            if (!tile || tile.index === -1 || Math.random() < 0.2) {
              this.enemy.facingDirection = this.enemy.facingDirection === "right" ? "left" : "right";
              this.enemy.lastDirectionChangeTime = time;
            }
          }
        }

        // Move in facing direction during patrol (slower)
        const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed * 0.5 : -this.enemy.walkSpeed * 0.5;
        this.enemy.setVelocityX(velocity);
      }
    } else {
      // No player reference - simple patrol behavior
      const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed * 0.5 : -this.enemy.walkSpeed * 0.5;
      this.enemy.setVelocityX(velocity);
    }

    // Update facing direction
    this.enemy.setFlipX(this.enemy.facingDirection === "left");
  }

  // Attacking state
  enter_attacking() {
    this.enemy.isAttacking = true;
    this.enemy.setVelocityX(0);
    this.enemy.playAnimation("rangoli_artist_throw_anim");
    this.enemy.attackSound?.play();
    this.enemy.lastAttackTime = this.scene.time.now;

    // Create colored powder projectile
    this.createColoredPowderProjectile();

    // State transition after attack animation completes
    this.enemy.once('animationcomplete-rangoli_artist_throw_anim', () => {
      this.enemy.isAttacking = false;
      this.goto("patrolling");
    });
  }

  update_attacking(time: number, delta: number) {
    if (this.enemy.isDead) return;

    // Stay still during attack
    this.enemy.setVelocityX(0);

    // Update facing direction
    this.enemy.setFlipX(this.enemy.facingDirection === "left");
  }

  // Create multiple dung blobs in an arc (unique attack)
  createColoredPowderProjectile() {
    const scene = this.scene as any;
    if (scene.enemyBullets) {
      const player = scene.player;
      if (!player) return;

      // Calculate start position for projectiles
      const centerY = this.enemy.y - this.enemy.body.height / 2;
      const startX = this.enemy.facingDirection === "right" 
        ? this.enemy.x + this.enemy.body.width / 2 + 20
        : this.enemy.x - this.enemy.body.width / 2 - 20;
      const startY = centerY - 20;

      // Calculate distance to player for better trajectory calculation
      const distanceToPlayer = Phaser.Math.Distance.Between(startX, startY, player.x, player.y);
      const horizontalDistance = player.x - startX;
      const verticalDistance = player.y - startY;

      // Create 3 dung blobs with different arc trajectories
      const numBlobs = 3;
      
      for (let i = 0; i < numBlobs; i++) {
        // Create delay between blob launches for visual effect
        scene.time.delayedCall(i * 150, () => {
          if (!this.enemy.active) return; // Safety check

          // Create dung blob projectile
          const blob = scene.physics.add.sprite(startX, startY, "cow_dung_projectile");
          
          // Initialize projectile scale
          utils.initScale(blob, { x: 0.5, y: 0.5 }, undefined, 30, 1.0, 1.0);
          
          // Different colors for each blob - lighter browns for better visibility
          const colors = [0xD2B48C, 0xCD853F, 0xF4A460]; // Light tan, peru, sandy brown
          blob.setTint(colors[i % colors.length]);
          
          // Calculate proper arc trajectory to reach player
          // Different arc heights: high, medium, low
          const arcHeights = [400, 300, 200]; // Higher values = higher arcs
          const arcHeight = arcHeights[i];
          
          // Calculate time to reach target based on horizontal distance
          const timeToTarget = Math.abs(horizontalDistance) / 350; // Base horizontal speed
          
          // Calculate horizontal velocity
          const velocityX = horizontalDistance / timeToTarget;
          
          // Calculate vertical velocity needed to reach target with desired arc
          // Formula: vy = (y - y0) / t + 0.5 * g * t
          const gravity = 800; // Gravity value for projectiles
          const velocityY = (verticalDistance / timeToTarget) - (0.5 * gravity * timeToTarget) - (arcHeight / timeToTarget);
          
          // Set calculated velocity
          blob.body.setVelocity(velocityX, velocityY);
          
          // Add gravity to projectile for natural arc
          blob.body.setGravityY(gravity);
          
          // Mark projectile as not ready for collision yet
          blob.readyForCollision = false;
          
          // Enable collision detection after brief delay
          scene.time.delayedCall(100, () => {
            if (blob && blob.active) {
              blob.readyForCollision = true;
              scene.enemyBullets.add(blob);
            }
          });
          
          // Auto destroy blob after 4 seconds
          scene.time.delayedCall(4000, () => {
            if (blob && blob.active) {
              blob.destroy();
            }
          });
        });
      }
    }
  }

  // Hurting state
  enter_hurting() {
    this.enemy.setVelocityX(0);
    
    // Hurt stun timer
    this.scene.time.delayedCall(200, () => {
      this.enemy.isHurting = false;
      this.goto("patrolling");
    });
  }

  // Dying state
  enter_dying() {
    this.enemy.setVelocityX(0);
    this.enemy.playAnimation("rangoli_artist_die_anim");

    // Play random death sound
    const randomDeathSound = this.enemy.deathSounds[Math.floor(Math.random() * this.enemy.deathSounds.length)];
    this.scene.sound.play(randomDeathSound, { volume: 0.3 });

    // Disable enemy melee trigger to prevent further interactions
    if (this.enemy.meleeTrigger) {
      this.enemy.meleeTrigger.setActive(false);
    }

    // Ensure enemy falls down by disabling collision and adding downward force
    this.enemy.body.setEnable(false);
    this.enemy.setVelocityY(200); // Small downward velocity to ensure falling

    // Failsafe: Force death animation if still showing walk sprite after 1.5 seconds
    this.scene.time.delayedCall(1500, () => {
      if (this.enemy && this.enemy.active) {
        const currentTexture = this.enemy.texture.key;
        if (currentTexture.includes("walk") || currentTexture.includes("idle")) {
          console.warn("Rangoli Artist enemy stuck in walk animation, forcing death animation");
          this.enemy.playAnimation("rangoli_artist_die_anim");
        }
      }
    });

    // Destroy enemy after death animation
    this.enemy.once('animationcomplete-rangoli_artist_die_anim', () => {
      this.enemy.destroy();
    });
  }

  // Check if player is in attack range
  isPlayerInRange(player: any): boolean {
    const distance = Phaser.Math.Distance.Between(
      this.enemy.x, this.enemy.y,
      player.x, player.y
    );
    
    // Attack range of 500 pixels (much longer range for ranged enemy)
    if (distance < 500) {
      // Face the player
      this.enemy.facingDirection = player.x > this.enemy.x ? "right" : "left";
      return true;
    }
    
    return false;
  }
}