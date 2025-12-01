import Phaser from "phaser";
import * as utils from "./utils";
import FSM from "phaser3-rex-plugins/plugins/fsm.js";
import { bossConfig } from "./gameConfig.json";
import { DungFlask } from "./DungFlask";
import { FlyingCowEnemy } from "./FlyingCowEnemy";

type Direction = "left" | "right";

// Doctor Dung Boss FSM
class DoctorDungFSM extends FSM {
  scene: Phaser.Scene;
  boss: DoctorDung;

  constructor(scene: Phaser.Scene, boss: DoctorDung) {
    super({
      extend: {
        eventEmitter: new Phaser.Events.EventEmitter(),
      },
    });
    this.scene = scene;
    this.boss = boss;
    
    this.goto("intro");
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

  // Intro state - boss entrance
  enter_intro() {
    console.log("Doctor Dung entered intro state");
    this.boss.setVelocityX(0);
    this.boss.playAnimation("doctor_dung_idle_anim_R");
    this.boss.mechanicalRoarSound?.play();
    
    // Show boss for 3 seconds then start combat
    this.scene.time.delayedCall(3000, () => {
      console.log("Doctor Dung transitioning from intro to combat");
      this.goto("combat");
    });
  }

  update_intro(time: number, delta: number) {
    // Boss stays still during intro
    this.boss.setVelocityX(0);
  }

  // Combat state - main boss AI
  enter_combat() {
    console.log("Doctor Dung entered combat state");
    // Initialize lastAttackTime to current time to start cooldown properly
    this.boss.lastAttackTime = this.scene.time.now;
    this.boss.attackCooldown = 2000; // 2 seconds between attacks
    this.boss.nextAttackType = this.boss.chooseRandomAttack();
    console.log("Combat state initialized - attack cooldown starts now");
  }

  update_combat(time: number, delta: number) {
    if (this.checkDeath()) return;

    const player = (this.scene as any).player;
    if (!player || player.isDead) return;

    // Face the player
    if (player.x < this.boss.x) {
      this.boss.facingDirection = "left";
      this.boss.setFlipX(true);
    } else {
      this.boss.facingDirection = "right";
      this.boss.setFlipX(false);
    }

    // Check if it's time to attack - only when not already attacking
    if (!this.boss.isAttacking) {
      const timeSinceLastAttack = time - this.boss.lastAttackTime;
      const remainingCooldown = this.boss.attackCooldown - timeSinceLastAttack;
      
      if (timeSinceLastAttack >= this.boss.attackCooldown) {
        console.log("Doctor Dung executing attack:", this.boss.nextAttackType, `(${timeSinceLastAttack}ms since last attack)`);
        this.executeAttack();
        this.boss.lastAttackTime = time;
      } else if (Math.floor(time / 500) % 4 === 0) {
        // Log cooldown status every 2 seconds when not attacking
        console.log(`Attack cooldown remaining: ${remainingCooldown}ms, isAttacking: false`);
      }
    }

    // Move towards player when not attacking
    if (!this.boss.isAttacking) {
      const distanceToPlayer = Math.abs(player.x - this.boss.x);
      console.log(`Boss movement check - isAttacking: ${this.boss.isAttacking}, distance: ${distanceToPlayer}, boss at: ${this.boss.x}, player at: ${player.x}`);
      
      if (distanceToPlayer > 300) {
        // Move closer to player
        const moveSpeed = this.boss.walkSpeed; // Use the 2x speed from config
        if (player.x < this.boss.x) {
          this.boss.setVelocityX(-moveSpeed);
          console.log("Boss moving left toward player with velocity", -moveSpeed);
        } else {
          this.boss.setVelocityX(moveSpeed);
          console.log("Boss moving right toward player with velocity", moveSpeed);
        }
        this.boss.playAnimation("doctor_dung_walk_anim_R");
      } else {
        this.boss.setVelocityX(0);
        this.boss.playAnimation("doctor_dung_idle_anim_R");
        console.log("Boss close enough, staying idle");
      }
    } else {
      console.log("Boss is attacking, not moving. isAttacking:", this.boss.isAttacking);
    }
  }

  executeAttack() {
    const attackType = this.boss.nextAttackType;
    this.boss.nextAttackType = this.boss.chooseRandomAttack();
    
    switch (attackType) {
      case "mechanical_projectile":
        this.goto("mechanical_projectile_attack");
        break;
      case "steam_blast":
        this.goto("steam_blast_attack");
        break;
      case "robot_cow_summon":
        this.goto("robot_cow_summon");
        break;
      case "dung_flask_barrage":
        this.goto("dung_flask_barrage");
        break;
    }
  }

  // Dung flask frenzy attack - RED STATE
  enter_mechanical_projectile_attack() {
    console.log("Entering dung flask frenzy attack state - RED PHASE");
    this.boss.isAttacking = true;
    this.boss.setVelocityX(0);
    this.boss.playAnimation("doctor_dung_throw_anim_R");
    
    // Visual feedback - red tint during frenzy attack
    this.boss.setTint(0xff6666);
    
    // Throw dung flasks in all directions in a frenzy after short delay
    this.scene.time.delayedCall(300, () => {
      console.log("🔴 RED STATE: Throwing dung flasks in all directions - FRENZY MODE");
      this.boss.throwDungFlaskFrenzy();
    });

    // Return to combat after frenzy attack
    this.scene.time.delayedCall(3000, () => {
      console.log("Dung flask frenzy attack complete - resetting isAttacking to false");
      this.boss.isAttacking = false;
      this.boss.clearTint(); // Remove tint
      // Set attack timer to ensure proper cooldown period
      this.boss.lastAttackTime = this.scene.time.now;
      console.log("Attack cooldown started, next attack allowed in:", this.boss.attackCooldown, "ms");
      this.goto("combat");
    });
  }

  // Steam blast attack
  enter_steam_blast_attack() {
    console.log("Entering steam blast attack state");
    this.boss.isAttacking = true;
    this.boss.setVelocityX(0);
    this.boss.playAnimation("doctor_dung_steam_blast_anim_R");
    // Steam sound effect removed
    
    // Visual feedback - blue tint during steam attack
    this.boss.setTint(0x66ccff);
    
    // Create steam blast effect
    this.scene.time.delayedCall(400, () => {
      console.log("Creating steam blast effect");
      this.boss.createSteamBlast();
    });

    // Return to combat after attack
    this.scene.time.delayedCall(1200, () => {
      console.log("Steam blast attack complete - resetting isAttacking to false");
      this.boss.isAttacking = false;
      this.boss.clearTint(); // Remove tint
      // Set attack timer to ensure proper cooldown period
      this.boss.lastAttackTime = this.scene.time.now;
      console.log("Attack cooldown started, next attack allowed in:", this.boss.attackCooldown, "ms");
      this.goto("combat");
    });
  }

  // Robot cow summoning - PURPLE STATE
  enter_robot_cow_summon() {
    console.log("Entering robot cow summon attack state - PURPLE PHASE");
    this.boss.isAttacking = true;
    this.boss.setVelocityX(0);
    this.boss.playAnimation("doctor_dung_summon_anim_R");
    this.boss.robotCowChargeSound?.play();
    
    // Visual feedback - purple tint during summoning
    this.boss.setTint(0xaa66ff);
    
    // Summon mechanical cow enemy after delay
    this.scene.time.delayedCall(600, () => {
      console.log("🟣 PURPLE STATE: Summoning Mechanical Cow Enemy");
      this.boss.summonMechanicalCowEnemy();
    });

    // Return to combat after summoning
    this.scene.time.delayedCall(1500, () => {
      console.log("Robot cow summon complete - resetting isAttacking to false");
      this.boss.isAttacking = false;
      this.boss.clearTint(); // Remove tint
      // Set attack timer to ensure proper cooldown period
      this.boss.lastAttackTime = this.scene.time.now;
      console.log("Attack cooldown started, next attack allowed in:", this.boss.attackCooldown, "ms");
      this.goto("combat");
    });
  }

  // Dung flask barrage attack
  enter_dung_flask_barrage() {
    console.log("Entering dung flask barrage attack state");
    this.boss.isAttacking = true;
    this.boss.setVelocityX(0);
    this.boss.playAnimation("doctor_dung_throw_anim_R");
    
    // Visual feedback - green tint during barrage
    this.boss.setTint(0x66ff66);
    
    // Throw multiple dung flasks in sequence
    console.log("Throwing dung flask barrage");
    this.boss.throwDungFlaskBarrage();

    // Return to combat after all flasks are thrown
    this.scene.time.delayedCall(2500, () => {
      console.log("Dung flask barrage complete - resetting isAttacking to false");
      this.boss.isAttacking = false;
      this.boss.clearTint(); // Remove tint
      // Set attack timer to ensure proper cooldown period
      this.boss.lastAttackTime = this.scene.time.now;
      console.log("Attack cooldown started, next attack allowed in:", this.boss.attackCooldown, "ms");
      this.goto("combat");
    });
  }

  // Death state
  enter_dying() {
    this.boss.setVelocityX(0);
    this.boss.playAnimation("doctor_dung_die_anim_R");
    
    // Stop all audio from the boss scene immediately
    const bossScene = this.scene as any;
    if (bossScene.backgroundMusic) {
      bossScene.backgroundMusic.stop();
    }
    if (bossScene.factoryAmbienceSound) {
      bossScene.factoryAmbienceSound.stop();
    }
    
    // Create spectacular dung explosion after brief delay
    this.scene.time.delayedCall(1000, () => {
      console.log("💥 Doctor Dung exploding into dung pile!");
      this.boss.createDeathDungExplosion();
    });
    
    // Play victory fanfare - with fallback
    try {
      if (this.scene.cache.audio.has("final_victory_fanfare")) {
        this.scene.sound.play("final_victory_fanfare", { volume: 0.8 });
      } else {
        console.warn("final_victory_fanfare not found, using fallback");
        this.scene.sound.play("ui_select", { volume: 0.8 });
      }
    } catch (error) {
      console.warn("Error playing victory fanfare:", error);
    }
    
    // Launch boss victory UI after explosion effect completes
    this.scene.time.delayedCall(3500, () => {
      this.scene.scene.launch("GameCompleteUIScene", {
        currentLevelKey: this.scene.scene.key,
      });
    });
  }
}

export class DoctorDung extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  fsm: DoctorDungFSM;

