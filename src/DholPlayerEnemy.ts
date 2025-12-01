import Phaser from "phaser";
import * as utils from "./utils";
import { enemyConfig, powerupConfig } from "./gameConfig.json";
import { HealthPowerup } from "./HealthPowerup";
import FSM from "phaser3-rex-plugins/plugins/fsm.js";

type Direction = "left" | "right" | "up" | "down";

// Dhol Player Enemy class - Acrobatic enemy with cartwheel abilities
export class DholPlayerEnemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  // FSM
  fsm: DholPlayerFSM;

  // Character attributes
  facingDirection: Direction;
  walkSpeed: number;

  // State flags
  isDead: boolean;
  isAttacking: boolean;
  isHurting: boolean;
  isCartwheeling: boolean;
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
  cartwheelSound?: Phaser.Sound.BaseSound;

  // Cartwheel mechanics
  cartwheelSpeed: number;
  cartwheelCooldown: number;
  lastCartwheelTime: number;
  cartwheelDetectionRange: number;
  cartwheelDuration: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "dhol_player_idle_frame1");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "left";
    this.walkSpeed = enemyConfig.walkSpeed.value * 1.5; // Reasonably fast

    // Initialize state flags
    this.isDead = false;
    this.isAttacking = false;
    this.isHurting = false;
    this.isCartwheeling = false;
    this.hasDroppedPowerup = false;

    // Initialize health system
    this.maxHealth = enemyConfig.maxHealth.value;
    this.health = this.maxHealth;

    // Initialize attack system
    this.attackCooldown = enemyConfig.attackCooldown.value;
    this.lastAttackTime = 0;

    // Initialize movement AI
    this.lastDirectionChangeTime = 0;
    this.directionChangeDelay = enemyConfig.directionChangeDelay.value;
    this.jumpPower = 600;
    this.lastJumpTime = 0;
    this.jumpCooldown = 2000;

    // Initialize cartwheel mechanics
    this.cartwheelSpeed = 300;
    this.cartwheelCooldown = 6000; // 6 second cooldown between cartwheels
    this.lastCartwheelTime = 0;
    this.cartwheelDetectionRange = 200;
    this.cartwheelDuration = 600; // Total duration of cartwheel

    // Initialize death sounds array
    this.deathSounds = ["enemy_death_1", "enemy_death_2", "enemy_death_3", "enemy_death_4", "enemy_death_5"];

    // Set physics properties
    this.body.setGravityY(enemyConfig.gravityY.value);
    this.setCollideWorldBounds(true);

    // Use utility function to initialize sprite's size, scale, etc.
    const standardHeight = 110;
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, standardHeight, 0.9, 0.9);

    // Create attack trigger
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 110, 90);
    
    // Add to enemy melee triggers group
    if ((this.scene as any).enemyMeleeTriggers) {
      (this.scene as any).enemyMeleeTriggers.add(this.meleeTrigger);
    }

    // Initialize sound effects
    this.initializeSounds();

    // Initialize FSM
    this.fsm = new DholPlayerFSM(scene, this);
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
    if (!this.isDead) {
      utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 110, 90);
    }

    // Use state machine update
    this.fsm.update(time, delta);
  }

  // Damage method
  takeDamage(damage: number) {
    // Ignore damage if dead, cartwheeling (invulnerable during cartwheel), or already dying
    if (this.isDead || this.isCartwheeling || (this.fsm && this.fsm.state === "dying")) return;

    this.health -= damage;

    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      this.stop();
      this.dropHealthPowerup();
      this.fsm.goto("dying");
    } else {
      this.isHurting = true;
      this.fsm.goto("hurting");
    }
  }

  // Check if player is in attack range
  isPlayerInRange(player: any): boolean {
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    return distance < 120; // Close combat range
  }

  // Check if should perform cartwheel (random chance when player is nearby)
  shouldCartwheel(player: any, time: number): boolean {
    if (time - this.lastCartwheelTime < this.cartwheelCooldown) return false;
    
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    
    // Randomly cartwheel when player is within detection range
    return distance < this.cartwheelDetectionRange && Math.random() < 0.3; // 30% chance
  }

  // Drop health powerup
  private dropHealthPowerup(): void {
    if (this.hasDroppedPowerup) return;

    const dropChance = powerupConfig.dropRate.value;
    if (Math.random() * 100 < dropChance) {
      this.hasDroppedPowerup = true;
      const powerup = new HealthPowerup(this.scene, this.x, this.y - 20);
      
      if ((this.scene as any).powerups) {
        (this.scene as any).powerups.add(powerup);
      }
    }
  }

  // Initialize sound effects
  initializeSounds() {
    this.attackSound = this.scene.sound.add("dung_throw", {
      volume: 0.4,
    });
    this.cartwheelSound = this.scene.sound.add("slide_tackle_whoosh", {
      volume: 0.3,
    });
  }
}

