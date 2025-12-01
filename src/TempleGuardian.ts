import Phaser from "phaser";
import * as utils from "./utils";
import { enemyConfig } from "./gameConfig.json";

type Direction = "left" | "right";

// Temple Guardian boss class - inherits from Phaser physics sprite
export class TempleGuardian extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  // Character attributes
  facingDirection: Direction;
  walkSpeed: number;

  // State flags
  isDead: boolean;
  isAttacking: boolean;
  isHurting: boolean;
  isInvulnerable: boolean;
  hurtingDuration: number;
  invulnerableTime: number;
  hurtingTimer?: Phaser.Time.TimerEvent;

  // Combat system
  attackCooldown: number;
  lastAttackTime: number;
  currentMeleeTargets: Set<any>;
  currentAttackType: "spear_thrust" | "shield_bash";
  spearThrustCooldown: number;
  shieldBashCooldown: number;

  // Health system
  maxHealth: number;
  health: number;

  // Attack trigger
  meleeTrigger: Phaser.GameObjects.Zone;

  // Movement system
  lastDirectionChangeTime: number;
  directionChangeDelay: number;
  currentTarget?: any;
  aggroRange: number;
  attackRange: number;

  // Sound effects
  attackSound?: Phaser.Sound.BaseSound;
  hurtSound?: Phaser.Sound.BaseSound;
  deathSound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "temple_guardian_idle_frame1");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "left";
    this.walkSpeed = enemyConfig.walkSpeed.value * 1.2; // Slightly reduced speed from 1.5x to 1.2x

    // Initialize state flags
    this.isDead = false;
    this.isAttacking = false;
    this.isHurting = false;
    this.isInvulnerable = false;
    this.hurtingDuration = 100; // 100ms hurt stun
    this.invulnerableTime = 800; // 800ms invulnerability

    // Initialize combat system
    this.attackCooldown = enemyConfig.attackCooldown.value * 0.75; // 25% faster attacks than regular enemies
    this.lastAttackTime = 0;
    this.currentMeleeTargets = new Set();
    this.currentAttackType = "spear_thrust";
    this.spearThrustCooldown = 1800; // 1.8 seconds
    this.shieldBashCooldown = 2500; // 2.5 seconds

    // Initialize health system
    this.maxHealth = enemyConfig.maxHealth.value * 5; // 5x health of regular enemies (300 HP)
    this.health = this.maxHealth;

    // Set physics properties
    this.body.setGravityY(enemyConfig.gravityY.value);

    // Use utility function to initialize sprite's size, scale, etc.
    const bossHeight = 256; // Larger than regular enemies
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, bossHeight, 0.7, 0.9);

    // Initialize movement system
    this.lastDirectionChangeTime = 0;
    this.directionChangeDelay = 2000; // 2 seconds
    this.aggroRange = 99999; // Always chase player - boss behavior
    this.attackRange = 150;

    // Create attack trigger (larger range for boss)
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 200, 120);

    // Initialize sound effects
    this.initializeSounds();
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

    // Skip update if dead or hurting
    if (this.isDead || this.isHurting) {
      return;
    }

    // Update attack trigger position
    utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 200, 120);

    // Find player target
    this.findTarget();

    // Update AI behavior
    this.updateAI(time);

    // Update facing direction
    this.setFlipX(this.facingDirection === "left");
  }

  // Find player target
  findTarget(): void {
    const scene = this.scene as any;
    if (scene.player) {
      const player = scene.player;
      const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
      
      if (distance <= this.aggroRange && !player.isDead) {
        this.currentTarget = player;
      } else if (distance > this.aggroRange * 1.5) {
        this.currentTarget = undefined;
      }
    }
  }

  // Update AI behavior
  updateAI(time: number): void {
    if (!this.currentTarget) {
      // Idle behavior - slow patrol
      this.patrol(time);
      this.playAnimation("temple_guardian_idle_anim");
      return;
    }

    const targetDistance = Phaser.Math.Distance.Between(
      this.x, this.y, 
      this.currentTarget.x, this.currentTarget.y
    );

    // Face the target
    if (this.currentTarget.x < this.x) {
      this.facingDirection = "left";
    } else {
      this.facingDirection = "right";
    }

    // Attack if in range and cooldown is ready
    if (targetDistance <= this.attackRange) {
      this.performAlternatingAttack(time);
    }
    // Move towards target if not in attack range
    else if (targetDistance > this.attackRange) {
      this.moveTowardsTarget();
      this.playAnimation("temple_guardian_walk_anim");
    }
    // Wait in idle if in range but cooldown not ready
    else {
      this.setVelocityX(0);
      this.playAnimation("temple_guardian_idle_anim");
    }
  }

  // Patrol behavior for when no target
  patrol(time: number): void {
    // Change direction periodically
    if (time - this.lastDirectionChangeTime >= this.directionChangeDelay) {
      this.facingDirection = this.facingDirection === "left" ? "right" : "left";
      this.lastDirectionChangeTime = time;
    }

    // Move slowly in current direction
    const moveSpeed = this.walkSpeed * 0.3; // Slow patrol
    if (this.facingDirection === "left") {
      this.setVelocityX(-moveSpeed);
    } else {
      this.setVelocityX(moveSpeed);
    }
  }

  // Move towards current target
  moveTowardsTarget(): void {
    if (!this.currentTarget) return;

    const direction = this.currentTarget.x < this.x ? -1 : 1;
    this.setVelocityX(direction * this.walkSpeed);
  }

  // Perform alternating attacks
  performAlternatingAttack(time: number): void {
    // Check cooldowns for each attack type
    const spearReady = time - this.lastAttackTime >= this.spearThrustCooldown;
    const bashReady = time - this.lastAttackTime >= this.shieldBashCooldown;

    // If neither attack is ready, return
    if (!spearReady && !bashReady) {
      return;
    }

    // Choose attack type based on what's available and alternate
    let attackType: "spear_thrust" | "shield_bash";
    if (spearReady && bashReady) {
      // Both are ready, alternate
      attackType = this.currentAttackType === "spear_thrust" ? "shield_bash" : "spear_thrust";
    } else if (spearReady) {
      attackType = "spear_thrust";
    } else {
      attackType = "shield_bash";
    }

    this.performSpecificAttack(time, attackType);
  }

  // Perform specific attack type
  performSpecificAttack(time: number, attackType: "spear_thrust" | "shield_bash"): void {
    this.isAttacking = true;
    this.lastAttackTime = time;
    this.currentAttackType = attackType;
    this.setVelocityX(0);
    this.currentMeleeTargets.clear();

    const animationKey = attackType === "spear_thrust" ? 
      "temple_guardian_spear_thrust_anim" : 
      "temple_guardian_shield_bash_anim";

    this.playAnimation(animationKey);
    this.attackSound?.play();

    // State transition after attack animation completes
    this.once(`animationcomplete-${animationKey}`, () => {
      this.isAttacking = false;
      this.currentMeleeTargets.clear();
    });
  }

  // Damage method
  takeDamage(damage: number) {
    if (this.isInvulnerable || this.isDead) return;

    this.health -= damage;
    this.isHurting = true;
    this.isInvulnerable = true;

    // Play hurt sound
    this.hurtSound?.play();

    // Check for death
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      this.die();
      return;
    }

    // Hurt stun timer
    this.hurtingTimer = this.scene.time.delayedCall(this.hurtingDuration, () => {
      this.isHurting = false;
      this.hurtingTimer = undefined;
    });

    // Blinking effect during invulnerable time
    this.scene.tweens.add({
      targets: this,
      alpha: { from: 0.3, to: 1.0 },
      duration: 100,
      repeat: Math.floor(this.invulnerableTime / 200),
      yoyo: true,
      onComplete: () => {
        this.alpha = 1.0;
        this.isInvulnerable = false;
      }
    });
  }

  // Death method
  die(): void {
    this.isDead = true;
    this.setVelocityX(0);

    // Cleanup hurt timer if exists
    if (this.hurtingTimer) {
      this.hurtingTimer.destroy();
      this.hurtingTimer = undefined;
    }

    this.playAnimation("temple_guardian_die_anim");
    this.deathSound?.play();

    // Destroy enemy after death animation
    this.once('animationcomplete-temple_guardian_die_anim', () => {
      this.destroy();
    });

    // Failsafe: destroy after 2 seconds if animation doesn't complete
    this.scene.time.delayedCall(2000, () => {
      if (this.active) {
        this.destroy();
      }
    });
  }

  // Get health percentage
  getHealthPercentage(): number {
    return (this.health / this.maxHealth) * 100;
  }

  // Initialize sound effects
  initializeSounds() {
    // Use existing enemy sounds as Temple Guardian doesn't have unique sounds yet
    this.attackSound = this.scene.sound.add("dung_throw", {
      volume: 0.4,
    });
    this.hurtSound = this.scene.sound.add("enemy_hit", {
      volume: 0.3,
    });
    this.deathSound = this.scene.sound.add("enemy_death_1", {
      volume: 0.3,
    });
  }
}