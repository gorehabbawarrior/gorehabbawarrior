import Phaser from "phaser";
import FSM from "phaser3-rex-plugins/plugins/fsm.js";
import * as utils from "./utils";
import type { GorehabbaWarrior } from "./GorehabbaWarrior";
import { PlayerDeathExplosion } from "./PlayerDeathExplosion";

// Custom FSM class for managing warrior states
export class WarriorFSM extends FSM {
  declare scene: Phaser.Scene;
  player: GorehabbaWarrior;

  constructor(scene: Phaser.Scene, player: GorehabbaWarrior) {
    super({
      // IMPORTANT: Do NOT use `start: "state_name"` here
      // Reason: Using `start` config will set the initial state but will NOT trigger the enter_state() function
      // Instead, we call this.goto("state_name") after initialization to properly trigger enter_state()
      extend: {
        eventEmitter: new Phaser.Events.EventEmitter(),
      },
    });
    this.scene = scene;
    this.player = player;
    
    // Use goto to trigger enter_state function and properly initialize the player state
    this.goto("idle");
  }

  // Common death check method
  checkDeath() {
    if (this.player.health <= 0 && !this.player.isDead) {
      this.player.health = 0;
      this.player.isDead = true;
      this.goto("dying");
      return true;
    }

    // Check if falling out of world bounds
    if (this.player.y > (this.scene as any).mapHeight + 100 && !this.player.isDead) {
      this.player.health = 0;
      this.player.isDead = true;
      this.scene.scene.launch("GameOverUIScene", {
        currentLevelKey: this.scene.scene.key,
      });
      return true;
    }
    
    return false;
  }

  // Check if player can fire projectile (max 3 thrown projectiles at once)
  canFireProjectile(): boolean {
    const scene = this.scene as any;
    if (!scene.bullets) return true;
    
    // Count active thrown projectiles (excluding double jump projectiles)
    const activeThrownProjectiles = scene.bullets.children.entries.filter((bullet: any) => 
      bullet.active && !bullet.isDoubleJumpProjectile
    );
    
    return activeThrownProjectiles.length < 3;
  }

  // Idle state
  enter_idle() {
    this.player.setVelocityX(0);
    this.player.playAnimation("warrior_idle_anim");
  }

  update_idle(time: number, delta: number) {
    if (this.checkDeath()) return;

    const cursors = this.scene.input.keyboard.createCursorKeys();
    
    // Check special abilities first (these don't change states)
    
    // Down arrow for turd landmine deployment
    if (this.player.canTurdLandmine && Phaser.Input.Keyboard.JustDown(cursors.down)) {
      this.player.deployTurdLandmine();
    }
    
    // Tab key for magic TP ride (only in air)
    if (this.player.tabKey && Phaser.Input.Keyboard.JustDown(this.player.tabKey)) {
      if (!this.player.body.onFloor() && this.player.canMagicTPRide && this.player.isTpRideReady()) {
        this.player.startMagicTPRide();
        this.goto("ridingTP");
      }
    }
    
    // Now check state-changing inputs - PRIORITIZE JUMP FIRST
    
    // Jump input detection (must be on ground) - CHECK THIS FIRST
    if (cursors.up.isDown && (this.player.body.onFloor() || this.player.body.blocked.down)) {
      this.goto("jumping");
    }
    // Left/right movement input detection
    else if (cursors.left.isDown || cursors.right.isDown) {
      this.goto("moving");
    } 
    // Space key attack input detection
    else if (this.player.spaceKey) {
      if (Phaser.Input.Keyboard.JustDown(this.player.spaceKey)) {
        // Check projectile limit before allowing new shots
        if (this.canFireProjectile()) {
          if (this.player.canChargeShot) {
            this.goto("charging");
          } else {
            this.goto("throwing");
          }
        }
      }
    }
  }

  // Moving state
  enter_moving() {
    this.player.playAnimation("warrior_walk_anim");
  }