// Simplified Dhol Player FSM class
class DholPlayerFSM extends FSM {
  declare scene: Phaser.Scene;
  enemy: DholPlayerEnemy;

  constructor(scene: Phaser.Scene, enemy: DholPlayerEnemy) {
    super({
      extend: {
        eventEmitter: new Phaser.Events.EventEmitter(),
      },
    });
    this.scene = scene;
    this.enemy = enemy;
    
    // Start in patrolling state
    this.goto("patrolling");
  }

  // Patrolling state
  enter_patrolling() {
    this.enemy.playAnimation("dhol_player_walk_anim");
    console.log("Dhol player patrolling");
  }

  update_patrolling(time: number, delta: number) {
    if (this.enemy.isDead) return;

    const player = (this.scene as any).player;
    if (!player) return;

    // Check if should cartwheel (random chance)
    if (this.enemy.shouldCartwheel(player, time)) {
      this.goto("cartwheeling");
      return;
    }

    // Check if player is in attack range
    if (this.enemy.isPlayerInRange(player)) {
      if (time - this.enemy.lastAttackTime > this.enemy.attackCooldown) {
        this.goto("attacking");
        return;
      }
    }

    // Simple patrolling behavior
    const distance = Phaser.Math.Distance.Between(this.enemy.x, this.enemy.y, player.x, player.y);
    
    if (distance < 400) {
      // Chase player
      this.enemy.facingDirection = player.x > this.enemy.x ? "right" : "left";
      
      // Check for cliff edge
      const groundLayer = (this.scene as any).groundLayer;
      let canMove = true;
      
      if (groundLayer && this.enemy.body.onFloor()) {
        const checkDistance = 32;
        const checkX = this.enemy.facingDirection === "right" 
          ? this.enemy.x + this.enemy.body.width / 2 + checkDistance 
          : this.enemy.x - this.enemy.body.width / 2 - checkDistance;
        const checkY = this.enemy.y + 10;

        const tileX = groundLayer.worldToTileX(checkX);
        const tileY = groundLayer.worldToTileY(checkY);
        const tile = groundLayer.getTileAt(tileX, tileY);
        
        if (!tile || tile.index === -1) {
          canMove = false;
        }
      }

      // Jump towards player if they are higher
      if (this.enemy.body.onFloor() && time - this.enemy.lastJumpTime > this.enemy.jumpCooldown) {
        const verticalDistance = this.enemy.y - player.y;
        const horizontalDistance = Math.abs(this.enemy.x - player.x);
        
        if (verticalDistance > 50 && horizontalDistance < 180 && canMove) {
          this.enemy.body.setVelocityY(-this.enemy.jumpPower);
          this.enemy.lastJumpTime = time;
        }
      }

      // Move towards player
      if (canMove) {
        const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed : -this.enemy.walkSpeed;
        this.enemy.setVelocityX(velocity);
      } else {
        this.enemy.setVelocityX(0);
      }
    } else {
      // Patrol with random direction changes
      if (time - this.enemy.lastDirectionChangeTime > this.enemy.directionChangeDelay) {
        if (Math.random() < 0.3) {
          this.enemy.facingDirection = this.enemy.facingDirection === "right" ? "left" : "right";
          this.enemy.lastDirectionChangeTime = time;
        }
      }
      
      const velocity = this.enemy.facingDirection === "right" ? this.enemy.walkSpeed * 0.5 : -this.enemy.walkSpeed * 0.5;
      this.enemy.setVelocityX(velocity);
    }

    // Update facing direction
    this.enemy.setFlipX(this.enemy.facingDirection === "left");
  }

