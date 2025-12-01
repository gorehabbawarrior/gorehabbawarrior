import Phaser from 'phaser';

interface TriggerOrigin {
  x: number;
  y: number;
}

interface ZoneWithOwner extends Phaser.GameObjects.Zone {
  owner?: any;  // Any type of object that can be the owner of the trigger
}

/**
 * Create collision trigger - useful for attack area detection, etc.
 * @param owner - The owner of the trigger (usually the character)
 */
export const createTrigger = (
    scene: Phaser.Scene,
    owner: any,
    x: number,
    y: number,
    width: number,
    height: number,
    origin: TriggerOrigin = { x: 0.5, y: 0.5 }
): ZoneWithOwner => {
    const zoneWithOwner = scene.add.zone(x, y, width, height).setOrigin(origin.x, origin.y) as ZoneWithOwner;
    zoneWithOwner.owner = owner;
    
    // Add physics body to the zone
    scene.physics.add.existing(zoneWithOwner, false); // false = dynamic body
    
    // Ensure the body was created and configure it
    if (zoneWithOwner.body) {
        const body = zoneWithOwner.body as Phaser.Physics.Arcade.Body;
        body.setSize(width, height);
        body.setAllowGravity(false); // Not affected by gravity
        body.setImmovable(true);
    } else {
        console.error("Failed to create physics body for trigger zone");
    }
    
    return zoneWithOwner;
};

/**
 * Initialize UI DOM element for UI scenes
 * IMPORTANT: Always use this instead of add.dom and createFromHTML
 */
export const initUIDom = (scene: Phaser.Scene, html: string): Phaser.GameObjects.DOMElement => {
  const dom = scene.add.dom(0, 0, 'div', 'width: 100%; height: 100%;').setHTML(html);
  dom.pointerEvents = 'none';
  dom.setOrigin(0, 0);
  dom.setScrollFactor(0);
  return dom;
}

/**
 * Create a decoration and add it to a group
 * Used to create and set decoration size and position, each decoration type needs different height settings
 * but different variants of the same decoration type should have the same height
 * The height of each decoration is determined by its relative height to a person in reality, where each person is 128px tall
 */
export const createDecoration = (
  scene: Phaser.Scene,
  group: Phaser.GameObjects.Group,
  key: string,
  x: number,
  y: number,
  maxDisplayHeight: number
): Phaser.GameObjects.Image => {
  const decoration = scene.add.image(x, y, key);
  initScale(decoration, { x: 0.5, y: 1.0 }, undefined, maxDisplayHeight);
  group.add(decoration);
  return decoration;
}

/**
 * Update melee attack trigger position and size based on character facing direction
 * Supports 4 directions: left, right, up, down
 * @param attackRange - Attack forward distance (how far the attack reaches)
 * @param attackWidth - Attack coverage width (perpendicular to attack direction)
 */
export const updateMeleeTrigger = (
  character: any,
  meleeTrigger: ZoneWithOwner,
  facingDirection: "left" | "right" | "up" | "down",
  attackRange: number,
  attackWidth: number
): void => {

  if (facingDirection !== "up" && facingDirection !== "down" && facingDirection !== "left" && facingDirection !== "right") { 
    throw new Error("updateMeleeTrigger input parameter facingDirection only supports up, down, left, right values");
  }

  // Safety checks
  if (!character || !character.body) {
    console.warn("updateMeleeTrigger: character or character.body is undefined");
    return;
  }
  
  if (!meleeTrigger || !meleeTrigger.body) {
    console.warn("updateMeleeTrigger: meleeTrigger or meleeTrigger.body is undefined");
    return;
  }

  const characterBody = character.body as Phaser.Physics.Arcade.Body;
  const triggerBody = meleeTrigger.body as Phaser.Physics.Arcade.Body;

  let triggerX = 0;
  let triggerY = 0;

  const characterCenterX = characterBody.center.x;
  const characterCenterY = characterBody.center.y;

  switch (facingDirection) {
    case "right":
      triggerX = characterCenterX + attackRange / 2; // Offset to the right of character center
      triggerY = characterCenterY;
      triggerBody.setSize(attackRange, attackWidth);
      break;
    case "left":
      triggerX = characterCenterX - attackRange / 2; // Offset to the left of character center
      triggerY = characterCenterY;
      triggerBody.setSize(attackRange, attackWidth);
      break;
    case "up":
      triggerX = characterCenterX;
      triggerY = characterCenterY - attackRange / 2; // Offset above character center
      triggerBody.setSize(attackWidth, attackRange);
      break;
    case "down":
      triggerX = characterCenterX;
      triggerY = characterCenterY + attackRange / 2; // Offset below character center
      triggerBody.setSize(attackWidth, attackRange);
      break;
  }

  meleeTrigger.setPosition(triggerX, triggerY);
}

/**
 * Reset origin and offset for sprite after playing animation
 * IMPORTANT: Must be called every time after playing any animation
 * Requires all animation info in animations.json
 */
