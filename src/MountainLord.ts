import Phaser from "phaser";
import * as utils from "./utils";
import { enemyConfig, playerConfig } from "./gameConfig.json";
import gameConfig from "./gameConfig.json";

type Direction = "left" | "right";

// Mountain Lord boss class for Stage 4 - Mountain Fortress
export class MountainLord extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  // Character attributes
  facingDirection: Direction;
  walkSpeed: number;
  jumpPower: number;

  // Boss-specific attributes
  maxHealth: number;
  health: number;
  isBoss: boolean;

  // State flags
  isDead: boolean;
  isHurting: boolean;
  isInvulnerable: boolean;
  isAttacking: boolean;
  hurtingDuration: number;
  invulnerableTime: number;
  hurtingTimer?: Phaser.Time.TimerEvent;

  // AI and attack system
  attackCooldown: number;
  lastAttackTime: number;
  attackRange: number;
  detectionRange: number;
  currentAttack: string;
  attackCounter: number; // For attack pattern cycling

  // Movement AI
  lastDirectionChangeTime: number;
  directionChangeDelay: number;

  // Attack trigger
  meleeTrigger: Phaser.GameObjects.Zone;

  // Projectiles group references
  enemyBullets: Phaser.GameObjects.Group;

  // Sound effects
  boulderThrowSound?: Phaser.Sound.BaseSound;
  earthquakeStompSound?: Phaser.Sound.BaseSound;
  stoneSpearThrowSound?: Phaser.Sound.BaseSound;
  boulderCrashSound?: Phaser.Sound.BaseSound;
  mountainLordRoarSound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number, enemyBullets: Phaser.GameObjects.Group) {
    super(scene, x, y, "Mountain Lord_side_view");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "right";
    this.walkSpeed = enemyConfig.walkSpeed.value * 0.6; // Slower than Royal Emperor
    this.jumpPower = playerConfig.jumpPower.value; // Use player's jump power as reference

    // Initialize boss attributes
    this.maxHealth = enemyConfig.maxHealth.value * 10; // Mountain Lord has more health
    this.health = this.maxHealth;
    this.isBoss = true;

    // Initialize state flags
    this.isDead = false;
    this.isHurting = false;
    this.isInvulnerable = false;
    this.isAttacking = false;
    this.hurtingDuration = playerConfig.hurtingDuration.value;
    this.invulnerableTime = gameConfig.bossConfig.bossInvulnerableTime.value;

    // Initialize AI and attack system
    this.attackCooldown = enemyConfig.attackCooldown.value * 0.9; // Slightly slower attacks
    this.lastAttackTime = 0;
    this.attackRange = 450; // Long range for boulder throws
    this.detectionRange = 99999; // Always chase player - boss behavior
    this.currentAttack = "";
    this.attackCounter = 0;

    // Initialize movement AI
    this.lastDirectionChangeTime = 0;
    this.directionChangeDelay = 1200;

    // Set physics properties
    this.body.setGravityY(enemyConfig.gravityY.value);

    // Use utility function to initialize sprite's size, scale, etc.
    const bossHeight = 4.5 * 64; // Mountain Lord is the largest boss
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, bossHeight, 0.8, 0.8);

    // Store projectiles group reference
    this.enemyBullets = enemyBullets;

    // Create melee attack trigger
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 220, 180);
    (this.scene as any).enemyMeleeTriggers?.add(this.meleeTrigger);

    // Initialize sound effects
    this.initializeSounds();
  }

  // Play animation and reset origin and offset
  playAnimation(animKey: string) {
    this.play(animKey, true);
    utils.resetOriginAndOffset(this, this.facingDirection);
  }

  // Main update method
  update(time: number, delta: number, player: any) {
    // Safety check
    if (!this.body || !this.active) {
      return;
    }

    // Update melee trigger position
    utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 220, 180);

    // Don't update AI if dead or hurting
    if (this.isDead || this.isHurting) {
      return;
    }

    // Calculate distance to player
    const distanceToPlayer = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);

    // Boss AI behavior
    if (distanceToPlayer <= this.detectionRange) {
      // Face the player
      this.facingDirection = player.x < this.x ? "left" : "right";
      this.setFlipX(this.facingDirection === "left");

      // Check if can attack
      if (time - this.lastAttackTime > this.attackCooldown && !this.isAttacking) {
        this.performAttack(player, distanceToPlayer, time);
      }
      // Move towards player when not attacking
      else if (!this.isAttacking) {
        this.moveTowardsPlayer(player, distanceToPlayer);
      }
    } else {
      // Patrol behavior when player not detected
      this.patrol(time);
    }

    // Update facing direction sprite flip
    this.setFlipX(this.facingDirection === "left");
  }

  // Mountain Lord's attack pattern - cycles through 3 unique attacks
  performAttack(player: any, distanceToPlayer: number, time: number) {
    this.isAttacking = true;
    this.lastAttackTime = time;

    // Cycle through attacks: Boulder Throw -> Earthquake Stomp -> Stone Spear -> repeat
    switch (this.attackCounter % 3) {
      case 0:
        this.boulderThrowAttack(player);
        break;
      case 1:
        this.earthquakeStompAttack(player, distanceToPlayer);
        break;
      case 2:
        this.stoneSpearThrowAttack(player);
        break;
    }

    this.attackCounter++;
  }

  // Attack 1: Boulder Throw - Heavy projectile attack
  boulderThrowAttack(player: any) {
    this.currentAttack = "boulderThrow";
    this.setVelocityX(0); // Stop moving during attack
    this.playAnimation("mountain_lord_boulder_throw_anim");
    this.boulderThrowSound?.play();
    this.mountainLordRoarSound?.play();

    // Create and throw the boulder after animation starts
    this.scene.time.delayedCall(120, () => {
      this.throwBoulder(player);
    });

    // Set up attack completion handler
    this.once('animationcomplete-mountain_lord_boulder_throw_anim', () => {
      this.isAttacking = false;
      this.currentAttack = "";
      this.playAnimation("mountain_lord_idle_anim");
    });
  }

  // Attack 2: Earthquake Stomp - Area of effect attack
  earthquakeStompAttack(player: any, distanceToPlayer: number) {
    // Only use if player is reasonably close
    if (distanceToPlayer <= 350) {
      this.currentAttack = "earthquakeStomp";
      this.setVelocityX(0); // Stop moving during attack
      this.playAnimation("mountain_lord_earthquake_stomp_anim");
      this.earthquakeStompSound?.play();

      // Create earthquake effects after stomp animation
      this.scene.time.delayedCall(100, () => {
        this.createEarthquakeEffect(player);
      });

      // Set up attack completion handler
      this.once('animationcomplete-mountain_lord_earthquake_stomp_anim', () => {
        this.isAttacking = false;
        this.currentAttack = "";
        this.playAnimation("mountain_lord_idle_anim");
      });
    } else {
      // If player too far, use ranged attack instead
      this.stoneSpearThrowAttack(player);
    }
  }

  // Attack 3: Stone Spear Throw - Fast projectile attack
  stoneSpearThrowAttack(player: any) {
    this.currentAttack = "stoneSpearThrow";
    this.setVelocityX(0); // Stop moving during attack
    this.playAnimation("mountain_lord_stone_spear_throw_anim");
    this.stoneSpearThrowSound?.play();

    // Create and throw the spear after animation
    this.scene.time.delayedCall(80, () => {
      this.throwStoneSpear(player);
    });

    // Set up attack completion handler
    this.once('animationcomplete-mountain_lord_stone_spear_throw_anim', () => {
      this.isAttacking = false;
      this.currentAttack = "";
      this.playAnimation("mountain_lord_idle_anim");
    });
  }

  // Create the Boulder projectile
  throwBoulder(player: any) {
    const centerY = this.y - this.body.height / 2;
    const startX = this.facingDirection === "right" ? this.x + 60 : this.x - 60;

    const boulder = this.scene.add.sprite(startX, centerY - 50, "mountain_boulder");
    this.scene.physics.add.existing(boulder);
    utils.initScale(boulder, { x: 0.5, y: 0.5 }, undefined, 120);

    // Add to enemy bullets group
    this.enemyBullets.add(boulder);

    // Calculate trajectory to player (arc throw)
    const targetX = player.x;
    const targetY = player.y;
    const distance = Phaser.Math.Distance.Between(startX, centerY, targetX, targetY);
    const time = distance / 250; // Boulder travel time
    
    const velocityX = (targetX - startX) / time;
    const velocityY = ((targetY - centerY) / time) - (0.5 * 400 * time); // Arc with gravity

    (boulder.body as Phaser.Physics.Arcade.Body).setVelocity(velocityX, velocityY);
    (boulder.body as Phaser.Physics.Arcade.Body).setGravityY(400);

    // Add rotation to boulder
    this.scene.tweens.add({
      targets: boulder,
      rotation: 2 * Math.PI,
      duration: 1000,
      repeat: -1
    });

    // Destroy boulder after 4 seconds or when it hits ground
    this.scene.time.delayedCall(4000, () => {
      if (boulder.active && this.active && this.scene) {
        this.createBoulderCrash(boulder.x, boulder.y);
        boulder.destroy();
      }
    });
  }

  // Create earthquake effects
  createEarthquakeEffect(player: any) {
    // Create multiple crack effects spreading from the boss
    const numCracks = 5;
    const baseY = this.y;

    for (let i = 0; i < numCracks; i++) {
      const offsetX = (i - 2) * 80; // Spread cracks around boss
      const crackX = this.x + offsetX;

      const crack = this.scene.add.sprite(crackX, baseY, "earthquake_crack_effect");
      utils.initScale(crack, { x: 0.5, y: 1.0 }, undefined, 60);
      
      // Add to enemy bullets group for collision detection
      this.enemyBullets.add(crack);

      // Animate crack appearing
      crack.setAlpha(0);
      this.scene.tweens.add({
        targets: crack,
        alpha: 1,
        duration: 200,
        delay: i * 100 // Stagger crack appearances
      });

      // Remove crack after 1.5 seconds
      this.scene.time.delayedCall(1500 + (i * 100), () => {
        if (crack.active && this.active && this.scene && this.scene.tweens) {
          this.scene.tweens.add({
            targets: crack,
            alpha: 0,
            duration: 500,
            onComplete: () => crack.destroy()
          });
        }
      });
    }

    // Screen shake effect
    this.scene.cameras.main.shake(300, 0.02);
  }

  // Create the Stone Spear projectile
  throwStoneSpear(player: any) {
    const centerY = this.y - this.body.height / 2;
    const startX = this.facingDirection === "right" ? this.x + 50 : this.x - 50;

    const spear = this.scene.add.sprite(startX, centerY, "stone_spear_projectile");
    this.scene.physics.add.existing(spear);
    utils.initScale(spear, { x: 0.5, y: 0.5 }, undefined, 100);

    // Add to enemy bullets group
    this.enemyBullets.add(spear);

    // Calculate direction to player
    const angle = Phaser.Math.Angle.Between(startX, centerY, player.x, player.y);
    const speed = 350; // Fast spear

    (spear.body as Phaser.Physics.Arcade.Body).setVelocity(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    );

    // Rotate spear to face movement direction
    spear.rotation = angle;

    // Destroy spear after 3 seconds
    this.scene.time.delayedCall(3000, () => {
      if (spear.active && this.active && this.scene) {
        spear.destroy();
      }
    });
  }

  // Create boulder crash effect when boulder hits something
  public createBoulderCrash(x: number, y: number) {
    // Safety check to ensure scene is available
    if (!this.scene || !this.scene.add || !this.scene.tweens) {
      console.warn("MountainLord: Cannot create boulder crash effect - scene not available");
      return;
    }
    
    this.boulderCrashSound?.play();
    
    // Create dust cloud effect using earthquake crack sprite temporarily
    const dustEffect = this.scene.add.sprite(x, y, "earthquake_crack_effect");
    dustEffect.setTint(0x8B4513); // Brown tint for dust
    utils.initScale(dustEffect, { x: 0.8, y: 0.8 }, undefined, 100);

    // Animate dust effect
    this.scene.tweens.add({
      targets: dustEffect,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 800,
      onComplete: () => dustEffect.destroy()
    });
  }

  // Move towards player
  moveTowardsPlayer(player: any, distanceToPlayer: number) {
    if (distanceToPlayer > 200) {
      // Move towards player
      const direction = player.x < this.x ? -1 : 1;
      this.setVelocityX(direction * this.walkSpeed);
      this.playAnimation("mountain_lord_idle_anim"); // Mountain Lord doesn't have walk animation
    } else {
      // Stop when close enough
      this.setVelocityX(0);
      this.playAnimation("mountain_lord_idle_anim");
    }
  }

  // Patrol behavior
  patrol(time: number) {
    // Change direction periodically
    if (time - this.lastDirectionChangeTime > this.directionChangeDelay) {
      this.facingDirection = this.facingDirection === "right" ? "left" : "right";
      this.lastDirectionChangeTime = time;
    }

    // Check for cliff edge to prevent falling
    const groundLayer = (this.scene as any).groundLayer;
    if (groundLayer && this.body.onFloor()) {
      // Calculate check position in front of the enemy
      const checkDistance = 32;
      const checkX = this.facingDirection === "right" 
        ? this.x + this.body.width / 2 + checkDistance 
        : this.x - this.body.width / 2 - checkDistance;
      const checkY = this.y + 10;

      // Convert to tile coordinates
      const tileX = groundLayer.worldToTileX(checkX);
      const tileY = groundLayer.worldToTileY(checkY);

      // Check if there's a tile ahead
      const tile = groundLayer.getTileAt(tileX, tileY);
      
      // If no tile ahead (cliff edge), turn around
      if (!tile || tile.index === -1) {
        this.facingDirection = this.facingDirection === "right" ? "left" : "right";
      }
    }

    // Move in current direction
    const direction = this.facingDirection === "right" ? 1 : -1;
    this.setVelocityX(direction * this.walkSpeed * 0.4); // Slower patrol speed
    this.playAnimation("mountain_lord_idle_anim");
  }

  // Damage method
  takeDamage(damage: number) {
    // Check if player is dead - if so, Mountain Lord becomes invincible
    const player = (this.scene as any).player;
    if (player && player.isDead) {
      // Play metal clang sound when attacks hit but don't damage
      // Use a tiny delay to ensure the sound plays properly
      this.scene.time.delayedCall(1, () => {
        this.scene.sound.play("metal_clang_bounce", { volume: 0.3 });
      });
      return;
    }

    if (this.isInvulnerable || this.isDead) {
      // Play metal clang sound when attacks hit but don't damage
      // Use a tiny delay to ensure the sound plays properly
      this.scene.time.delayedCall(1, () => {
        this.scene.sound.play("metal_clang_bounce", { volume: 0.3 });
      });
      return;
    }

    this.health -= damage;
    this.isHurting = true;
    this.isInvulnerable = true;

    // Stop current attack
    this.isAttacking = false;
    this.currentAttack = "";

    // Clear any existing hurt timer
    if (this.hurtingTimer) {
      this.hurtingTimer.destroy();
    }

    // Check for death
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      this.die();
      return;
    }

    // Hurt effect - red tint during entire invulnerability period
    this.setTint(0xff0000); // Red tint

    // Create hurt timer - hurting state ends but tint remains
    this.hurtingTimer = this.scene.time.delayedCall(this.hurtingDuration, () => {
      this.isHurting = false;
      // Don't clear tint yet - keep it for entire invulnerable period

      // Start invulnerable timer - tint cleared when invulnerability ends
      this.scene.time.delayedCall(this.invulnerableTime, () => {
        this.isInvulnerable = false;
        this.clearTint(); // Clear tint when invulnerability ends
      });
    });
  }

  // Death method
  die() {
    this.setVelocityX(0);
    this.isDead = true;
    
    // Remove melee trigger
    if (this.meleeTrigger) {
      this.meleeTrigger.destroy();
    }

    // Play death sound
    this.mountainLordRoarSound?.play();

    // Create earthquake effect on death
    this.createEarthquakeEffect(this);

    // Simple death effect - fade out after 1 second
    this.scene.time.delayedCall(1500, () => {
      if (this.active && this.scene && this.scene.tweens) {
        this.scene.tweens.add({
          targets: this,
          alpha: 0,
          duration: 1000,
          onComplete: () => {
            this.destroy();
          }
        });
      }
    });
  }

  // Get health percentage for UI
  getHealthPercentage(): number {
    return (this.health / this.maxHealth) * 100;
  }

  // Initialize sound effects
  initializeSounds() {
    this.boulderThrowSound = this.scene.sound.add("boulder_throw", {
      volume: 0.3,
    });
    this.earthquakeStompSound = this.scene.sound.add("earthquake_stomp", {
      volume: 0.3,
    });
    this.stoneSpearThrowSound = this.scene.sound.add("stone_spear_throw", {
      volume: 0.3,
    });
    this.boulderCrashSound = this.scene.sound.add("boulder_crash", {
      volume: 0.3,
    });
    this.mountainLordRoarSound = this.scene.sound.add("mountain_lord_roar", {
      volume: 0.3,
    });
  }
}