  // Cartwheeling state - invulnerable spinning attack
  enter_cartwheeling() {
    this.enemy.isCartwheeling = true;
    this.enemy.playAnimation("dhol_player_cartwheel_anim");
    this.enemy.cartwheelSound?.play();
    this.enemy.lastCartwheelTime = this.scene.time.now;

    console.log("Dhol player performing acrobatic cartwheel!");

    // Set cartwheel velocity towards player
    const player = (this.scene as any).player;
    if (player) {
      this.enemy.facingDirection = player.x > this.enemy.x ? "right" : "left";
      const cartwheelVelocityX = this.enemy.facingDirection === "right" ? this.enemy.cartwheelSpeed : -this.enemy.cartwheelSpeed;
      this.enemy.setVelocityX(cartwheelVelocityX);
    }

    // End cartwheel after duration
    this.scene.time.delayedCall(this.enemy.cartwheelDuration, () => {
      this.enemy.isCartwheeling = false;
      this.enemy.setVelocityX(0);
      this.goto("patrolling");
    });
  }

  update_cartwheeling(time: number, delta: number) {
    if (this.enemy.isDead) return;

    // Continue cartwheel velocity
    const player = (this.scene as any).player;
    if (player) {
      const cartwheelVelocityX = this.enemy.facingDirection === "right" ? this.enemy.cartwheelSpeed : -this.enemy.cartwheelSpeed;
      this.enemy.setVelocityX(cartwheelVelocityX);
    }

    // Update facing direction
    this.enemy.setFlipX(this.enemy.facingDirection === "left");
  }

  // Attacking state
  enter_attacking() {
    this.enemy.isAttacking = true;
    this.enemy.setVelocityX(0);
    this.enemy.playAnimation("dhol_player_attack_anim");
    this.enemy.attackSound?.play();
    this.enemy.lastAttackTime = this.scene.time.now;

    // Create visual sound wave effect
    this.createSoundWaveEffect();

    // State transition after attack animation completes
    this.enemy.once('animationcomplete-dhol_player_attack_anim', () => {
      this.enemy.isAttacking = false;
      this.goto("patrolling");
    });
  }

  update_attacking(time: number, delta: number) {
    if (this.enemy.isDead) return;

    // Stay still during attack
    this.enemy.setVelocityX(0);
    this.enemy.setFlipX(this.enemy.facingDirection === "left");
  }

  // Hurting state
  enter_hurting() {
    this.enemy.setVelocityX(0);
    
    // Hurt stun timer
    this.scene.time.delayedCall(150, () => {
      this.enemy.isHurting = false;
      this.goto("patrolling");
    });
  }

  // Dying state
  enter_dying() {
    this.enemy.setVelocityX(0);
    this.enemy.playAnimation("dhol_player_die_anim");

    // Play random death sound
    const randomDeathSound = this.enemy.deathSounds[Math.floor(Math.random() * this.enemy.deathSounds.length)];
    this.scene.sound.play(randomDeathSound, { volume: 0.3 });

    // Disable enemy melee trigger
    if (this.enemy.meleeTrigger) {
      this.enemy.meleeTrigger.setActive(false);
    }

    // Disable physics body
    this.enemy.body.setEnable(false);

    // Destroy enemy after death animation
    this.enemy.once('animationcomplete-dhol_player_die_anim', () => {
      this.enemy.destroy();
    });
  }

  // Create visual sound wave effect
  createSoundWaveEffect() {
    const scene = this.scene as any;
    
    // Create multiple expanding ring effects for sound waves
    for (let i = 0; i < 3; i++) {
      scene.time.delayedCall(i * 100, () => {
        const waveX = this.enemy.facingDirection === "right" 
          ? this.enemy.x + 60 + (i * 40)
          : this.enemy.x - 60 - (i * 40);
        const waveY = this.enemy.y - this.enemy.body.height / 2;
        
        // Use water splash VFX as sound wave visual
        const wave = scene.add.image(waveX, waveY, "water_splash_vfx");
        utils.initScale(wave, { x: 0.5, y: 0.5 }, undefined, 60 + (i * 20));
        wave.setAlpha(0.7 - (i * 0.2));
        wave.setTint(0xFFD700); // Golden color for sound waves
        
        // Animate the wave expanding and fading
        scene.tweens.add({
          targets: wave,
          scaleX: wave.scaleX * 2,
          scaleY: wave.scaleY * 2,
          alpha: 0,
          duration: 600,
          ease: 'Power2',
          onComplete: () => {
            wave.destroy();
          }
        });
      });
    }
  }
}