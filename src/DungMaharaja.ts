import Phaser from "phaser";
import * as utils from "./utils";
import FSM from "phaser3-rex-plugins/plugins/fsm.js";
import { enemyConfig } from "./gameConfig.json";
import { BouncingDungBlob } from "./BouncingDungBlob";

// Custom FSM class for managing Dung Maharaja boss states
class DungMaharajaFSM extends FSM {
  scene: Phaser.Scene;
  boss: DungMaharaja;

  constructor(scene: Phaser.Scene, boss: DungMaharaja) {
    super({
      extend: {
        eventEmitter: new Phaser.Events.EventEmitter(),
      },
    });
    this.scene = scene;
    this.boss = boss;
    
    // Use goto to trigger enter_state function and properly initialize the boss state
    this.goto("idle");
  }

  // Common death check method
  checkDeath() {
    if (this.boss.health <= 0 && !this.boss.isDead) {
      this.boss.health = 0;
      this.boss.isDead = true;
      this.goto("dying");
      return true;
    }
    
    return false;
  }

  // Idle state
  enter_idle() {
    this.boss.setVelocityX(0);
    this.boss.playAnimation("dung_maharaja_idle_anim");
    
    // Set shorter idle duration timer for more aggressive behavior
    this.boss.stateTimer = 1000; // 1 second idle (reduced from 2 seconds)
  }

  update_idle(time: number, delta: number) {
    if (this.checkDeath()) return;

    this.boss.stateTimer -= delta;
    
    if (this.boss.stateTimer <= 0) {
      // Check distance to player
      const player = (this.scene as any).player;
      const distance = Phaser.Math.Distance.Between(this.boss.x, this.boss.y, player.x, player.y);
      
      // Always chase the player aggressively - reduced distance thresholds
      if (distance > 120 && this.boss.canMove) {
        this.goto("moving");
      } else if (distance <= 120 && this.boss.canAttack) {
        // Randomly choose between normal attack and bouncing attack
        if (Math.random() < 0.4) { // 40% chance for bouncing attack
          this.goto("bouncingAttack");
        } else {
          this.goto("attacking");
        }
      } else {
        // Shorter idle period to be more aggressive
        this.boss.stateTimer = 1000; // Reduced from 2000 to 1000
      }
    }
  }

  // Moving state
  enter_moving() {
    this.boss.playAnimation("dung_maharaja_walk_anim");
    this.boss.movementTimer = 4000; // Move for 4 seconds (increased for more aggressive chasing)
  }

  update_moving(time: number, delta: number) {
    if (this.checkDeath()) return;

    const player = (this.scene as any).player;
    this.boss.movementTimer -= delta;
    
    // Move towards player
    if (this.boss.x < player.x) {
      this.boss.setVelocityX(135); // 2.25x faster than original (60 * 2.25 = 135)
      this.boss.facingDirection = "right";
    } else {
      this.boss.setVelocityX(-135);
      this.boss.facingDirection = "left";
    }
    
    this.boss.setFlipX(this.boss.facingDirection === "left");
    
    const distance = Phaser.Math.Distance.Between(this.boss.x, this.boss.y, player.x, player.y);
    
    // Transition conditions - closer distance for more aggressive behavior
    if (distance <= 100 || this.boss.movementTimer <= 0) {
      this.goto("attacking");
    }
  }

  // Attacking state
  enter_attacking() {
    this.boss.setVelocityX(0);
    this.boss.isAttacking = true;
    this.boss.playAnimation("dung_maharaja_attack_anim");
    this.boss.currentMeleeTargets.clear();
    this.boss.attackSound?.play();
    
    // Set attack cooldown
    this.boss.lastAttackTime = Date.now();
    
    // State transition after attack animation completes
    this.boss.once('animationcomplete-dung_maharaja_attack_anim', () => {
      this.boss.isAttacking = false;
      this.boss.currentMeleeTargets.clear();
      
      // Spawn projectile
      this.boss.throwProjectile();
      
      this.goto("idle");
    });
  }