  update_moving(time: number, delta: number) {
    if (this.checkDeath()) return;

    const cursors = this.scene.input.keyboard.createCursorKeys();
    
    // Check special abilities first (these don't change states)
    
    // Down arrow for turd landmine deployment
    if (this.player.canTurdLandmine && Phaser.Input.Keyboard.JustDown(cursors.down)) {
      this.player.deployTurdLandmine();
    }
    
    // Check for jump input FIRST to prevent horizontal velocity from being set
    if (cursors.up.isDown && this.player.body.onFloor()) {
      this.goto("jumping");
      return;
    }
    
    // Check for attack input SECOND
    if (this.player.spaceKey && Phaser.Input.Keyboard.JustDown(this.player.spaceKey)) {
      // Check projectile limit before allowing new shots
      if (this.canFireProjectile()) {
        if (this.player.canChargeShot) {
          this.goto("charging");
        } else {
          this.goto("throwing");
        }
      }
      return;
    }
    
    // Handle left/right movement LAST
    if (cursors.left.isDown) {
      this.player.setVelocityX(-this.player.walkSpeed);
      this.player.facingDirection = "left";
    } else if (cursors.right.isDown) {
      this.player.setVelocityX(this.player.walkSpeed);
      this.player.facingDirection = "right";
    } else {
      this.goto("idle");
      return;
    }

    // Update facing direction
    this.player.setFlipX(this.player.facingDirection === "left");
  }

  // Jump state (includes up and down)
  enter_jumping() {
    // Only apply upward jump force when on ground
    if (this.player.body.onFloor() || this.player.body.blocked.down) {
      // Check if this should be a stationary jump (no direction keys pressed)
      const cursors = this.scene.input.keyboard.createCursorKeys();
      this.player.isStationaryJump = !cursors.left.isDown && !cursors.right.isDown;
      
      this.player.body.setVelocityY(-this.player.jumpPower);
      // Always stop horizontal movement first for clean jump start
      this.player.setVelocityX(0);
      this.player.jumpSound?.play();
      // Reset double jump when starting a new jump from ground
      this.player.resetDoubleJump();
    }
  }

  update_jumping(time: number, delta: number) {
    if (this.checkDeath()) return;

    const cursors = this.scene.input.keyboard.createCursorKeys();

    // Check special abilities first (these don't change states)
    
    // Down arrow for turd landmine deployment (can deploy in air)
    if (this.player.canTurdLandmine && Phaser.Input.Keyboard.JustDown(cursors.down)) {
      this.player.deployTurdLandmine();
    }

    // Air movement control - allow gaining control during stationary jumps
    if (cursors.left.isDown) {
      this.player.setVelocityX(-this.player.walkSpeed * 0.8); // Reduced air control
      this.player.facingDirection = "left";
      // Once player presses direction in air, no longer stationary
      this.player.isStationaryJump = false;
    } else if (cursors.right.isDown) {
      this.player.setVelocityX(this.player.walkSpeed * 0.8); // Reduced air control
      this.player.facingDirection = "right";
      // Once player presses direction in air, no longer stationary
      this.player.isStationaryJump = false;
    } else if (this.player.isStationaryJump) {
      // Only stop movement if it was a stationary jump AND no input is pressed
      this.player.setVelocityX(0);
    } else {
      // For non-stationary jumps with no input, stop horizontal movement
      this.player.setVelocityX(0);
    }

    // Choose jump up or down animation based on vertical velocity
    if (this.player.body.velocity.y < 0) {
      this.player.playAnimation("warrior_jump_up_anim");
    } else {
      this.player.playAnimation("warrior_jump_down_anim");
    }

    // Double jump detection (Shift key in air) - only if unlocked
    if (
      this.player.shiftKey &&
      Phaser.Input.Keyboard.JustDown(this.player.shiftKey) &&
      !this.player.body.onFloor() &&
      this.player.canDoubleJump &&
      this.player.isDoubleJumpReady() &&
      !this.player.hasUsedDoubleJump
    ) {
      this.player.performDoubleJump();
    }

    // Tab key for magic TP ride (only in air)
    if (this.player.tabKey && Phaser.Input.Keyboard.JustDown(this.player.tabKey)) {
      if (!this.player.body.onFloor() && this.player.canMagicTPRide && this.player.isTpRideReady()) {
        this.player.startMagicTPRide();
        this.goto("ridingTP");
      }
    }

    // Landing detection
    if (this.player.body.onFloor()) {
      // Reset double jump when landing
      this.player.resetDoubleJump();
      
      // Reset stationary jump flag
      this.player.isStationaryJump = false;
      
      if (cursors.left.isDown || cursors.right.isDown) {
        this.goto("moving");
      } else {
        this.goto("idle");
      }
    }



    // Air attack
    if (this.player.spaceKey && Phaser.Input.Keyboard.JustDown(this.player.spaceKey)) {
      // Check projectile limit before allowing new shots
      if (this.canFireProjectile()) {
        if (this.player.canChargeShot) {
          this.goto("charging");
        } else {
          this.goto("throwing");
        }
      }
    }

    // Update facing direction
    this.player.setFlipX(this.player.facingDirection === "left");
  }