export const resetOriginAndOffset = (
  sprite: any, 
  facingDirection: "left" | "right" | "up" | "down"
): void => {

  if (facingDirection !== "up" && facingDirection !== "down" && facingDirection !== "left" && facingDirection !== "right") { 
    throw new Error("resetOriginAndOffset input parameter facingDirection only supports up, down, left, right values");
  }

  const animationsData = sprite.scene.cache.json.get("animations");
  if (!animationsData) {
    throw new Error("animations.json is not loaded, please check if the file is in the assets folder");
  } else if (!animationsData.anims) {
    throw new Error("the first key of animations.json must be 'anims', please check the file");
  }

  // Return corresponding origin data based on different animations
  // Get origin data from loaded animations data
  let baseOriginX = 0.5;
  let baseOriginY = 1.0;
  const currentAnim = sprite.anims.currentAnim;
  if (currentAnim) {
    // Find animation config by key from loaded JSON
    const animConfig = animationsData.anims.find((anim: any) => anim.key === currentAnim.key);
    if (animConfig) {
      baseOriginX = animConfig.originX || 0.5;
      baseOriginY = animConfig.originY || 1.0;
    } else {
      console.error(`Animation config not found for key: ${currentAnim.key}`);
    }
  }

  let animOriginX = facingDirection === "left" ? (1 - baseOriginX) : baseOriginX;
  let animOriginY = baseOriginY;
  
  // Set origin
  sprite.setOrigin(animOriginX, animOriginY);
  
  // Calculate offset to align collision box's bottomCenter with animation frame's origin
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  const unscaledBodyWidth = body.sourceWidth
  const unscaledBodyHeight = body.sourceHeight
  body.setOffset(
    sprite.width * animOriginX - unscaledBodyWidth / 2, 
    sprite.height * animOriginY - unscaledBodyHeight
  );
}

/**
 * Initialize sprite scale, size, and offset
 * IMPORTANT: All image assets must use initScale for scaling, DO NOT use setScale or setDisplaySize directly
 */
export const initScale = (
    sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image, 
    origin: { x: number; y: number }, 
    maxDisplayWidth?: number,
    maxDisplayHeight?: number, 
    bodyWidthFactorToDisplayWidth?: number,
    bodyHeightFactorToDisplayHeight?: number
): void => {
  sprite.setOrigin(origin.x, origin.y)

  let displayScale
  let displayHeight
  let displayWidth
  if (maxDisplayHeight && maxDisplayWidth) {
    if (sprite.height / sprite.width > maxDisplayHeight / maxDisplayWidth) {
      displayHeight = maxDisplayHeight
      displayScale = maxDisplayHeight / sprite.height
      displayWidth = sprite.width * displayScale
    } else {
      displayWidth = maxDisplayWidth
      displayScale = maxDisplayWidth / sprite.width
      displayHeight = sprite.height * displayScale
    }
  } else if (maxDisplayHeight) {
    displayHeight = maxDisplayHeight
    displayScale = maxDisplayHeight / sprite.height
    displayWidth = sprite.width * displayScale
  } else if (maxDisplayWidth) {
    displayWidth = maxDisplayWidth
    displayScale = maxDisplayWidth / sprite.width
    displayHeight = sprite.height * displayScale
  } else {
    throw new Error("initScale input parameter maxDisplayHeight and maxDisplayWidth cannot be undefined at the same time");
  }

  sprite.setScale(displayScale)
  const displayBodyWidth = displayWidth * bodyWidthFactorToDisplayWidth
  const displayBodyHeight = displayHeight * bodyHeightFactorToDisplayHeight
  
  if (sprite.body instanceof Phaser.Physics.Arcade.Body) {
      // Body.setSize requires the unscaled body size as input, because the size of the Dynamic Body will scale with sprite.setScale
      const unscaledBodyWidth = displayBodyWidth / displayScale
      const unscaledBodyHeight = displayBodyHeight / displayScale 
      sprite.body.setSize(unscaledBodyWidth, unscaledBodyHeight)

      // Body.setOffset requires the unscaled offset as input, because the offset of the Dynamic Body will scale with sprite.setScale
      const unscaledOffsetX = sprite.width * origin.x - unscaledBodyWidth * origin.x
      const unscaledOffsetY = sprite.height * origin.y - unscaledBodyHeight * origin.y
      sprite.body.setOffset(unscaledOffsetX, unscaledOffsetY)
  } else if (sprite.body instanceof Phaser.Physics.Arcade.StaticBody) {
      // StaticBody.setSize requires the scaled body size(displayBodyWidth, displayBodyHeight) as input, because the size of StaticBody will not scale with sprite.setScale
      sprite.body.setSize(displayBodyWidth, displayBodyHeight)

      // **Don't use StaticBody.setOffset**: this function has a serious bug.
      // Use StaticBody.position.set instead
      const displayTopLeft = sprite.getTopLeft();
      const bodyPositionX = displayTopLeft.x + (sprite.displayWidth * origin.x - displayBodyWidth * origin.x);
      const bodyPositionY = displayTopLeft.y + (sprite.displayHeight * origin.y - displayBodyHeight * origin.y);
      sprite.body.position.set(bodyPositionX, bodyPositionY);
  }
}

