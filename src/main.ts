import Phaser from 'phaser';
import BootScene from './scenes/BootScene';
import MainMenuScene from './scenes/MainMenuScene';
import CharacterSetupScene from './scenes/CharacterSetupScene';
import TownHubScene from './scenes/TownHubScene';
import TownProperScene from './scenes/TownProperScene';
import PlayerHomeScene from './scenes/PlayerHomeScene';
import MineScene from './scenes/MineScene';
import GardenScene from './scenes/GardenScene';
import LibraryScene from './scenes/LibraryScene';
import FishingDockScene from './scenes/FishingDockScene';
import ForestScene from './scenes/ForestScene';
import StudioScene from './scenes/StudioScene';
import DialogueScene from './scenes/DialogueScene';
import CraftingScene from './scenes/CraftingScene';
import GiftingScene from './scenes/GiftingScene';
import InventoryScene from './scenes/InventoryScene';
import MuseumScene from './scenes/MuseumScene';
import DigSiteScene from './scenes/DigSiteScene';
import TownRuinsScene from './scenes/TownRuinsScene';
import OldLibraryBasementScene from './scenes/OldLibraryBasementScene';
import ForestShrineScene from './scenes/ForestShrineScene';
import MineDepthsScene from './scenes/MineDepthsScene';
import UnderwaterTempleScene from './scenes/UnderwaterTempleScene';
import SacredGroveScene from './scenes/SacredGroveScene';
import StatsScene from './scenes/StatsScene';
import PauseScene from './scenes/PauseScene';
import { MobileLifecycleManager } from './systems/MobileLifecycleManager';
import { SaveSystem } from './systems/SaveSystem';

/**
 * Main entry point for Cozy Town Life Sim
 * Initializes the Phaser game instance with configuration
 */

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#2c2416',
  
  // Responsive game scaling - supports portrait and landscape orientations
  // FIT mode maintains aspect ratio while filling available space
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720,
    min: {
      width: 640,
      height: 360,
    },
    max: {
      width: 1920,
      height: 1080,
    },
    expandParent: true,
  },

  // Physics (if needed for mini-games)
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0, x: 0 },
      debug: import.meta.env.DEV,
    },
  },

  // Input configuration for mobile
  input: {
    activePointers: 3, // Support multi-touch
  },

  // Scene list - will be populated as scenes are implemented
  scene: [BootScene, MainMenuScene, CharacterSetupScene, TownHubScene, TownProperScene, PlayerHomeScene, MineScene, GardenScene, LibraryScene, FishingDockScene, ForestScene, StudioScene, DialogueScene, CraftingScene, GiftingScene, InventoryScene, MuseumScene, DigSiteScene, TownRuinsScene, OldLibraryBasementScene, ForestShrineScene, MineDepthsScene, UnderwaterTempleScene, SacredGroveScene, StatsScene, PauseScene],

  // Performance settings
  render: {
    pixelArt: false,
    antialias: true,
    antialiasGL: true,
    mipmapFilter: 'LINEAR',
  },

  // Audio settings
  audio: {
    disableWebAudio: false,
  },

  // Disable default context menu on right-click
  disableContextMenu: true,
};

// Initialize the game
window.addEventListener('load', () => {
  const game = new Phaser.Game(config);

  // Hide loading indicator
  const loadingElement = document.getElementById('loading');
  if (loadingElement) {
    loadingElement.classList.add('hidden');
  }

  // Log game info in development
  if (import.meta.env.DEV) {
    console.log('Cozy Town Life Sim - Development Build');
    console.log('Phaser Version:', Phaser.VERSION);
    console.log('Game Config:', config);
  }

  // Emit orientation-change event so scenes can adapt their UI layouts
  game.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
    const width = gameSize.width;
    const height = gameSize.height;
    const isPortrait = height > width;
    game.events.emit('orientation-change', { width, height, isPortrait });

    if (import.meta.env.DEV) {
      console.log(`Resize: ${width}x${height} (${isPortrait ? 'portrait' : 'landscape'})`);
    }
  });

  // Handle window visibility changes for auto-save
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Trigger auto-save when app goes to background
      game.events.emit('game-background');
    } else {
      // Resume when app comes back to foreground
      game.events.emit('game-foreground');
    }
  });

  // Initialize MobileLifecycleManager for native pause/resume + auto-save
  // Requirements 16.4 & 16.5: Handle lifecycle events and save within 2 seconds
  const lifecycleSaveSystem = new SaveSystem();
  const lifecycleManager = new MobileLifecycleManager({
    game,
    saveSystem: lifecycleSaveSystem,
    getSaveData: () => {
      // Retrieve the latest save data from LocalStorage so we persist the most
      // up-to-date state. Individual scenes queue saves via SaveSystem; here we
      // just ensure the last-known state is flushed to storage on background.
      const raw = localStorage.getItem('gameState');
      if (raw) {
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
      return null;
    },
    onResume: () => {
      if (import.meta.env.DEV) {
        console.log('[Main] Game resumed from background');
      }
    },
  });

  // Prevent accidental zoom on mobile
  document.addEventListener('gesturestart', (e) => {
    e.preventDefault();
  });

  // Make game instance globally available for debugging
  if (import.meta.env.DEV) {
    (window as any).game = game;
    (window as any).lifecycleManager = lifecycleManager;
  }
});