  // Magic TP Ride state
  enter_ridingTP() {
    // Player animation during TP ride
    this.player.playAnimation("warrior_idle_anim"); // Use idle animation while riding
  }

  update_ridingTP(time: number, delta: number) {
    if (this.checkDeath()) {
      this.player.endMagicTPRide();
      return;
    }

    // Check if player hit the ground - end TP ride
    if (this.player.body.onFloor()) {
      this.player.endMagicTPRide();
      const cursors = this.scene.input.keyboard.createCursorKeys();
      if (cursors.left.isDown || cursors.right.isDown) {
        this.goto("moving");
      } else {
        this.goto("idle");
      }
      return;
    }

    // Check if still riding (duration ended or manually stopped)
    if (!this.player.isRidingTP) {
      // Reset double jump when transitioning from TP ride to air
      this.player.resetDoubleJump();
      // Transition to jumping state since we're in air
      this.goto("jumping");
      return;
    }

    // Keep TP sprite beneath player
    if (this.player.tpRideSprite) {
      this.player.tpRideSprite.x = this.player.x;
      this.player.tpRideSprite.y = this.player.y + 20;
    }

    // Update facing direction
    this.player.setFlipX(this.player.facingDirection === "left");

    // Allow early termination with Tab key
    if (this.player.tabKey && Phaser.Input.Keyboard.JustDown(this.player.tabKey)) {
      this.player.endMagicTPRide();
      // Reset double jump when manually ending TP ride
      this.player.resetDoubleJump();
      this.goto("jumping");
    }

    // Allow attacking while riding TP
    if (this.player.spaceKey && Phaser.Input.Keyboard.JustDown(this.player.spaceKey)) {
      if (this.canFireProjectile()) {
        this.player.endMagicTPRide();
        // Reset double jump when ending TP ride to attack
        this.player.resetDoubleJump();
        if (this.player.canChargeShot) {
          this.goto("charging");
        } else {
          this.goto("throwing");
        }
      }
    }
  }

  // Throwing attack state
  enter_throwing() {
    this.player.isThrowing = true;
    this.player.setVelocityX(0);
    this.player.playAnimation("warrior_throw_anim");
    this.player.throwSound?.play();
    this.player.currentMeleeTargets.clear();

    // Create projectile
    this.createProjectile();

    // State transition after attack animation completes
    this.player.once('animationcomplete-warrior_throw_anim', () => {
      this.player.isThrowing = false;
      this.player.currentMeleeTargets.clear();
      
      // Determine next state based on ground/air and input
      if (this.player.body.onFloor()) {
        const cursors = this.scene.input.keyboard.createCursorKeys();
        if (cursors.left.isDown || cursors.right.isDown) {
          this.goto("moving");
        } else {
          this.goto("idle");
        }
      } else {
        this.goto("jumping");
      }
    });
  }

