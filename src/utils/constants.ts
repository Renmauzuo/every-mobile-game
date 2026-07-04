/**
 * Game-wide constants for Cozy Town Life Sim
 */

// ============================================================================
// Scene Keys
// ============================================================================

export const SCENE_KEYS = {
  // Core
  BOOT: 'BootScene',
  MAIN_MENU: 'MainMenuScene',
  TOWN_HUB: 'TownHubScene',
  TOWN_PROPER: 'TownProperScene',
  PLAYER_HOME: 'PlayerHomeScene',
  MUSEUM: 'MuseumScene',

  // Resource Locations
  MINE: 'MineScene',
  GARDEN: 'GardenScene',
  LIBRARY: 'LibraryScene',
  FISHING_DOCK: 'FishingDockScene',
  FOREST: 'ForestScene',
  STUDIO: 'StudioScene',

  // Dig Sites
  TOWN_RUINS: 'TownRuinsScene',
  OLD_LIBRARY_BASEMENT: 'OldLibraryBasementScene',
  FOREST_SHRINE: 'ForestShrineScene',
  MINE_DEPTHS: 'MineDepthsScene',
  UNDERWATER_TEMPLE: 'UnderwaterTempleScene',
  SACRED_GROVE: 'SacredGroveScene',

  // UI Overlays
  DIALOGUE: 'DialogueScene',
  GIFTING: 'GiftingScene',
  CRAFTING: 'CraftingScene',
  INVENTORY: 'InventoryScene',
  STATS: 'StatsScene',
  PAUSE: 'PauseScene',
} as const;

// ============================================================================
// Game Configuration
// ============================================================================

export const GAME_CONFIG = {
  VERSION: '1.0.0',
  TARGET_FPS: 60,
  AUTO_SAVE_INTERVAL: 30, // seconds
  MAX_SAVE_SLOTS: 3,
  SAVE_DATA_VERSION: '1.0',
} as const;

// ============================================================================
// Player Stats
// ============================================================================

export const STAT_CONFIG = {
  MIN_VALUE: 0,
  MAX_VALUE: 100,
  DEFAULT_VALUE: 20,
  TARGET_ENDGAME: 70,
  PERFECT_VALUE: 100,
} as const;

// ============================================================================
// Relationship System
// ============================================================================

export const RELATIONSHIP_CONFIG = {
  MENTOR_MAX_LEVEL: 6,
  ROMANCE_MAX_LEVEL: 9,
  POINTS_PER_GIFT: 5,
  POINTS_PER_QUEST: 10,
  POINTS_PER_DIALOGUE: 2,
} as const;

export const RELATIONSHIP_TIERS = [
  { level: 0, name: 'Stranger', threshold: 0 },
  { level: 1, name: 'Acquaintance', threshold: 10 },
  { level: 2, name: 'Friend', threshold: 25 },
  { level: 3, name: 'Close Friend', threshold: 45 },
  { level: 4, name: 'Best Friend', threshold: 65 },
  { level: 5, name: 'Respected Elder', threshold: 85 },
  { level: 6, name: 'Crush', threshold: 90 }, // Romance only
  { level: 7, name: 'Dating', threshold: 95 }, // Romance only
  { level: 8, name: 'Partner', threshold: 100 }, // Romance only
] as const;

// ============================================================================
// Color Palette
// ============================================================================

export const COLORS = {
  // Primary palette
  BACKGROUND: 0x2c2416,
  PRIMARY: 0x8B7355,
  SECONDARY: 0x4a3f2f,
  ACCENT: 0xf4e4c1,
  
  // UI colors
  TEXT_PRIMARY: 0xf4e4c1,
  TEXT_SECONDARY: 0xc4b59d,
  TEXT_DISABLED: 0x7d6f5d,
  
  // Status colors
  SUCCESS: 0x6aa84f,
  WARNING: 0xf1c232,
  ERROR: 0xcc4125,
  INFO: 0x6d9eeb,
  
  // Rarity colors
  COMMON: 0xaaaaaa,
  UNCOMMON: 0x6aa84f,
  RARE: 0x6d9eeb,
  LEGENDARY: 0xf1c232,
  
  // Stat colors
  STRENGTH: 0xe06666,
  INTELLIGENCE: 0x9fc5e8,
  SPEED: 0xffd966,
  LUCK: 0xd5a6bd,
  CHARISMA: 0x93c47d,
} as const;

// ============================================================================
// Z-Index Layers
// ============================================================================

export const Z_LAYERS = {
  BACKGROUND: 0,
  GROUND: 10,
  OBJECTS: 20,
  CHARACTERS: 30,
  PARTICLES: 40,
  UI_BACKGROUND: 50,
  UI_ELEMENTS: 60,
  UI_TEXT: 70,
  TOOLTIPS: 80,
  MODALS: 90,
  DEBUG: 100,
} as const;

// ============================================================================
// Asset Paths
// ============================================================================

export const ASSET_PATHS = {
  IMAGES: 'assets/images',
  SPRITES: 'assets/sprites',
  AUDIO: 'assets/audio',
  DATA: 'assets/data',
  FONTS: 'assets/fonts',
} as const;

// ============================================================================
// Performance Targets
// ============================================================================

export const PERFORMANCE_CONFIG = {
  TARGET_FRAME_TIME: 16.67, // 60fps
  MAX_MEMORY_MB: 200,
  MAX_SAVE_TIME_MS: 2000,
} as const;

// ============================================================================
// Input Configuration
// ============================================================================

export const INPUT_CONFIG = {
  DOUBLE_TAP_DELAY: 300, // ms
  LONG_PRESS_DURATION: 500, // ms
  SWIPE_THRESHOLD: 50, // pixels
  SWIPE_MAX_TIME: 300, // ms
} as const;
