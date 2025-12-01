import Phaser from "phaser";
import * as utils from "./utils";
import { enemyConfig, playerConfig } from "./gameConfig.json";

type Direction = "left" | "right";

// Royal Emperor boss class for Stage 3 - Royal Palace
export class RoyalEmperor extends Phaser.Physics.Arcade.Sprite {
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
  royalScepterSlamSound?: Phaser.Sound.BaseSound;
  magicalOrbCastSound?: Phaser.Sound.BaseSound;
  goldenWaveAttackSound?: Phaser.Sound.BaseSound;
  royalEmperorRoarSound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number, enemyBullets: Phaser.GameObjects.Group) {
    super(scene, x, y, "Royal Emperor_side_view");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "right";
    this.walkSpeed = enemyConfig.walkSpeed.value * 0.7; // Slower than normal enemies
    this.jumpPower = playerConfig.jumpPower.value; // Use player's jump power as reference

    // Initialize boss attributes
    this.maxHealth = enemyConfig.maxHealth.value * 8; // Boss has 8x health
    this.health = this.maxHealth;
    this.isBoss = true;

    // Initialize state flags
    this.isDead = false;
    this.isHurting = false;
    this.isInvulnerable = false;
    this.isAttacking = false;
    this.hurtingDuration = playerConfig.hurtingDuration.value;
    this.invulnerableTime = playerConfig.invulnerableTime.value;

    // Initialize AI and attack system
    this.attackCooldown = enemyConfig.attackCooldown.value * 0.8; // Faster attacks for boss
    this.lastAttackTime = 0;
    this.attackRange = 400; // Longer range for boss
    this.detectionRange = 99999; // Always chase player - boss behavior
    this.currentAttack = "";
    this.attackCounter = 0;

    // Initialize movement AI
    this.lastDirectionChangeTime = 0;
    this.directionChangeDelay = 1000;

    // Set physics properties
    this.body.setGravityY(enemyConfig.gravityY.value);

    // Use utility function to initialize sprite's size, scale, etc.
    const bossHeight = 4 * 64; // Bosses are larger
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, bossHeight, 0.8, 0.8);

    // Store projectiles group reference
    this.enemyBullets = enemyBullets;

    // Create melee attack trigger
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 200, 160);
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
    utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 200, 160);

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

  // Royal Emperor's attack pattern - cycles through 3 unique attacks
  performAttack(player: any, distanceToPlayer: number, time: number) {
    this.isAttacking = true;
    this.lastAttackTime = time;

    // Cycle through attacks: Scepter Slam -> Royal Orb -> Golden Wave -> repeat
    switch (this.attackCounter % 3) {
      case 0:
        this.scepterSlamAttack(player, distanceToPlayer);
        break;
      case 1:
        this.royalOrbAttack(player);
        break;
      case 2:
        this.goldenWaveAttack();
        break;
    }

    this.attackCounter++;
  }

  // Attack 1: Scepter Slam - Close range melee attack
  scepterSlamAttack(player: any, distanceToPlayer: number) {
    // Only use if player is close enough
    if (distanceToPlayer <= 250) {
      this.currentAttack = "scepterSlam";
      this.setVelocityX(0); // Stop moving during attack
      this.playAnimation("royal_emperor_scepter_slam_anim");
      this.royalScepterSlamSound?.play();
      this.royalEmperorRoarSound?.play();

      // Set up attack completion handler
      this.once('animationcomplete-royal_emperor_scepter_slam_anim', () => {
        this.isAttacking = false;
        this.currentAttack = "";
        this.playAnimation("royal_emperor_idle_anim");
      });
    } else {
      // If player too far, use different attack
      this.royalOrbAttack(player);
    }
  }

  // Attack 2: Royal Orb - Magical projectile that homes toward player
  royalOrbAttack(player: any) {
    this.currentAttack = "royalOrb";
    this.setVelocityX(0); // Stop moving during attack
    this.playAnimation("royal_emperor_royal_orb_cast_anim");
    this.magicalOrbCastSound?.play();

    // Create and fire the royal orb after cast animation
    this.scene.time.delayedCall(100, () => {
      this.fireRoyalOrb(player);
    });

    // Set up attack completion handler
    this.once('animationcomplete-royal_emperor_royal_orb_cast_anim', () => {
      this.isAttacking = false;
      this.currentAttack = "";
      this.playAnimation("royal_emperor_idle_anim");
    });
  }

  // Attack 3: Golden Wave - Ground traveling energy wave
  goldenWaveAttack() {
    this.currentAttack = "goldenWave";
    this.setVelocityX(0); // Stop moving during attack
    this.playAnimation("royal_emperor_golden_wave_anim");
    this.goldenWaveAttackSound?.play();

    // Create the golden wave effect
    this.scene.time.delayedCall(150, () => {
      this.createGoldenWave();
    });

    // Set up attack completion handler
    this.once('animationcomplete-royal_emperor_golden_wave_anim', () => {
      this.isAttacking = false;
      this.currentAttack = "";
      this.playAnimation("royal_emperor_idle_anim");
    });
  }

  // Create the Royal Orb projectile
  fireRoyalOrb(player: any) {
    const centerY = this.y - this.body.height / 2;
    const startX = this.facingDirection === "right" ? this.x + 50 : this.x - 50;

    const orb = this.scene.add.sprite(startX, centerY, "royal_golden_orb");
    this.scene.physics.add.existing(orb);
    utils.initScale(orb, { x: 0.5, y: 0.5 }, undefined, 80);

    // Add to enemy bullets group
    this.enemyBullets.add(orb);

    // Calculate direction to player with some prediction
    const predictedPlayerX = player.x + (player.body.velocity.x * 0.3);
    const predictedPlayerY = player.y + (player.body.velocity.y * 0.3);
    
    const angle = Phaser.Math.Angle.Between(startX, centerY, predictedPlayerX, predictedPlayerY);
    const speed = 200;

    (orb.body as Phaser.Physics.Arcade.Body).setVelocity(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    );

    // Rotate orb to face movement direction
    orb.rotation = angle;

    // Destroy orb after 3 seconds
    this.scene.time.delayedCall(3000, () => {
      if (orb.active) {
        orb.destroy();
      }
    });
  }

  // Create the Golden Wave effect
  createGoldenWave() {
    const groundY = this.y;
    const startX = this.x;
    const direction = this.facingDirection === "right" ? 1 : -1;

    // Create the wave sprite
    const wave = this.scene.add.sprite(startX, groundY, "golden_wave_effect");
    this.scene.physics.add.existing(wave);
    utils.initScale(wave, { x: 0.5, y: 1.0 }, undefined, 100);

    // Set wave direction
    wave.setFlipX(direction === -1);

    // Add to enemy bullets group for collision detection
    this.enemyBullets.add(wave);

    // Move the wave along the ground
    (wave.body as Phaser.Physics.Arcade.Body).setVelocityX(direction * 300);

    // Destroy wave after traveling for 2 seconds
    this.scene.time.delayedCall(2000, () => {
      if (wave.active) {
        wave.destroy();
      }
    });
  }

  // Move towards player
  moveTowardsPlayer(player: any, distanceToPlayer: number) {
    if (distanceToPlayer > 150) {
      // Move towards player
      const direction = player.x < this.x ? -1 : 1;
      this.setVelocityX(direction * this.walkSpeed);
      this.playAnimation("royal_emperor_idle_anim"); // Emperor doesn't have walk animation
    } else {
      // Stop when close enough
      this.setVelocityX(0);
      this.playAnimation("royal_emperor_idle_anim");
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
    this.setVelocityX(direction * this.walkSpeed * 0.5); // Slower patrol speed
    this.playAnimation("royal_emperor_idle_anim");
  }

  // Damage method
  takeDamage(damage: number) {
    if (this.isInvulnerable || this.isDead) return;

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

    // Hurt effect - flash the sprite
    this.setTint(0xff0000); // Red tint

    // Create hurt timer
    this.hurtingTimer = this.scene.time.delayedCall(this.hurtingDuration, () => {
      this.isHurting = false;
      this.clearTint();

      // Start invulnerable timer
      this.scene.time.delayedCall(this.invulnerableTime, () => {
        this.isInvulnerable = false;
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
    this.royalEmperorRoarSound?.play();

    // Simple death effect - fade out after 1 second
    this.scene.time.delayedCall(1000, () => {
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 1000,
        onComplete: () => {
          this.destroy();
        }
      });
    });
  }

  // Get health percentage for UI
  getHealthPercentage(): number {
    return (this.health / this.maxHealth) * 100;
  }

  // Initialize sound effects
  initializeSounds() {
    this.royalScepterSlamSound = this.scene.sound.add("royal_scepter_slam", {
      volume: 0.3,
    });
    this.magicalOrbCastSound = this.scene.sound.add("magical_orb_cast", {
      volume: 0.3,
    });
    this.goldenWaveAttackSound = this.scene.sound.add("golden_wave_attack", {
      volume: 0.3,
    });
    this.royalEmperorRoarSound = this.scene.sound.add("royal_emperor_roar", {
      volume: 0.3,
    });
  }
}