  update_throwing(time: number, delta: number) {
    if (this.checkDeath()) return;

    // Keep still during ground attacks, let gravity work naturally during air attacks
    if (this.player.body.onFloor()) {
      this.player.setVelocityX(0);
    }

    // Update facing direction
    this.player.setFlipX(this.player.facingDirection === "left");
  }

  // Charging state for charge shot
  enter_charging() {
    // Don't set velocity to 0 - allow free movement
    this.player.playAnimation("warrior_idle_anim"); // Use idle animation while charging
    this.player.startCharging();
  }

  update_charging(time: number, delta: number) {
    if (this.checkDeath()) return;

    const cursors = this.scene.input.keyboard.createCursorKeys();

    // Check special abilities first (these don't change states)
    
    // Down arrow for turd landmine deployment (can deploy while charging)
    if (this.player.canTurdLandmine && Phaser.Input.Keyboard.JustDown(cursors.down)) {
      this.player.deployTurdLandmine();
    }

    // Update charge level
    this.player.updateCharge();

    // Check if space key is still held down
    if (!this.player.spaceKey || !this.player.spaceKey.isDown) {
      // Space key released
      if (this.canFireProjectile()) {
        // If charging actually started, fire charged shot
        if (this.player.isChargingShot) {
          this.player.fireChargedShot();
        } else if (this.player.isPreparingToCharge) {
          // Cancel preparation and fire regular shot instead
          this.player.cancelCharging();
          this.goto("throwing");
          return;
        } else {
          // If charging never started (quick press), go to throwing state for proper animation/sound
          this.goto("throwing");
          return;
        }
      } else {
        // Cancel charging if can't fire and transition out immediately
        this.player.cancelCharging();
      }
      
      // Determine next state - ALWAYS transition out of charging when space is released
      if (this.player.body.onFloor()) {
        if (cursors.left.isDown || cursors.right.isDown) {
          this.goto("moving");
        } else {
          this.goto("idle");
        }
      } else {
        // Reset double jump when transitioning from charging to jumping (air-to-air transition)
        this.player.resetDoubleJump();
        this.goto("jumping");
      }
      return;
    }

    // Allow free movement while charging
    if (cursors.left.isDown) {
      this.player.setVelocityX(-this.player.walkSpeed);
      this.player.facingDirection = "left";
      // Play walking animation if on ground
      if (this.player.body.onFloor()) {
        this.player.playAnimation("warrior_walk_anim");
      }
    } else if (cursors.right.isDown) {
      this.player.setVelocityX(this.player.walkSpeed);
      this.player.facingDirection = "right";
      // Play walking animation if on ground
      if (this.player.body.onFloor()) {
        this.player.playAnimation("warrior_walk_anim");
      }
    } else {
      this.player.setVelocityX(0);
      // Play idle animation when not moving
      if (this.player.body.onFloor()) {
        this.player.playAnimation("warrior_idle_anim");
      }
    }

    // Allow jumping while charging
    if (cursors.up.isDown && this.player.body.onFloor()) {
      this.player.body.setVelocityY(-this.player.jumpPower);
      this.player.jumpSound?.play();
      this.player.playAnimation("warrior_jump_up_anim");
    }

    // Handle double jump while charging (Shift key) - consistent with other states
    if (
      this.player.shiftKey &&
      Phaser.Input.Keyboard.JustDown(this.player.shiftKey) &&
      !this.player.body.onFloor() &&
      this.player.canDoubleJump &&
      this.player.isDoubleJumpReady() &&
      !this.player.hasUsedDoubleJump
    ) {
      this.player.performDoubleJump();
    }

    // Tab key for magic TP ride (only in air while charging)
    if (this.player.tabKey && Phaser.Input.Keyboard.JustDown(this.player.tabKey)) {
      if (!this.player.body.onFloor() && this.player.canMagicTPRide && this.player.isTpRideReady()) {
        // Cancel charging when starting TP ride
        this.player.cancelCharging();
        this.player.startMagicTPRide();
        this.goto("ridingTP");
        return;
      }
    }

    // Handle air movement while charging
    if (!this.player.body.onFloor()) {
      if (cursors.left.isDown) {
        this.player.setVelocityX(-this.player.walkSpeed * 0.8); // Slightly slower air movement
        this.player.facingDirection = "left";
      } else if (cursors.right.isDown) {
        this.player.setVelocityX(this.player.walkSpeed * 0.8);
        this.player.facingDirection = "right";
      }

      // Choose animation based on vertical velocity
      if (this.player.body.velocity.y < 0) {
        this.player.playAnimation("warrior_jump_up_anim");
      } else {
        this.player.playAnimation("warrior_jump_down_anim");
      }
    }

    // Update facing direction
    this.player.setFlipX(this.player.facingDirection === "left");
  }



