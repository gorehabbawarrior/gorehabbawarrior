import Phaser from "phaser";
import FSM from "phaser3-rex-plugins/plugins/fsm.js";
import * as utils from "./utils";
import { enemyConfig, powerupConfig } from "./gameConfig.json";
import { HealthPowerup } from "./HealthPowerup";

type Direction = "left" | "right";

// Dung Slinger Enemy class
export class DungSlingerEnemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  // Enemy FSM
  fsm: EnemyFSM;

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
  jumpPower: number;
  lastJumpTime: number;
  jumpCooldown: number;

  // Sound effects
  attackSound?: Phaser.Sound.BaseSound;
  deathSounds: string[];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "enemy_idle_frame1");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "left";
    this.walkSpeed = enemyConfig.walkSpeed.value * 1.8; // Faster for close-range combat

    // Initialize state flags
    this.isDead = false;
    this.isAttacking = false;
    this.isHurting = false;
    this.hasDroppedPowerup = false;

    // Initialize health system
    this.maxHealth = enemyConfig.maxHealth.value;
    this.health = this.maxHealth;

    // Initialize attack system
    this.attackCooldown = enemyConfig.attackCooldown.value;
    this.lastAttackTime = 0;

    // Initialize movement AI
    this.lastDirectionChangeTime = 0;
    this.directionChangeDelay = enemyConfig.directionChangeDelay.value * 0.4; // More frequent direction changes
    this.jumpPower = 500; // Jumping ability for aggressive movement
    this.lastJumpTime = 0;
    this.jumpCooldown = 1800; // Jump every 1.8 seconds

    // Initialize death sounds array with all 5 variations
    this.deathSounds = ["enemy_death_1", "enemy_death_2", "enemy_death_3", "enemy_death_4", "enemy_death_5"];

    // Set physics properties (side-scroller needs gravity)
    this.body.setGravityY(enemyConfig.gravityY.value);

    // Use utility function to initialize sprite's size, scale, etc.
    const standardHeight = 128;
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, standardHeight, 0.9, 0.9);

    // Create attack trigger - much smaller melee range
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 80, 60);
    
    // Add to enemy melee triggers group
    if ((this.scene as any).enemyMeleeTriggers) {
      (this.scene as any).enemyMeleeTriggers.add(this.meleeTrigger);
    }

    // Initialize sound effects
    this.initializeSounds();

    // Initialize FSM
    this.fsm = new EnemyFSM(scene, this);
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

    // Quick detection for dead enemies stuck in wrong animation
    if (this.isDead && this.anims.currentAnim && this.anims.currentAnim.key !== "enemy_die_anim") {
      this.fsm.goto("dying");
    }

    // Update attack trigger position (only if not dying)
    if (!this.isDead) {
      utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 80, 60);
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

// Enemy FSM class
class EnemyFSM extends FSM {
  declare scene: Phaser.Scene;
  enemy: DungSlingerEnemy;

  constructor(scene: Phaser.Scene, enemy: DungSlingerEnemy) {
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
    this.enemy.playAnimation("enemy_walk_anim");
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
      if (distance < 400) { // Detection range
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
            // Stay at cliff edge but still face player
          }
        }

        // Jump towards player if they are higher and within reasonable range
        if (this.enemy.body.onFloor() && time - this.enemy.lastJumpTime > this.enemy.jumpCooldown) {
          const verticalDistance = this.enemy.y - player.y;
          const horizontalDistance = Math.abs(this.enemy.x - player.x);
          
          // Jump if player is above and within jumping range
          if (verticalDistance > 50 && horizontalDistance < 200 && canMoveTowardsPlayer) {
            this.enemy.body.setVelocityY(-this.enemy.jumpPower);
            this.enemy.lastJumpTime = time;
          }
        }