/**
 * Add collider/overlap with guaranteed parameter order
 * IMPORTANT: Use these instead of scene.physics.add.collider/overlap to avoid internal bugs
 * These functions ensure that the callback always receives parameters in the order (object1, object2)
 */
export const addCollider = (
  scene: Phaser.Scene,
  object1: any,
  object2: any,
  collideCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  processCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  callbackContext?: any
): Phaser.Physics.Arcade.Collider => {
  if (shouldSwap(object1, object2)) {
    return scene.physics.add.collider(object1, object2, (obj1: any, obj2: any) => {
      collideCallback?.call(callbackContext, obj2, obj1)
    }, (obj1: any, obj2: any) => {
      processCallback?.call(callbackContext, obj2, obj1)
    }, callbackContext);
  } else {
    return scene.physics.add.collider(object1, object2, collideCallback, processCallback, callbackContext);
  }
};
export const addOverlap = (
  scene: Phaser.Scene,
  object1: any,
  object2: any,
  collideCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  processCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  callbackContext?: any
): Phaser.Physics.Arcade.Collider => {
  if (shouldSwap(object1, object2)) {
    return scene.physics.add.overlap(object1, object2, (obj1: any, obj2: any) => {
      collideCallback?.call(callbackContext, obj2, obj1)
    }, (obj1: any, obj2: any) => {
      processCallback?.call(callbackContext, obj2, obj1)
    }, callbackContext);
  } else {
    return scene.physics.add.overlap(object1, object2, collideCallback, processCallback, callbackContext);
  }
};

const shouldSwap = (object1: any, object2: any) => {
  const object1IsPhysicsGroup = object1 && (object1 as any).isParent && !((object1 as any).physicsType === undefined);
  const object1IsTilemap = object1 && (object1 as any).isTilemap;
  const object2IsPhysicsGroup = object2 && (object2 as any).isParent && !((object2 as any).physicsType === undefined);
  const object2IsTilemap = object2 && (object2 as any).isTilemap;

  // In the following cases, Phaser internally calls collideCallback.call(callbackContext, object2, object1), causing parameter order reversal
  return (
      (object1IsPhysicsGroup && !object2IsPhysicsGroup && !object2IsTilemap) ||
      (object1IsTilemap && !object2IsPhysicsGroup && !object2IsTilemap) ||
      (object1IsTilemap && object2IsPhysicsGroup)
  );
}

/**
 * Must use the following method to correctly calculate sprite rotation in radians (e.g., bullets, arrows, etc.)
 * Calculate rotation radians based on asset's current direction and target direction, with coordinate origin at top-left of canvas
 * If currently facing right, direction vector is (1, 0); if currently facing up, direction vector is (0, -1)
 */
export function computeRotation(assetDirection: Phaser.Math.Vector2, targetDirection: Phaser.Math.Vector2) {
  const assetAngle = Math.atan2(assetDirection.y, assetDirection.x);
  const targetAngle = Math.atan2(targetDirection.y, targetDirection.x); 
  return targetAngle - assetAngle;
}

/**
 * Reset all secret abilities to locked state (for new game)
 */
export function resetAllAbilities(): void {
  localStorage.removeItem('double_jump_unlocked');
  localStorage.removeItem('charge_shot_unlocked');
  localStorage.removeItem('turd_landmine_unlocked');
  localStorage.removeItem('magic_tp_ride_unlocked');
  console.log('All secret abilities reset to locked state');
}

/**
 * Unlock all abilities for developer/debug purposes
 */
export function unlockAllAbilities(): void {
  localStorage.setItem('double_jump_unlocked', 'true');
  localStorage.setItem('charge_shot_unlocked', 'true');
  localStorage.setItem('turd_landmine_unlocked', 'true');
  localStorage.setItem('magic_tp_ride_unlocked', 'true');
  console.log('All secret abilities unlocked for developer mode');
}

/**
 * Unlock ability after defeating boss
 */
export function unlockAbility(abilityKey: string): void {
  localStorage.setItem(abilityKey, 'true');
  console.log(`Ability unlocked: ${abilityKey}`);
}

/**
 * Check if ability is unlocked
 */
export function isAbilityUnlocked(abilityKey: string): boolean {
  return localStorage.getItem(abilityKey) === 'true';
}

/**
 * Get all unlocked abilities for display
 */
export function getAllUnlockedAbilities(): { name: string; key: string }[] {
  const abilities: { name: string; key: string }[] = [];
  
  if (isAbilityUnlocked('double_jump_unlocked')) {
    abilities.push({ name: 'Double Jump', key: 'double_jump_unlocked' });
  }
  
  if (isAbilityUnlocked('charge_shot_unlocked')) {
    abilities.push({ name: 'Charge Dung Shot', key: 'charge_shot_unlocked' });
  }
  
  if (isAbilityUnlocked('turd_landmine_unlocked')) {
    abilities.push({ name: 'Turd Landmine', key: 'turd_landmine_unlocked' });
  }
  
  if (isAbilityUnlocked('magic_tp_ride_unlocked')) {
    abilities.push({ name: 'Magic TP Ride', key: 'magic_tp_ride_unlocked' });
  }
  
  return abilities;
}