  // Create projectile
  createProjectile() {
    const scene = this.scene as any;
    if (scene.bullets) {
      // Calculate projectile start position - further from player to prevent collision issues
      const centerY = this.player.y - this.player.body.height / 2;
      const projectileX = this.player.facingDirection === "right" 
        ? this.player.x + this.player.body.width / 2 + 80  // Increased from 20 to 80 pixels
        : this.player.x - this.player.body.width / 2 - 80; // Increased from 20 to 80 pixels
      const projectileY = centerY - 10;

      // Create cow dung projectile
      const projectile = scene.physics.add.sprite(projectileX, projectileY, "cow_dung_projectile");
      
      // Initialize projectile scale and properties with hitbox matching visual sprite exactly
      utils.initScale(projectile, { x: 0.5, y: 0.5 }, undefined, 32, 1.0, 1.0); // Hitbox matches visual sprite exactly
      
      // Set projectile velocity
      const speed = 480; // 20% faster than previous 400
      const velocityX = this.player.facingDirection === "right" ? speed : -speed;
      projectile.setVelocityX(velocityX);
      
      // Mark projectile as ready for collision (player projectiles can collide immediately)
      projectile.readyForCollision = true;
      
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

  // Hurt state
  enter_hurting() {
    // Cleanup hurt timer if exists
    if (this.player.hurtingTimer) {
      this.player.hurtingTimer.destroy();
      this.player.hurtingTimer = undefined;
    }

    this.player.setVelocityX(0);

    // Hurt stun timer
    this.player.hurtingTimer = this.scene.time.delayedCall(this.player.hurtingDuration, () => {
      this.player.isHurting = false;
      this.player.hurtingTimer = undefined;
      
      // Return to appropriate state
      if (this.player.body.onFloor()) {
        this.goto("idle");
      } else {
        this.goto("jumping");
      }
    });
  }

  // Death state
  enter_dying() {
    // Cleanup hurt timer if exists
    if (this.player.hurtingTimer) {
      this.player.hurtingTimer.destroy();
      this.player.hurtingTimer = undefined;
    }
    
    this.player.setVelocityX(0);
    
    // Stop all audio immediately when player dies
    const levelScene = this.scene as any;
    if (levelScene.backgroundMusic && levelScene.backgroundMusic.isPlaying) {
      levelScene.backgroundMusic.stop();
    }
    // Also stop boss music if this is a boss scene
    if (levelScene.bossMusic && levelScene.bossMusic.isPlaying) {
      levelScene.bossMusic.stop();
    }
    // Also stop factory ambience if this is the factory boss scene
    if (levelScene.factoryAmbienceSound && levelScene.factoryAmbienceSound.isPlaying) {
      levelScene.factoryAmbienceSound.stop();
    }
    
    // Hide the player sprite immediately
    this.player.setVisible(false);
    
    // Create death explosion effect at player position
    const deathExplosion = new PlayerDeathExplosion(this.scene, this.player.x, this.player.y);
    
    // Launch game over UI after death explosion completes (3 seconds)
    this.scene.time.delayedCall(PlayerDeathExplosion.getDuration(), () => {
      if (this.player.isDead) {
        this.scene.scene.launch("GameOverUIScene", {
          currentLevelKey: this.scene.scene.key,
        });
      }
    });
  }
}