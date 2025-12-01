import Phaser from "phaser";
import * as utils from "./utils";
import { playerConfig } from "./gameConfig.json";
import { WarriorFSM } from "./WarriorFSM";

type Direction = "left" | "right";

// Gorehabba Warrior player class - inherits from Phaser physics sprite
export class GorehabbaWarrior extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  // State machine
  fsm: WarriorFSM;

  // Character attributes
  facingDirection: Direction;
  walkSpeed: number;
  jumpPower: number;
  doubleJumpPower: number;
  doubleJumpCooldown: number;

  // State flags
  isDead: boolean;
  isThrowing: boolean;
  isHurting: boolean;
  isInvulnerable: boolean;
  isStationaryJump: boolean;
  hurtingDuration: number;
  invulnerableTime: number;
  hurtingTimer?: Phaser.Time.TimerEvent;

  // Double jump system
  canDoubleJump: boolean;
  lastDoubleJumpTime: number;
  hasUsedDoubleJump: boolean;

  // Charge shot system
  canChargeShot: boolean;
  isChargingShot: boolean;
  isPreparingToCharge: boolean; // Track preparation phase before actual charging
  chargeStartTime: number;
  maxChargeTime: number;
  currentChargeLevel: number;
  chargeDelayTimer?: Phaser.Time.TimerEvent;

  // Turd landmine system
  canTurdLandmine: boolean;
  lastLandmineTime: number;
  landmineCooldown: number;

  // Shooting cooldown system for rapid fire
  lastShotTime: number;
  shotCooldown: number;

  // Magic TP ride system
  canMagicTPRide: boolean;
  isRidingTP: boolean;
  tpRideSprite: Phaser.GameObjects.Sprite | null;
  tpRideDuration: number;
  tpRideSpeed: number;
  tpRideCooldown: number;
  lastTpRideTime: number;
  wasTpRideReady: boolean;

  // Legacy trail system (unused)
  speedBoostActive: boolean;
  motionTrailSprites: Phaser.GameObjects.Sprite[];
  trailUpdateTimer: number;
  trailUpdateDelay: number;

  // Attack target tracking system
  currentMeleeTargets: Set<any>;

  // Health system
  maxHealth: number;
  health: number;

  // Attack trigger
  meleeTrigger: Phaser.GameObjects.Zone;

  // Sound effects
  jumpSound?: Phaser.Sound.BaseSound;
  throwSound?: Phaser.Sound.BaseSound;
  hurtSound?: Phaser.Sound.BaseSound;
  sewageDoubleJumpSound?: Phaser.Sound.BaseSound;
  chargeSound?: Phaser.Sound.BaseSound;
  chargeShotFireSound?: Phaser.Sound.BaseSound;
  landmineDeploySound?: Phaser.Sound.BaseSound;
  magicTpCooldownSound?: Phaser.Sound.BaseSound;

  // Visual charging effects
  chargeEffect?: Phaser.GameObjects.Sprite;
  chargeEffectTimer?: Phaser.Time.TimerEvent;

  // Key references
  spaceKey?: Phaser.Input.Keyboard.Key;
  shiftKey?: Phaser.Input.Keyboard.Key;
  tabKey?: Phaser.Input.Keyboard.Key;


  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "warrior_idle_frame1");

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "right";
    this.walkSpeed = playerConfig.walkSpeed.value;
    this.jumpPower = playerConfig.jumpPower.value;
    this.doubleJumpPower = playerConfig.doubleJumpPower.value;
    this.doubleJumpCooldown = playerConfig.doubleJumpCooldown.value;

    // Initialize state flags
    this.isDead = false;
    this.isThrowing = false;
    this.isHurting = false;
    this.isInvulnerable = false;
    this.isStationaryJump = false;
    this.hurtingDuration = playerConfig.hurtingDuration.value;
    this.invulnerableTime = playerConfig.invulnerableTime.value;

    // Initialize double jump system - LOCKED until Stage 1 Boss defeated
    this.canDoubleJump = localStorage.getItem('double_jump_unlocked') === 'true';
    this.lastDoubleJumpTime = 0;
    this.hasUsedDoubleJump = false;

    // Initialize charge shot system - LOCKED until Stage 2 Boss defeated
    this.canChargeShot = localStorage.getItem('charge_shot_unlocked') === 'true';
    this.isChargingShot = false;
    this.isPreparingToCharge = false;
    this.chargeStartTime = 0;
    this.maxChargeTime = 2000; // 2 seconds max charge time
    this.currentChargeLevel = 0;

    // Initialize turd landmine system - LOCKED until Stage 3 Boss defeated
    this.canTurdLandmine = localStorage.getItem('turd_landmine_unlocked') === 'true';
    this.lastLandmineTime = 0;
    this.landmineCooldown = 7500; // 7.5 second cooldown (increased by 2.5x)

    // Initialize magic TP ride system - LOCKED until Stage 4 Boss defeated  
    this.canMagicTPRide = localStorage.getItem('magic_tp_ride_unlocked') === 'true';
    this.isRidingTP = false;
    this.tpRideSprite = null;
    this.tpRideDuration = 2000; // 2 second ride duration
    this.tpRideSpeed = 400; // TP ride speed
    this.tpRideCooldown = 7500; // 7.5 second cooldown (same as landmine)
    this.lastTpRideTime = 0;
    this.wasTpRideReady = true; // Start as ready to avoid initial sound

    // Remove old unused speed boost system
    this.speedBoostActive = false;
    this.motionTrailSprites = [];
    this.trailUpdateTimer = 0;
    this.trailUpdateDelay = 50; // Update trail every 50ms

    // Initialize attack system
    this.currentMeleeTargets = new Set();

    // Initialize health system - apply health boost if unlocked
    this.maxHealth = playerConfig.maxHealth.value;
    if (localStorage.getItem('health_boost_unlocked') === 'true') {
      this.maxHealth = Math.floor(this.maxHealth * 1.5); // 50% health boost
    }
    this.health = this.maxHealth;

    // Set physics properties
    this.body.setGravityY(playerConfig.gravityY.value);
    
    // Ensure no drag affects player movement
    this.body.setDragX(0);
    this.body.setDragY(0);
    this.body.setFrictionX(0);
    this.body.setFrictionY(0);

    // Use utility function to initialize sprite's size, scale, etc.
    const standardHeight = 128;
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, standardHeight, 0.7, 0.9); // Narrower width for better collision

    // Create attack trigger (melee range)
    this.meleeTrigger = utils.createTrigger(this.scene, this, 0, 0, 120, 80);

    // Initialize sound effects
    this.initializeSounds();

    // Initialize state machine
    this.fsm = new WarriorFSM(scene, this);
  }

  // Play animation and reset origin and offset
  playAnimation(animKey: string) {
    this.play(animKey, true);
    utils.resetOriginAndOffset(this, this.facingDirection);
  }

  // Main update method - called every frame
  update(
    time: number,
    delta: number,
    cursors: Phaser.Types.Input.Keyboard.CursorKeys,
    spaceKey: Phaser.Input.Keyboard.Key,
    shiftKey?: Phaser.Input.Keyboard.Key,
    tabKey?: Phaser.Input.Keyboard.Key
  ) {
    // Save key references
    this.spaceKey = spaceKey;
    if (shiftKey) this.shiftKey = shiftKey;
    if (tabKey) this.tabKey = tabKey;

    // Safety check
    if (!this.body || !this.active) {
      return;
    }

    // Update attack trigger position
    utils.updateMeleeTrigger(this, this.meleeTrigger, this.facingDirection, 120, 80);

    // Update charge shot if charging
    if (this.isChargingShot) {
      this.updateCharge();
    }

    // Update motion trail effect if speed boost is active
    if (this.speedBoostActive) {
      this.updateMotionTrail(time, delta);
    }

    // Check for cooldown ready notifications
    this.checkCooldownNotifications();

    // Use state machine update
    this.fsm.update(time, delta);
  }

  // Damage method
  takeDamage(damage: number) {
    if (this.isInvulnerable || this.isDead) return;

    this.health -= damage;
    this.isHurting = true;
    this.isInvulnerable = true;

    // Cancel charging if taking damage (handles both preparation and actual charging)
    if (this.isChargingShot || this.isPreparingToCharge) {
      this.cancelCharging();
    }

    // Play hurt sound
    this.hurtSound?.play();

    // Switch to hurt state
    this.fsm.goto("hurting");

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

  // Get health percentage
  getHealthPercentage(): number {
    return (this.health / this.maxHealth) * 100;
  }

  // Check if double jump is available
  isDoubleJumpReady(): boolean {
    const currentTime = this.scene.time.now;
    return this.canDoubleJump && (currentTime - this.lastDoubleJumpTime >= this.doubleJumpCooldown);
  }

  // Get double jump cooldown percentage (0-100)
  getDoubleJumpCooldownPercentage(): number {
    if (!this.canDoubleJump) return 0;
    const currentTime = this.scene.time.now;
    const timeSinceLastUse = currentTime - this.lastDoubleJumpTime;
    if (timeSinceLastUse >= this.doubleJumpCooldown) return 100;
    return (timeSinceLastUse / this.doubleJumpCooldown) * 100;
  }

  // Perform double jump
  performDoubleJump(): void {
    if (!this.isDoubleJumpReady() || this.body.onFloor()) return;
    
    // Set vertical velocity for double jump
    this.body.setVelocityY(-this.doubleJumpPower);
    
    // Create dung projectile shooting downward
    this.createDownwardDungProjectile();
    
    // Play sewage sound
    this.sewageDoubleJumpSound?.play();
    
    // Update double jump state
    this.lastDoubleJumpTime = this.scene.time.now;
    this.hasUsedDoubleJump = true;
  }

  // Create downward dung projectile for double jump
  createDownwardDungProjectile(): void {
    const scene = this.scene as any;
    if (scene.bullets) {
      // Calculate projectile start position
      const centerY = this.y - this.body.height / 2;
      const projectileX = this.x;
      const projectileY = centerY + 20; // Slightly below the player

      // Create cow dung projectile
      const projectile = scene.physics.add.sprite(projectileX, projectileY, "cow_dung_projectile");
      
      // Initialize projectile scale and properties
      utils.initScale(projectile, { x: 0.5, y: 0.5 }, undefined, 32, 1.0, 1.0);
      
      // Set projectile velocity (shoot downward)
      const speed = 600; // Faster than normal projectiles
      projectile.setVelocityY(speed);
      
      // Mark projectile as ready for collision
      projectile.readyForCollision = true;
      
      // Mark as double jump projectile (doesn't count towards thrown projectile limit)
      projectile.isDoubleJumpProjectile = true;
      
      // Add to bullets group
      scene.bullets.add(projectile);
      
      // Auto destroy projectile after 3 seconds
      scene.time.delayedCall(3000, () => {
        if (projectile && projectile.active) {
          projectile.destroy();
        }
      });
    }
  }

  // Reset double jump when landing
  resetDoubleJump(): void {
    this.hasUsedDoubleJump = false;
  }

  // Start charging shot with delay
  startCharging(): void {
    if (!this.canChargeShot || this.isChargingShot || this.isPreparingToCharge) return;
    
    // Mark as preparing to charge
    this.isPreparingToCharge = true;
    
    // Add a 300ms delay before charging actually begins
    this.chargeDelayTimer = this.scene.time.delayedCall(300, () => {
      // Clear the timer reference
      this.chargeDelayTimer = undefined;
      
      // Only start if space is still held and we're still preparing
      if (!this.spaceKey || !this.spaceKey.isDown || !this.isPreparingToCharge) {
        this.isPreparingToCharge = false;
        return;
      }
      
      // Transition from preparing to actually charging
      this.isPreparingToCharge = false;
      this.isChargingShot = true;
      this.chargeStartTime = this.scene.time.now;
      this.currentChargeLevel = 0;
      
      // Play charging sound
      this.chargeSound?.play();
      
      // Create charging visual effect
      this.createChargingEffect();
    });
  }

  // Update charge level
  updateCharge(): void {
    if (!this.isChargingShot) return;
    
    const chargeTime = this.scene.time.now - this.chargeStartTime;
    this.currentChargeLevel = Math.min(chargeTime / this.maxChargeTime, 1.0);
    
    // Update visual effect based on charge level
    this.updateChargingEffect();
  }

  // Get charge percentage (0-100)
  getChargePercentage(): number {
    return this.currentChargeLevel * 100;
  }

  // Fire charged shot
  fireChargedShot(): void {
    if (!this.isChargingShot || !this.canChargeShot) return;
    
    const scene = this.scene as any;
    if (scene.bullets) {
      // Calculate projectile start position
      const centerY = this.y - this.body.height / 2;
      const offsetX = this.facingDirection === "right" ? 40 : -40;
      const projectileX = this.x + offsetX;
      const projectileY = centerY;

      // Determine if it's a charged shot or regular shot
      const isChargedShot = this.currentChargeLevel >= 0.5; // At least 50% charge for special shot
      const projectileKey = isChargedShot ? "charge_dung_shot" : "cow_dung_projectile";
      
      // Create projectile
      const projectile = scene.physics.add.sprite(projectileX, projectileY, projectileKey);
      
      // Set projectile properties based on charge level
      if (isChargedShot) {
        // Charged shot properties with scaled damage
        utils.initScale(projectile, { x: 0.5, y: 0.5 }, undefined, 64, 1.0, 1.0); // Larger
        projectile.penetratingShot = true; // Mark as penetrating
        
        // Scale damage based on charge level: 50% charge = 37.5 damage, 100% charge = 75 damage
        const baseDamage = 25; // Regular shot damage
        const maxChargeDamage = 75; // Max charged shot damage
        const minChargeDamage = 37.5; // 50% charge damage
        
        // Interpolate damage between minChargeDamage and maxChargeDamage
        const chargeRatio = (this.currentChargeLevel - 0.5) / 0.5; // 0 to 1 for 50%-100% charge
        projectile.damage = Math.floor(minChargeDamage + (chargeRatio * (maxChargeDamage - minChargeDamage)));
        
        // Play charged shot sound effect
        this.chargeShotFireSound?.play();
      } else {
        // Regular shot properties
        utils.initScale(projectile, { x: 0.5, y: 0.5 }, undefined, 32, 1.0, 1.0);
        projectile.damage = 25;
      }
      
      // Set projectile velocity
      const speed = 720; // 20% faster than previous 600
      const velocityX = this.facingDirection === "right" ? speed : -speed;
      projectile.setVelocityX(velocityX);
      
      // Set projectile rotation
      const targetDirection = new Phaser.Math.Vector2(velocityX > 0 ? 1 : -1, 0);
      const assetDirection = new Phaser.Math.Vector2(1, 0); // Asset faces right
      projectile.rotation = utils.computeRotation(assetDirection, targetDirection);
      
      // Mark projectile as ready for collision
      projectile.readyForCollision = true;
      
      // Add to bullets group
      scene.bullets.add(projectile);
      
      // Auto destroy projectile after 5 seconds
      scene.time.delayedCall(5000, () => {
        if (projectile && projectile.active) {
          projectile.destroy();
        }
      });
    }
    
    // Play throw sound
    this.throwSound?.play();
    
    // Reset charging state
    this.isChargingShot = false;
    this.currentChargeLevel = 0;
    
    // Stop charging sound and remove visual effect
    this.chargeSound?.stop();
    this.removeChargingEffect();
  }

  // Cancel charging
  cancelCharging(): void {
    // Cancel preparation phase if active
    if (this.isPreparingToCharge) {
      this.isPreparingToCharge = false;
      if (this.chargeDelayTimer) {
        this.chargeDelayTimer.destroy();
        this.chargeDelayTimer = undefined;
      }
    }
    
    // Cancel actual charging if active
    this.isChargingShot = false;
    this.currentChargeLevel = 0;
    
    // Stop charging sound
    this.chargeSound?.stop();
    
    // Remove visual effect
    this.removeChargingEffect();
  }

  // Initialize sound effects
  initializeSounds() {
    this.jumpSound = this.scene.sound.add("warrior_jump", {
      volume: 0.3,
    });
    this.throwSound = this.scene.sound.add("dung_throw", {
      volume: 0.3,
    });
    this.hurtSound = this.scene.sound.add("player_hurt", {
      volume: 0.3,
    });
    this.sewageDoubleJumpSound = this.scene.sound.add("sewage_double_jump", {
      volume: 0.6,
    });
    this.chargeSound = this.scene.sound.add("charge_dung_buildup", {
      volume: 0.4,
      loop: true, // Loop the charging sound while charging
    });
    this.chargeShotFireSound = this.scene.sound.add("charge_dung_shot_fire", {
      volume: 0.4,
    });
    this.landmineDeploySound = this.scene.sound.add("turd_landmine_deploy", {
      volume: 0.4,
    });
    this.magicTpCooldownSound = this.scene.sound.add("magic_tp_ride_cooldown", {
      volume: 0.3,
    });
  }

  // Create charging visual effect
  createChargingEffect(): void {
    if (this.chargeEffect) {
      this.removeChargingEffect();
    }

    // Create initial charge effect sprite
    this.chargeEffect = this.scene.add.sprite(this.x, this.y, "dung_charge_effect_1");
    this.chargeEffect.setDepth(this.depth + 1); // Above player
    utils.initScale(this.chargeEffect, { x: 0.5, y: 0.5 }, undefined, 64, 1.0, 1.0);
    
    // Set up timer to cycle through charge effect levels
    this.chargeEffectTimer = this.scene.time.addEvent({
      delay: 200, // Change effect every 200ms
      callback: () => {
        if (this.chargeEffect && this.isChargingShot) {
          // Determine which effect to show based on charge level
          let effectKey = "dung_charge_effect_1";
          if (this.currentChargeLevel >= 0.75) {
            effectKey = "dung_charge_effect_3";
          } else if (this.currentChargeLevel >= 0.35) {
            effectKey = "dung_charge_effect_2";
          }
          
          this.chargeEffect.setTexture(effectKey);
          
          // Make the effect pulse/animate
          this.scene.tweens.add({
            targets: this.chargeEffect,
            scaleX: this.chargeEffect.scaleX * 1.1,
            scaleY: this.chargeEffect.scaleY * 1.1,
            alpha: 0.8 + Math.random() * 0.2,
            duration: 100,
            yoyo: true,
          });
        }
      },
      loop: true
    });
  }

  // Update charging visual effect position and intensity
  updateChargingEffect(): void {
    if (!this.chargeEffect || !this.isChargingShot) return;
    
    // Keep effect centered on player
    this.chargeEffect.x = this.x;
    this.chargeEffect.y = this.y - this.body.height / 2; // Center on player's center
  }

  // Remove charging visual effect
  removeChargingEffect(): void {
    if (this.chargeEffect) {
      this.chargeEffect.destroy();
      this.chargeEffect = undefined;
    }
    
    if (this.chargeEffectTimer) {
      this.chargeEffectTimer.remove();
      this.chargeEffectTimer = undefined;
    }
  }

  // Update motion trail effect for speed boost
  updateMotionTrail(time: number, delta: number): void {
    // Only create trail if moving
    const isMoving = Math.abs(this.body.velocity.x) > 50 || Math.abs(this.body.velocity.y) > 50;
    
    if (!isMoving) {
      this.clearMotionTrail();
      return;
    }

    this.trailUpdateTimer += delta;
    
    if (this.trailUpdateTimer >= this.trailUpdateDelay) {
      this.trailUpdateTimer = 0;
      
      // Create new trail sprite at current position
      const trail = this.scene.add.sprite(this.x, this.y, this.texture.key);
      trail.setFrame(this.frame.name);
      trail.setOrigin(this.originX, this.originY);
      trail.setScale(this.scaleX, this.scaleY);
      trail.setFlipX(this.flipX);
      trail.setDepth(this.depth - 1); // Behind the main sprite
      
      // Set trail color to a faded orange/yellow for speed effect
      trail.setTint(0xFF8C00); // Dark orange
      trail.setAlpha(0.6);
      
      // Add to trail array
      this.motionTrailSprites.push(trail);
      
      // Animate trail fade out
      this.scene.tweens.add({
        targets: trail,
        alpha: 0,
        duration: 300,
        ease: 'Power2',
        onComplete: () => {
          // Remove from array
          const index = this.motionTrailSprites.indexOf(trail);
          if (index > -1) {
            this.motionTrailSprites.splice(index, 1);
          }
          trail.destroy();
        }
      });
      
      // Limit trail length to prevent memory issues
      while (this.motionTrailSprites.length > 10) {
        const oldTrail = this.motionTrailSprites.shift();
        if (oldTrail) {
          oldTrail.destroy();
        }
      }
    }
  }

  // Clear all motion trail sprites
  clearMotionTrail(): void {
    this.motionTrailSprites.forEach(trail => {
      if (trail && trail.scene) {
        trail.destroy();
      }
    });
    this.motionTrailSprites = [];
  }

  // Check if abilities are unlocked for UI display
  isDoubleJumpUnlocked(): boolean {
    return localStorage.getItem('double_jump_unlocked') === 'true';
  }

  isChargeShotUnlocked(): boolean {
    return localStorage.getItem('charge_shot_unlocked') === 'true';
  }

  isTurdLandmineUnlocked(): boolean {
    return localStorage.getItem('turd_landmine_unlocked') === 'true';
  }

  isMagicTPRideUnlocked(): boolean {
    return localStorage.getItem('magic_tp_ride_unlocked') === 'true';
  }

  // Magic TP ride cooldown methods
  isTpRideReady(): boolean {
    const currentTime = this.scene.time.now;
    return this.canMagicTPRide && !this.isRidingTP && (currentTime - this.lastTpRideTime >= this.tpRideCooldown);
  }

  getTpRideCooldownPercentage(): number {
    if (!this.canMagicTPRide) return 0;
    const currentTime = this.scene.time.now;
    const timeSinceLastUse = currentTime - this.lastTpRideTime;
    if (timeSinceLastUse >= this.tpRideCooldown) return 100;
    return (timeSinceLastUse / this.tpRideCooldown) * 100;
  }

  // Landmine cooldown methods
  isLandmineReady(): boolean {
    const currentTime = this.scene.time.now;
    return this.canTurdLandmine && (currentTime - this.lastLandmineTime >= this.landmineCooldown);
  }

  getLandmineCooldownPercentage(): number {
    if (!this.canTurdLandmine) return 0;
    const currentTime = this.scene.time.now;
    const timeSinceLastUse = currentTime - this.lastLandmineTime;
    if (timeSinceLastUse >= this.landmineCooldown) return 100;
    return (timeSinceLastUse / this.landmineCooldown) * 100;
  }

  // Deploy turd landmine
  deployTurdLandmine(): void {
    if (!this.isLandmineReady()) return;
    
    const scene = this.scene as any;
    if (scene.landmines) {
      // Create landmine at player's feet
      const landmineX = this.x;
      const landmineY = this.y;

      const landmine = scene.physics.add.sprite(landmineX, landmineY, "turd_landmine");
      // Use utils.initScale for proper scaling
      utils.initScale(landmine, { x: 0.5, y: 1.0 }, undefined, 32, 1.0, 1.0);
      
      // Set landmine properties
      landmine.body.setGravityY(1200); // Apply gravity
      landmine.isArmed = true;
      landmine.damage = 60; // High damage
      landmine.explosionRadius = 80; // Explosion detection radius
      
      // Add to landmines group
      scene.landmines.add(landmine);
      
      // Play unique deployment sound
      this.landmineDeploySound?.play();
      
      // Update landmine cooldown
      this.lastLandmineTime = this.scene.time.now;
      
      // Auto-destroy landmine after 10 seconds
      this.scene.time.delayedCall(10000, () => {
        if (landmine && landmine.active) {
          landmine.destroy();
        }
      });
    }
  }

  // Start magic TP ride
  startMagicTPRide(): void {
    if (!this.isTpRideReady() || this.body.onFloor()) return;
    
    this.isRidingTP = true;
    this.lastTpRideTime = this.scene.time.now;
    
    // Create TP sprite beneath player
    this.tpRideSprite = this.scene.add.sprite(this.x, this.y + 20, "magic_toilet_paper");
    utils.initScale(this.tpRideSprite, { x: 0.5, y: 0.5 }, undefined, 48, 1.0, 1.0);
    
    // Stop gravity during TP ride
    this.body.setGravityY(0);
    this.body.setVelocityY(0);
    
    // Set horizontal movement
    const direction = this.facingDirection === "left" ? -1 : 1;
    this.setVelocityX(direction * this.tpRideSpeed);
    
    // Play TP ride sound
    this.scene.sound.play("magic_tp_ride", { volume: 0.3 });
    
    // End TP ride after duration
    this.scene.time.delayedCall(this.tpRideDuration, () => {
      this.endMagicTPRide();
    });
  }

  // End magic TP ride
  endMagicTPRide(): void {
    if (!this.isRidingTP) return;
    
    this.isRidingTP = false;
    
    // Destroy TP sprite
    if (this.tpRideSprite) {
      this.tpRideSprite.destroy();
      this.tpRideSprite = null;
    }
    
    // Restore gravity
    this.body.setGravityY(playerConfig.gravityY.value);
    
    // Gentle landing - reduce horizontal speed but don't stop completely
    this.setVelocityX(this.body.velocity.x * 0.3);
    
    // Apply small upward momentum if still in air to prevent instant fall
    if (!this.body.onFloor()) {
      this.body.setVelocityY(-50);
    }
  }

  // Check for cooldown notifications and play sounds when abilities become ready
  checkCooldownNotifications(): void {
    // Check Magic TP ride cooldown notification
    const isTpRideReadyNow = this.isTpRideReady();
    if (isTpRideReadyNow && !this.wasTpRideReady && this.canMagicTPRide) {
      // TP ride just became ready, play notification sound
      this.magicTpCooldownSound?.play();
    }
    this.wasTpRideReady = isTpRideReadyNow;
  }

  // Get all unlocked abilities
  getUnlockedAbilities(): string[] {
    const abilities: string[] = [];
    if (this.isDoubleJumpUnlocked()) abilities.push('Double Jump');
    if (this.isChargeShotUnlocked()) abilities.push('Charge Dung Shot');
    if (this.isTurdLandmineUnlocked()) abilities.push('Turd Landmine');
    if (this.isMagicTPRideUnlocked()) abilities.push('Magic TP Ride');
    return abilities;
  }

  // Override destroy to clean up trail
  destroy(): void {
    this.clearMotionTrail();
    super.destroy();
  }
}