  update_attacking(time: number, delta: number) {
    if (this.checkDeath()) return;

    // Keep still during attack
    this.boss.setVelocityX(0);
  }

  // Bouncing Attack state - shoots multiple bouncing dung blobs
  enter_bouncingAttack() {
    this.boss.setVelocityX(0);
    this.boss.isAttacking = true;
    this.boss.playAnimation("dung_maharaja_attack_anim");
    this.boss.attackSound?.play();
    
    // Set attack cooldown
    this.boss.lastAttackTime = Date.now();
    
    // State transition after attack animation completes
    this.boss.once('animationcomplete-dung_maharaja_attack_anim', () => {
      this.boss.isAttacking = false;
      
      // Spawn multiple bouncing dung blobs
      this.boss.throwBouncingBlobs();
      
      this.goto("idle");
    });
  }

  update_bouncingAttack(time: number, delta: number) {
    if (this.checkDeath()) return;

    // Keep still during attack
    this.boss.setVelocityX(0);
  }

  // Death state
  enter_dying() {
    this.boss.setVelocityX(0);
    this.boss.playAnimation("dung_maharaja_die_anim");
    this.boss.deathSound?.play();

    // Death animation complete handler
    this.boss.once('animationcomplete-dung_maharaja_die_anim', () => {
      this.boss.setActive(false);
      this.boss.setVisible(false);
      this.boss.body.enable = false;
    });
  }
}

type Direction = "left" | "right";

