import Phaser from 'phaser';
import BootScene from './scenes/BootScene';
import MainMenuScene from './scenes/MainMenuScene';
import TownHubScene from './scenes/TownHubScene';
import MineScene from './scenes/MineScene';
import GardenScene from './scenes/GardenScene';
import LibraryScene from './scenes/LibraryScene';
import FishingDockScene from './scenes/FishingDockScene';
import ForestScene from './scenes/ForestScene';
import StudioScene from './scenes/StudioScene';

/**
 * Main entry point for Cozy Town Life Sim
 * Initializes the Phaser game instance with configuration
 */

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#2c2416',
  
  // Game dimensions - will be adjusted for mobile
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
  scene: [BootScene, MainMenuScene, TownHubScene, MineScene, GardenScene, LibraryScene, FishingDockScene, ForestScene, StudioScene],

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

  // Prevent accidental zoom on mobile
  document.addEventListener('gesturestart', (e) => {
    e.preventDefault();
  });

  // Make game instance globally available for debugging
  if (import.meta.env.DEV) {
    (window as any).game = game;
  }
});