  // Character attributes
  facingDirection: Direction;
  walkSpeed: number;

  // State flags
  isDead: boolean;
  isAttacking: boolean;
  isInvulnerable: boolean;
  invulnerableTime: number;

  // Health system
  maxHealth: number;
  health: number;

  // Attack system
  lastAttackTime: number;
  attackCooldown: number;
  nextAttackType: string;

  // Sound effects
  mechanicalRoarSound?: Phaser.Sound.BaseSound;
  // steamBlastSound removed
  robotCowChargeSound?: Phaser.Sound.BaseSound;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "Doctor Dung_side_view");
    console.log("DoctorDung constructor called at", x, y);

    // Add to scene and physics system
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Initialize character attributes
    this.facingDirection = "left"; // Faces left initially (towards player)
    this.walkSpeed = bossConfig.bossWalkSpeed.value;

    // Initialize state flags
    this.isDead = false;
    this.isAttacking = false;
    this.isInvulnerable = false;
    this.invulnerableTime = bossConfig.bossInvulnerableTime.value;

    // Initialize health system
    this.maxHealth = bossConfig.finalBossHealth.value;
    this.health = this.maxHealth;

    // Initialize attack system
    this.lastAttackTime = 0;
    this.attackCooldown = 2000;
    this.nextAttackType = "mechanical_projectile";

    // Set physics properties
    this.body.setGravityY(bossConfig.bossGravity.value);

    // Use utility function to initialize sprite's size, scale, etc.
    const bossHeight = 4 * 64; // Large boss size
    utils.initScale(this, { x: 0.5, y: 1.0 }, undefined, bossHeight, 0.8, 0.9);

    // Set initial flip
    this.setFlipX(true);

    // Initialize sound effects
    this.initializeSounds();

    // Initialize state machine
    this.fsm = new DoctorDungFSM(scene, this);
  }

  // Play animation and reset origin and offset - fallback to texture if animation doesn't exist
  playAnimation(animKey: string) {
    try {
      // Check if animation exists
      if (this.anims && this.anims.exists(animKey)) {
        this.play(animKey, true);
        utils.resetOriginAndOffset(this, this.facingDirection);
      } else {
        // Animation doesn't exist, just use the static texture
        console.warn(`Animation ${animKey} not found, using static texture`);
        this.setTexture("Doctor Dung_side_view");
        // Set proper origin for static sprite
        this.setOrigin(0.5, 1.0);
      }
    } catch (error) {
      console.warn(`Error playing animation ${animKey}:`, error);
      // Fallback to static texture
      this.setTexture("Doctor Dung_side_view");
      this.setOrigin(0.5, 1.0);
    }
  }

  // Main update method - called every frame
  update(time: number, delta: number) {
    // Safety check
    if (!this.body || !this.active) {
      console.log("DoctorDung update skipped - no body or not active");
      return;
    }

    // Use state machine update
    this.fsm.update(time, delta);
  }

  // Choose random attack type
  chooseRandomAttack(): string {
    const attacks = ["mechanical_projectile", "steam_blast", "robot_cow_summon", "dung_flask_barrage"];
    return attacks[Math.floor(Math.random() * attacks.length)];
  }

  // Throw dung flasks in all directions - RED STATE FRENZY
  throwDungFlaskFrenzy() {
    console.log("🔴 Starting dung flask frenzy attack - throwing in all directions");
    
    // Throw flasks in 8 directions around the boss
    const directions = [
      { angle: 0, name: "right" },           // →
      { angle: Math.PI/4, name: "down-right" },     // ↘
      { angle: Math.PI/2, name: "down" },          // ↓
      { angle: 3*Math.PI/4, name: "down-left" },   // ↙
      { angle: Math.PI, name: "left" },            // ←
      { angle: 5*Math.PI/4, name: "up-left" },     // ↖
      { angle: 3*Math.PI/2, name: "up" },          // ↑
      { angle: 7*Math.PI/4, name: "up-right" }     // ↗
    ];
    
    // Throw multiple waves of flasks for frenzy effect
    const waveCount = 3;
    const waveDelay = 400; // 400ms between waves
    
    for (let wave = 0; wave < waveCount; wave++) {
      this.scene.time.delayedCall(wave * waveDelay, () => {
        console.log(`🔴 Frenzy wave ${wave + 1} of ${waveCount}`);
        
        directions.forEach((direction, index) => {
          // Slight delay between each flask in a wave for visual effect
          this.scene.time.delayedCall(index * 50, () => {
            const flask = new DungFlask(this.scene, this.x, this.y - 50);
            
            // Add to boss bullets group
            (this.scene as any).bossBullets.add(flask);
            
            // Calculate target position in this direction
            const distance = 600 + Math.random() * 200; // Random distance 600-800
            const targetX = this.x + Math.cos(direction.angle) * distance;
            const targetY = this.y + Math.sin(direction.angle) * distance;
            
            console.log(`🔴 Throwing flask ${direction.name} towards (${Math.round(targetX)}, ${Math.round(targetY)})`);
            
            // Throw flask in this direction with high speed
            flask.throwTowards(targetX, targetY, 800);
          });
        });
      });
    }
  }

  // Fire mechanical projectile
  fireMechanicalProjectile() {
    console.log("fireMechanicalProjectile called");
    const player = (this.scene as any).player;
    if (!player) {
      console.log("No player found, projectile not fired");
      return;
    }

    console.log("Creating mechanical projectile at", this.x, this.y - 50);
    const projectile = this.scene.physics.add.sprite(
      this.x,
      this.y - 50,
      "mechanical_cow_projectile"
    );

    // Check if boss bullets group exists
    if (!(this.scene as any).bossBullets) {
      console.warn("bossBullets group not found, creating it");
      (this.scene as any).bossBullets = this.scene.add.group();
    }
    
    // Add to boss bullets group
    (this.scene as any).bossBullets.add(projectile);
    console.log("Added projectile to bossBullets group");

    // Calculate direction to player
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    const speed = 400;
    projectile.setVelocity(
      (dx / distance) * speed,
      (dy / distance) * speed
    );

    // Initialize projectile scale
    utils.initScale(projectile, { x: 0.5, y: 0.5 }, 80, 80);

    // Set rotation to face direction of travel
    const angle = Math.atan2(dy, dx);
    projectile.setRotation(angle);

    // Destroy projectile after 3 seconds
    this.scene.time.delayedCall(3000, () => {
      if (projectile.active) {
        projectile.destroy();
      }
    });
  }

  // Create steam blast effect
  createSteamBlast() {
    const blastWidth = 400;
    const blastHeight = 200;
    
    // Create damage zone in front of boss
    const blastX = this.facingDirection === "right" ? 
      this.x + blastWidth / 2 : this.x - blastWidth / 2;
    
    const steamBlast = utils.createTrigger(
      this.scene,
      this,
      blastX,
      this.y - 100,
      blastWidth,
      blastHeight
    );

    // Visual effect - create multiple steam particles
    for (let i = 0; i < 8; i++) {
      const steam = this.scene.add.circle(
        blastX + (Math.random() - 0.5) * blastWidth,
        this.y - 50 + (Math.random() - 0.5) * blastHeight,
        20 + Math.random() * 30,
        0xffffff,
        0.7
      );
      
      // Animate steam dissipation
      this.scene.tweens.add({
        targets: steam,
        scaleX: 3,
        scaleY: 3,
        alpha: 0,
        duration: 1000,
        onComplete: () => steam.destroy()
      });
    }

    // Damage player if in blast zone
    const player = (this.scene as any).player;
    if (player && !player.isDead) {
      // Check collision with player
      utils.addOverlap(
        this.scene,
        steamBlast,
        player,
        () => {
          player.takeDamage(30);
        }
      );
    }

    // Remove blast zone after effect
    this.scene.time.delayedCall(1000, () => {
      steamBlast.destroy();
    });
  }

  // Summon robot cow
  // Summon Mechanical Cow Enemy - PURPLE STATE
  summonMechanicalCowEnemy() {
    console.log("🟣 Starting mechanical cow enemy summoning");
    
    const player = (this.scene as any).player;
    if (!player) {
      console.log("No player found, mechanical cow not summoned");
      return;
    }

    // Spawn mechanical cow above Doctor Dung's position
    const spawnX = this.x; // Directly above Doctor Dung
    const spawnY = this.y - 200; // 200px above Doctor Dung

    console.log("🟣 Creating Mechanical Cow Enemy above Doctor Dung at", spawnX, spawnY);
    
    // Create the mechanical cow enemy using FlyingCowEnemy as base
    const mechanicalCow = new FlyingCowEnemy(this.scene, spawnX, spawnY, (this.scene as any).enemyBullets);
    
    // Add to enemies group for collision detection
    (this.scene as any).enemies.add(mechanicalCow);
    console.log("🟣 Added Mechanical Cow Enemy to enemies group");

    // Enhanced mechanical cow properties
    (mechanicalCow as any).health = 150; // More health than regular flying cow
    (mechanicalCow as any).maxHealth = 150; // Set max health too
    (mechanicalCow as any).flySpeed = 150; // Faster than regular flying cow
    (mechanicalCow as any).attackCooldown = 1000; // Attacks more frequently
    
    // Set a darker tint to distinguish from regular flying cows
    mechanicalCow.setTint(0x888888);
    
    // Start invisible and fade in
    mechanicalCow.setAlpha(0);
    
    // Disable AI and movement for 2 seconds (stationary period)
    (mechanicalCow as any).isStationary = true;
    mechanicalCow.setVelocity(0, 0);
    
    // Fade in animation
    this.scene.tweens.add({
      targets: mechanicalCow,
      alpha: 1,
      duration: 800,
      ease: 'Power2.Out',
      onComplete: () => {
        console.log("🟣 Mechanical Cow fade-in complete");
      }
    });
    
    // Play summoning sound
    this.robotCowChargeSound?.play();
    
    // Enable movement and AI after 2 seconds
    this.scene.time.delayedCall(2000, () => {
      (mechanicalCow as any).isStationary = false;
      console.log("🟣 Mechanical Cow is now active and can move");
    });
    
    console.log("🟣 Mechanical Cow Enemy summoned successfully with enhanced stats and fade-in effect");
  }

  // Fire robot cow projectile
  fireRobotCowProjectile(robotCow: Phaser.Physics.Arcade.Sprite, player: any) {
    console.log("Robot cow firing projectile");
    const projectile = this.scene.physics.add.sprite(
      robotCow.x,
      robotCow.y - 30,
      "mechanical_cow_projectile"
    );

    // Check if boss bullets group exists
    if (!(this.scene as any).bossBullets) {
      console.warn("bossBullets group not found for robot cow projectile, creating it");
      (this.scene as any).bossBullets = this.scene.add.group();
    }

    (this.scene as any).bossBullets.add(projectile);
    console.log("Robot cow projectile added to bossBullets group");

    // Calculate direction to player
    const dx = player.x - robotCow.x;
    const dy = player.y - robotCow.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    const speed = 350;
    projectile.setVelocity(
      (dx / distance) * speed,
      (dy / distance) * speed
    );

    utils.initScale(projectile, { x: 0.5, y: 0.5 }, 60, 60);

    // Destroy projectile after 2 seconds
    this.scene.time.delayedCall(2000, () => {
      if (projectile.active) {
        projectile.destroy();
      }
    });
  }

  // Create death explosion effect
  createDeathExplosion(x: number, y: number) {
    // Create multiple explosion particles
    for (let i = 0; i < 12; i++) {
      const particle = this.scene.add.circle(
        x + (Math.random() - 0.5) * 100,
        y + (Math.random() - 0.5) * 100,
        10 + Math.random() * 20,
        0xff6600,
        0.8
      );
      
      // Animate explosion
      this.scene.tweens.add({
        targets: particle,
        scaleX: 3,
        scaleY: 3,
        alpha: 0,
        duration: 800,
        onComplete: () => particle.destroy()
      });
    }
  }

  // Damage method
  takeDamage(damage: number, isMaxChargedShot: boolean = false, damageSource: string = "projectile") {
    if (this.isInvulnerable || this.isDead) return;

    let finalDamage = damage;
    
    // Double damage for fully charged dung shots and landmines
    if (isMaxChargedShot) {
      if (damageSource === "landmine") {
        console.log(`💥 LANDMINE EXPLOSION! Double damage: ${damage}`);
        // Create special visual effect for landmine hits  
        this.createLandmineDoubleDamageEffect();
      } else {
        finalDamage = damage * 2;
        console.log(`🎯 MAX CHARGED SHOT! Double damage: ${damage} → ${finalDamage}`);
        // Create special visual effect for max charged shot hits
        this.createMaxChargedShotEffect();
      }
    }

    this.health -= finalDamage;
    this.isInvulnerable = true;

    // Enhanced blinking effect for max charged shots
    const blinkIntensity = isMaxChargedShot ? 0.2 : 0.5; // More intense blink
    const blinkDuration = isMaxChargedShot ? 80 : 100; // Faster blink
    const blinkRepeats = isMaxChargedShot ? 7 : 5; // More blinks

    this.scene.tweens.add({
      targets: this,
      alpha: blinkIntensity,
      duration: blinkDuration,
      yoyo: true,
      repeat: blinkRepeats,
    });

    // Remove invulnerability after time
    this.scene.time.delayedCall(this.invulnerableTime, () => {
      this.isInvulnerable = false;
      this.alpha = 1;
    });
  }

  // Create special visual effect for max charged shot hits
  createMaxChargedShotEffect() {
    console.log("🎯 Creating max charged shot hit effect");
    
    // Create multiple impact particles with orange/yellow colors
    for (let i = 0; i < 8; i++) {
      const particle = this.scene.add.circle(
        this.x + (Math.random() - 0.5) * 80,
        this.y + (Math.random() - 0.5) * 80,
        8 + Math.random() * 12,
        0xFFA500, // Orange
        0.9
      );
      
      // Animate impact particles
      this.scene.tweens.add({
        targets: particle,
        scaleX: 2.5,
        scaleY: 2.5,
        alpha: 0,
        duration: 400,
        ease: 'Power2.Out',
        onComplete: () => particle.destroy()
      });
    }

    // Create central explosion effect
    const centerExplosion = this.scene.add.circle(this.x, this.y - 30, 15, 0xFFD700, 0.8); // Gold
    this.scene.tweens.add({
      targets: centerExplosion,
      scaleX: 4,
      scaleY: 4,
      alpha: 0,
      duration: 500,
      ease: 'Power2.Out',
      onComplete: () => centerExplosion.destroy()
    });

    // Create damage text indicator
    this.createDamageText("DOUBLE DAMAGE!", 0xFFD700);
    
    // Screen flash effect for dramatic impact
    this.createScreenFlash();
  }

  // Create floating damage text
  createDamageText(text: string, color: number) {
    const damageText = this.scene.add.text(this.x, this.y - 50, text, {
      fontSize: '28px',
      fontFamily: 'RetroPixel',
      color: `#${color.toString(16).padStart(6, '0')}`,
      stroke: '#000000',
      strokeThickness: 3
    });
    
    damageText.setOrigin(0.5, 0.5);
    damageText.setDepth(1000); // Above everything
    
    // Animate damage text
    this.scene.tweens.add({
      targets: damageText,
      y: damageText.y - 60,
      alpha: 0,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 1000,
      ease: 'Power2.Out',
      onComplete: () => damageText.destroy()
    });
  }

  // Create screen flash effect
  createScreenFlash() {
    const flash = this.scene.add.rectangle(
      this.scene.cameras.main.centerX,
      this.scene.cameras.main.centerY,
      this.scene.cameras.main.width,
      this.scene.cameras.main.height,
      0xFFFFFF,
      0.3
    );
    flash.setDepth(999); // Below damage text but above everything else
    flash.setScrollFactor(0); // Stay in place relative to camera
    
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 200,
      ease: 'Power2.Out',
      onComplete: () => flash.destroy()
    });
  }

  // Create special visual effect for landmine double damage hits
  createLandmineDoubleDamageEffect() {
    console.log("💥 Creating landmine double damage hit effect");
    
    // Create multiple explosive particles with orange/red colors
    for (let i = 0; i < 12; i++) {
      const particle = this.scene.add.circle(
        this.x + (Math.random() - 0.5) * 100,
        this.y + (Math.random() - 0.5) * 100,
        10 + Math.random() * 15,
        0xFF4500, // Orange-red for explosions
        0.9
      );
      
      // Animate explosive particles
      this.scene.tweens.add({
        targets: particle,
        scaleX: 3,
        scaleY: 3,
        alpha: 0,
        duration: 500,
        ease: 'Power2.Out',
        onComplete: () => particle.destroy()
      });
    }

    // Create larger central explosion effect
    const centerExplosion = this.scene.add.circle(this.x, this.y - 30, 20, 0xFF6600, 0.9); // Darker orange
    this.scene.tweens.add({
      targets: centerExplosion,
      scaleX: 5,
      scaleY: 5,
      alpha: 0,
      duration: 600,
      ease: 'Power2.Out',
      onComplete: () => centerExplosion.destroy()
    });

    // Create damage text indicator for landmines
    this.createDamageText("LANDMINE DOUBLE!", 0xFF4500);
    
    // More intense screen flash for explosive landmines
    this.createExplosiveScreenFlash();
  }

  // Create more intense screen flash for landmine explosions
  createExplosiveScreenFlash() {
    const flash = this.scene.add.rectangle(
      this.scene.cameras.main.centerX,
      this.scene.cameras.main.centerY,
      this.scene.cameras.main.width,
      this.scene.cameras.main.height,
      0xFF6600, // Orange flash for explosion
      0.4 // More intense than regular flash
    );
    flash.setDepth(999);
    flash.setScrollFactor(0);
    
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 300, // Longer flash for more dramatic effect
      ease: 'Power2.Out',
      onComplete: () => flash.destroy()
    });
  }

  // Create spectacular death explosion into dung pile
  createDeathDungExplosion() {
    console.log("💥 Creating spectacular death dung explosion!");
    
    // Hide the boss sprite immediately
    this.setVisible(false);
    
    // Play massive explosion sound effects
    this.scene.sound.play("turd_landmine_explosion", { volume: 0.8 });
    
    // Create massive screen shake
    this.scene.cameras.main.shake(1000, 0.04);
    
    // Create dramatic screen flash
    this.createDeathScreenFlash();
    
    // Create central massive explosion
    this.createCentralDeathExplosion();
    
    // Create dung chunks flying everywhere
    this.createFlyingDungChunks();
    
    // Create final dung pile on ground
    this.scene.time.delayedCall(1500, () => {
      this.createFinalDungPile();
    });
  }

  // Create dramatic death screen flash
  createDeathScreenFlash() {
    const flash = this.scene.add.rectangle(
      this.scene.cameras.main.centerX,
      this.scene.cameras.main.centerY,
      this.scene.cameras.main.width,
      this.scene.cameras.main.height,
      0x8B4513, // Brown flash for dung explosion
      0.6 // Very intense flash
    );
    flash.setDepth(1000);
    flash.setScrollFactor(0);
    
    // Multiple flash sequence for dramatic effect
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 150,
      ease: 'Power2.Out',
      onComplete: () => {
        // Second flash
        flash.setAlpha(0.4);
        this.scene.tweens.add({
          targets: flash,
          alpha: 0,
          duration: 300,
          ease: 'Power2.Out',
          onComplete: () => flash.destroy()
        });
      }
    });
  }

  // Create massive central explosion effect
  createCentralDeathExplosion() {
    // Create huge central explosion
    const mainExplosion = this.scene.add.circle(this.x, this.y - 100, 40, 0x8B4513, 1.0); // Brown explosion
    this.scene.tweens.add({
      targets: mainExplosion,
      scaleX: 8,
      scaleY: 8,
      alpha: 0,
      duration: 800,
      ease: 'Power3.Out',
      onComplete: () => mainExplosion.destroy()
    });

    // Create multiple explosion rings for dramatic effect
    for (let i = 0; i < 5; i++) {
      this.scene.time.delayedCall(i * 100, () => {
        const ring = this.scene.add.circle(this.x, this.y - 50, 20, 0xA0522D, 0.7); // Sandy brown
        this.scene.tweens.add({
          targets: ring,
          scaleX: 6 + i,
          scaleY: 6 + i,
          alpha: 0,
          duration: 600,
          ease: 'Power2.Out',
          onComplete: () => ring.destroy()
        });
      });
    }
  }

  // Create flying dung chunks in all directions
  createFlyingDungChunks() {
    const chunkCount = 25; // Lots of dung chunks
    
    for (let i = 0; i < chunkCount; i++) {
      // Create dung chunk
      const chunk = this.scene.add.image(this.x, this.y - 50, "cow_dung_projectile");
      chunk.setTint(Phaser.Math.Between(0x654321, 0x8B4513)); // Various brown shades
      
      // Random size for variety
      const chunkSize = Phaser.Math.Between(20, 50);
      utils.initScale(chunk, { x: 0.5, y: 0.5 }, undefined, chunkSize);
      chunk.setAlpha(0.9);
      
      // Random direction - full 360 degrees
      const angle = (i / chunkCount) * 360 + Phaser.Math.Between(-30, 30);
      const distance = Phaser.Math.Between(150, 400);
      const endX = this.x + Math.cos(Phaser.Math.DegToRad(angle)) * distance;
      const endY = this.y + Math.sin(Phaser.Math.DegToRad(angle)) * distance;
      
      // Animate chunk flying out with realistic arc
      this.scene.tweens.add({
        targets: chunk,
        x: endX,
        y: endY - 50, // Arc upward first
        duration: 400,
        ease: 'Power2.Out',
        onComplete: () => {
          // Fall down to final position
          this.scene.tweens.add({
            targets: chunk,
            y: endY + 20,
            rotation: Phaser.Math.Between(-Math.PI, Math.PI),
            duration: 600,
            ease: 'Bounce.Out',
            onComplete: () => {
              // Stick briefly then slowly fade away
              this.scene.tweens.add({
                targets: chunk,
                alpha: 0,
                scaleX: chunk.scaleX * 0.8,
                scaleY: chunk.scaleY * 0.8,
                duration: 2000,
                ease: 'Power1.Out',
                onComplete: () => chunk.destroy()
              });
            }
          });
        }
      });
    }
  }

  // Create final dung pile on ground where boss was
  createFinalDungPile() {
    console.log("💩 Creating final dung pile monument");
    
    // Create multiple layers of dung pile for realistic heap
    const pileElements = [];
    
    // Base layer - largest
    for (let i = 0; i < 8; i++) {
      const baseChunk = this.scene.add.image(
        this.x + (Math.random() - 0.5) * 80,
        this.y + 10,
        "cow_dung_projectile"
      );
      baseChunk.setTint(0x654321); // Dark brown base
      utils.initScale(baseChunk, { x: 0.5, y: 0.5 }, undefined, 35);
      baseChunk.setAlpha(0);
      pileElements.push(baseChunk);
    }
    
    // Middle layer
    for (let i = 0; i < 6; i++) {
      const midChunk = this.scene.add.image(
        this.x + (Math.random() - 0.5) * 60,
        this.y - 10,
        "cow_dung_projectile"
      );
      midChunk.setTint(0x8B4513); // Medium brown
      utils.initScale(midChunk, { x: 0.5, y: 0.5 }, undefined, 28);
      midChunk.setAlpha(0);
      pileElements.push(midChunk);
    }
    
    // Top layer - smallest
    for (let i = 0; i < 4; i++) {
      const topChunk = this.scene.add.image(
        this.x + (Math.random() - 0.5) * 40,
        this.y - 30,
        "cow_dung_projectile"
      );
      topChunk.setTint(0xA0522D); // Light brown top
      utils.initScale(topChunk, { x: 0.5, y: 0.5 }, undefined, 20);
      topChunk.setAlpha(0);
      pileElements.push(topChunk);
    }
    
    // Animate pile formation
    pileElements.forEach((element, index) => {
      this.scene.time.delayedCall(index * 50, () => {
        this.scene.tweens.add({
          targets: element,
          alpha: 1,
          scaleX: element.scaleX * 1.2,
          scaleY: element.scaleY * 1.2,
          duration: 300,
          ease: 'Bounce.Out',
          onComplete: () => {
            // Settle into final size
            this.scene.tweens.add({
              targets: element,
              scaleX: element.scaleX * 0.85,
              scaleY: element.scaleY * 0.85,
              duration: 200,
              ease: 'Power2.Out'
            });
          }
        });
      });
    });
    
    // Add victory text above the pile
    this.scene.time.delayedCall(800, () => {
      this.createVictoryText();
    });
  }

  // Create victory text above the dung pile
  createVictoryText() {
    const victoryText = this.scene.add.text(this.x, this.y - 120, "DOCTOR DUNG\nDEFEATED!", {
      fontSize: '36px',
      fontFamily: 'RetroPixel',
      color: '#FFD700', // Gold
      stroke: '#000000',
      strokeThickness: 4,
      align: 'center'
    });
    
    victoryText.setOrigin(0.5, 0.5);
    victoryText.setDepth(1000);
    victoryText.setAlpha(0);
    
    // Animate victory text
    this.scene.tweens.add({
      targets: victoryText,
      alpha: 1,
      y: victoryText.y - 30,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 600,
      ease: 'Back.Out',
      onComplete: () => {
        // Pulse effect
        this.scene.tweens.add({
          targets: victoryText,
          scaleX: 1.3,
          scaleY: 1.3,
          duration: 500,
          ease: 'Power2.InOut',
          yoyo: true,
          repeat: -1
        });
      }
    });
  }

  // Get health percentage
  getHealthPercentage(): number {
    return (this.health / this.maxHealth) * 100;
  }

  // Throw dung flask barrage at player
  throwDungFlaskBarrage() {
    const player = (this.scene as any).player;
    if (!player) return;

    // Throw 3 dung flasks with delays
    const flaskCount = 3;
    const throwDelay = 500; // 500ms between each flask
    
    for (let i = 0; i < flaskCount; i++) {
      this.scene.time.delayedCall(i * throwDelay, () => {
        // Create dung flask
        const flask = new DungFlask(this.scene, this.x, this.y - 50);
        
        // Add to boss bullets group for collision detection
        (this.scene as any).bossBullets.add(flask);
        
        // Calculate target position with some spread for variety
        const spreadX = (Math.random() - 0.5) * 200; // Random spread of ±100 pixels
        const spreadY = (Math.random() - 0.5) * 100; // Random spread of ±50 pixels
        const targetX = player.x + spreadX;
        const targetY = player.y + spreadY;
        
        // Throw flask towards target
        flask.throwTowards(targetX, targetY, 600);
      });
    }
  }

  // Initialize sound effects - with fallbacks for missing sounds
  initializeSounds() {
    try {
      // Check if sounds exist in cache, use fallback if not
      if (this.scene.cache.audio.has("mechanical_roar")) {
        this.mechanicalRoarSound = this.scene.sound.add("mechanical_roar", { volume: 0.4 });
      } else {
        console.warn("mechanical_roar sound not found");
        this.mechanicalRoarSound = this.scene.sound.add("dung_throw", { volume: 0.4 }); // Fallback
      }
      
      // Steam blast sound removed
      
      if (this.scene.cache.audio.has("robot_cow_charge")) {
        this.robotCowChargeSound = this.scene.sound.add("robot_cow_charge", { volume: 0.3 });
      } else {
        console.warn("robot_cow_charge sound not found");
        this.robotCowChargeSound = this.scene.sound.add("dung_throw", { volume: 0.3 }); // Fallback
      }
    } catch (error) {
      console.warn("Error initializing boss sounds:", error);
      // Set all sounds to null to prevent crashes
      this.mechanicalRoarSound = null;
      this.robotCowChargeSound = null;
    }
  }
}