        // Move towards player (or stop if at cliff edge)
        if (canMoveTowardsPlayer) {
          const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed : -this.enemy.walkSpeed;
          this.enemy.setVelocityX(velocity);
        } else {
          this.enemy.setVelocityX(0);
        }
      } else {
        // Player not in detection range - simple patrol behavior with direction changes
        if (time - this.enemy.lastDirectionChangeTime > this.enemy.directionChangeDelay * 3) {
          // Check for cliff edge to prevent falling during patrol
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
            if (!tile || tile.index === -1 || Math.random() < 0.3) {
              this.enemy.facingDirection = this.enemy.facingDirection === "right" ? "left" : "right";
              this.enemy.lastDirectionChangeTime = time;
            }
          } else {
            // Random direction change when not on ground
            if (Math.random() < 0.3) {
              this.enemy.facingDirection = this.enemy.facingDirection === "right" ? "left" : "right";
              this.enemy.lastDirectionChangeTime = time;
            }
          }
        }

        // Move in facing direction during patrol
        const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed * 0.7 : -this.enemy.walkSpeed * 0.7;
        this.enemy.setVelocityX(velocity);
      }
    } else {
      // No player reference - simple patrol behavior
      const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed * 0.7 : -this.enemy.walkSpeed * 0.7;
      this.enemy.setVelocityX(velocity);
    }

    // Update facing direction
    this.enemy.setFlipX(this.enemy.facingDirection === "left");
  }

  // Attacking state
  enter_attacking() {
    this.enemy.isAttacking = true;
    this.enemy.setVelocityX(0);
    this.enemy.playAnimation("enemy_throw_anim");
    this.enemy.attackSound?.play();
    this.enemy.lastAttackTime = this.scene.time.now;

    // Create projectile
    this.createProjectile();

    // State transition after attack animation completes
    this.enemy.once('animationcomplete-enemy_throw_anim', () => {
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

  // Create enemy projectile
  createProjectile() {
    const scene = this.scene as any;
    if (scene.enemyBullets) {
      // Calculate projectile start position - much further from enemy to prevent instant collision
      const centerY = this.enemy.y - this.enemy.body.height / 2;
      const projectileX = this.enemy.facingDirection === "right" 
        ? this.enemy.x + this.enemy.body.width / 2 + 30  // Spawn closer to enemy
        : this.enemy.x - this.enemy.body.width / 2 - 30; // Spawn closer to enemy
      const projectileY = centerY - 10;

      // Create enemy cow dung projectile
      const projectile = scene.physics.add.sprite(projectileX, projectileY, "cow_dung_projectile");
      

      // Initialize projectile scale and properties with hitbox matching visual sprite exactly
      utils.initScale(projectile, { x: 0.5, y: 0.5 }, undefined, 32, 1.0, 1.0); // Hitbox matches visual sprite exactly
      projectile.setTint(0xD2B48C); // Light tan brown for better visibility
      
      // Set projectile velocity
      const speed = 300;
      const velocityX = this.enemy.facingDirection === "right" ? speed : -speed;
      projectile.setVelocityX(velocityX);
      
      // Mark projectile as not ready for collision yet
      projectile.readyForCollision = false;
      
      // DON'T add to collision group yet - wait until projectile is ready
      // scene.enemyBullets.add(projectile);  // Commented out for now
      
      // Enable collision detection after projectile has had time to travel away from spawn
      scene.time.delayedCall(300, () => {  // Increased to 300ms
        if (projectile && projectile.active) {
          projectile.readyForCollision = true;
          // NOW add to collision group when ready
          scene.enemyBullets.add(projectile);
          // Projectile is now ready for collision
        }
      });
      
      // Auto destroy projectile after 3 seconds
      scene.time.delayedCall(3000, () => {
        if (projectile && projectile.active) {
          projectile.destroy();
        }
      });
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
    this.enemy.playAnimation("enemy_die_anim");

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
          console.warn("Enemy stuck in walk animation, forcing death animation");
          this.enemy.playAnimation("enemy_die_anim");
        }
      }
    });

    // Destroy enemy after death animation
    this.enemy.once('animationcomplete-enemy_die_anim', () => {
      this.enemy.destroy();
    });
  }

  // Check if player is in attack range
  isPlayerInRange(player: any): boolean {
    const distance = Phaser.Math.Distance.Between(
      this.enemy.x, this.enemy.y,
      player.x, player.y
    );
    
    // Attack range of 250 pixels (reduced from 350)
    if (distance < 250) {
      // Face the player
      this.enemy.facingDirection = player.x > this.enemy.x ? "right" : "left";
      return true;
    }
    
    return false;
  }
}