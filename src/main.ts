import Phaser from "phaser";
import { screenSize, debugConfig, renderConfig } from "./gameConfig.json";
import "./styles/tailwind.css";
import { Preloader } from "./scenes/Preloader";
import { TitleScreen } from "./scenes/TitleScreen";
import { StageSelectScene } from "./scenes/StageSelectScene";
import { VillageFestivalLevel1Scene } from "./scenes/VillageFestivalLevel1Scene";
import { TempleCourtYardLevel2Scene } from "./scenes/TempleCourtYardLevel2Scene";
import { RoyalPalaceLevel3Scene } from "./scenes/RoyalPalaceLevel3Scene";
import { MountainFortLevel4Scene } from "./scenes/MountainFortLevel4Scene";
import UIScene from "./scenes/UIScene";
import { VictoryUIScene } from "./scenes/VictoryUIScene";
import { BossVictoryUIScene } from "./scenes/BossVictoryUIScene";
import { GameCompleteUIScene } from "./scenes/GameCompleteUIScene";
import { GameOverUIScene } from "./scenes/GameOverUIScene";
import { PauseUIScene } from "./scenes/PauseUIScene";
import { VillageBossScene } from "./scenes/VillageBossScene";
import { TempleBossScene } from "./scenes/TempleBossScene";
import { RoyalBossScene } from "./scenes/RoyalBossScene";
import { MountainBossScene } from "./scenes/MountainBossScene";
import { FactoryBossScene } from "./scenes/FactoryBossScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: screenSize.width.value,
  height: screenSize.height.value,
  backgroundColor: "#000000",
  parent: 'game-container',
  dom: {
    createContainer: true
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      fps: 120,
      debug: debugConfig.debug.value,
      debugShowBody: debugConfig.debug.value,
      debugShowStaticBody: debugConfig.debug.value,
      debugShowVelocity: debugConfig.debug.value,
    },
  },
  pixelArt: renderConfig.pixelArt.value,
};

const game = new Phaser.Game(config);
// Strictly add scenes in the following order: Preloader, TitleScreen, level scenes, UI-related scenes

// Preloader: Load all game resources
game.scene.add("Preloader", Preloader, true);

// TitleScreen
game.scene.add("TitleScreen", TitleScreen);

// Stage Select Screen
game.scene.add("StageSelectScene", StageSelectScene);

// Level scenes
game.scene.add("VillageFestivalLevel1Scene", VillageFestivalLevel1Scene);
game.scene.add("TempleCourtYardLevel2Scene", TempleCourtYardLevel2Scene);
game.scene.add("RoyalPalaceLevel3Scene", RoyalPalaceLevel3Scene);
game.scene.add("MountainFortLevel4Scene", MountainFortLevel4Scene);

// Boss scenes
game.scene.add("VillageBossScene", VillageBossScene);
game.scene.add("TempleBossScene", TempleBossScene);
game.scene.add("RoyalBossScene", RoyalBossScene);
game.scene.add("MountainBossScene", MountainBossScene);
game.scene.add("FactoryBossScene", FactoryBossScene);

// UI-related scenes
game.scene.add("UIScene", UIScene);
game.scene.add("VictoryUIScene", VictoryUIScene);
game.scene.add("BossVictoryUIScene", BossVictoryUIScene);
game.scene.add("GameCompleteUIScene", GameCompleteUIScene);
game.scene.add("GameOverUIScene", GameOverUIScene);
game.scene.add("PauseUIScene", PauseUIScene);