export class DungMaharaja extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  // State machine
  fsm: DungMaharajaFSM;
  
  // Boss attributes
  facingDirection: Direction;
  walkSpeed: number;
  
  // State flags
  isDead: boolean;
  isAttacking: boolean;
  isHurting: boolean;
  isInvulnerable: boolean;
  canMove: boolean;
  canAttack: boolean;
  
  // Health system
  maxHealth: number;
  health: number;
  
  // Attack system
  currentMeleeTargets: Set<any>;
  lastAttackTime: number;
  attackCooldown: number;
  meleeTrigger: Phaser.GameObjects.Zone;
  
  // Timers
  stateTimer: number;
  movementTimer: number;
  
  // Sound effects
  attackSound?: Phaser.Sound.BaseSound;
  hurtSound?: Phaser.Sound.BaseSound;
  deathSound?: Phaser.Sound.BaseSound;
  throwSound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "dung_maharaja_idle_frame1");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize attributes
    this.facingDirection = "left";
    this.walkSpeed = (enemyConfig.walkSpeed.value / 2) * 2.25; // 2.25x faster than before (1.5x increase from previous 1.5x)
    
    // Initialize state flags
    this.isDead = false;
    this.isAttacking = false;
    this.isHurting = false;
    this.isInvulnerable = false;
    this.canMove = true;
    this.canAttack = true;
    
    // Initialize health system (Boss has much more health)
    this.maxHealth = enemyConfig.maxHealth.value * 7; // 7x normal enemy health (increased from 5x)
    this.health = this.maxHealth;
    
    // Initialize attack system
    this.currentMeleeTargets = new Set();
    this.lastAttackTime = 0;
    this.attackCooldown = enemyConfig.attackCooldown.value / 2; // Attacks more frequently
    
    // Initialize timers
    this.stateTimer = 0;
    this.movementTimer = 0;
    
    // Set physics properties
    this.body.setGravityY(enemyConfig.gravityY.value);
    
    // Use utility function to initialize sprite's size, scale, etc.
    const bossHeight = 3 * 64; // Larger than normal characters
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, bossHeight, 0.8, 0.9);

    // Create attack trigger
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 200, 150);
    
    // Add melee trigger to the scene's enemy melee triggers group
    if ((this.scene as any).enemyMeleeTriggers) {
      (this.scene as any).enemyMeleeTriggers.add(this.meleeTrigger);
    }

    // Initialize sound effects
    this.initializeSounds();

    // Initialize state machine
    this.fsm = new DungMaharajaFSM(scene, this);
  }

  // Play animation and reset origin and offset
  playAnimation(animKey: string) {
    this.play(animKey, true);
    utils.resetOriginAndOffset(this, this.facingDirection);
  }

  // Main update method
  update(time: number, delta: number) {
    if (!this.body || !this.active) {
      return;
    }

    // Update attack trigger position
    utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 200, 180);

    // Update attack cooldown
    if (!this.canAttack && Date.now() - this.lastAttackTime > this.attackCooldown) {
      this.canAttack = true;
    }

    // Use state machine update
    this.fsm.update(time, delta);
  }

  // Damage method
  takeDamage(damage: number) {
    if (this.isInvulnerable || this.isDead) return;

    this.health -= damage;
    this.isHurting = true;
    this.isInvulnerable = true;
    
    this.hurtSound?.play();

    // Brief hurt effect
    this.setTint(0xff0000);
    
    // Remove hurt state and invulnerability after short time
    this.scene.time.delayedCall(200, () => {
      this.isHurting = false;
      this.isInvulnerable = false;
      this.clearTint();
    });
  }

  // Throw projectile method
  throwProjectile() {
    if ((this.scene as any).enemyBullets) {
      const centerY = this.y - this.body.height / 2;
      
      // Create projectile
      const projectile = this.scene.physics.add.sprite(this.x, centerY, "cow_dung_projectile");
      (this.scene as any).enemyBullets.add(projectile);
      
      // Set projectile properties
      utils.initScale(projectile, { x: 0.5, y: 0.5 }, undefined, 40);
      projectile.setCollideWorldBounds(true);
      projectile.setBounce(0.3);
      
      // Add collision detection flag
      (projectile as any).readyForCollision = true;
      
      // Calculate direction to player
      const player = (this.scene as any).player;
      const direction = new Phaser.Math.Vector2(player.x - this.x, player.y - centerY);
      direction.normalize();
      
      // Set velocity
      const speed = 300;
      projectile.setVelocity(direction.x * speed, direction.y * speed);
      
      // Play throw sound
      this.throwSound?.play();
      
      // Destroy projectile after some time
      this.scene.time.delayedCall(3000, () => {
        if (projectile && projectile.active) {
          projectile.destroy();
        }
      });
    }
  }

  // Throw multiple bouncing dung blobs all over the screen
  throwBouncingBlobs() {
    const centerY = this.y - this.body.height / 2;
    const numBlobs = 5; // Number of bouncing blobs to spawn
    
    // Play special bouncing attack sound
    this.throwSound?.play();
    
    for (let i = 0; i < numBlobs; i++) {
      // Delay each blob slightly for dramatic effect
      this.scene.time.delayedCall(i * 200, () => {
        const blob = new BouncingDungBlob(this.scene, this.x, centerY);
        
        // Add to enemy bullets group for collision detection
        if ((this.scene as any).enemyBullets) {
          (this.scene as any).enemyBullets.add(blob);
        }
        
        // Launch blob in random direction with high velocity
        const angle = Phaser.Math.Between(0, 360) * (Math.PI / 180);
        const speed = Phaser.Math.Between(250, 400);
        const velocityX = Math.cos(angle) * speed;
        const velocityY = Math.sin(angle) * speed - 200; // Add upward bias
        
        blob.launch(velocityX, velocityY);
      });
    }
  }

  // Initialize sound effects
  initializeSounds() {
    this.attackSound = this.scene.sound.add("dung_throw", { volume: 0.3 });
    this.hurtSound = this.scene.sound.add("enemy_hit", { volume: 0.3 });
    this.deathSound = this.scene.sound.add("enemy_death_1", { volume: 0.3 });
    this.throwSound = this.scene.sound.add("dung_throw", { volume: 0.3 });
  }
}