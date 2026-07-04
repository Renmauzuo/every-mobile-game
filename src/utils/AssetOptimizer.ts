/**
 * AssetOptimizer - Asset loading optimization utility
 * Task 28.1: Optimize asset loading and performance
 *
 * Provides:
 * - Texture atlas definitions for sprite sheets (grouping related sprites)
 * - Lazy-loading helpers for scenes not immediately needed
 * - Asset priority classification (critical vs deferred)
 * - Memory usage estimation helpers
 *
 * Optimization Strategy:
 * 1. Critical assets (BootScene, MainMenu) are loaded eagerly during boot
 * 2. Scene-specific assets are lazy-loaded when the player navigates to that scene
 * 3. Related sprites are grouped into texture atlases to reduce draw calls
 * 4. Assets are unloaded when scenes are destroyed (via scene sleep/wake pattern)
 */

/** Priority levels for asset loading */
export enum AssetPriority {
  /** Loaded during boot - required for initial game experience */
  CRITICAL = 'critical',
  /** Loaded after boot completes but before player interacts */
  HIGH = 'high',
  /** Loaded on-demand when scene is accessed */
  NORMAL = 'normal',
  /** Loaded in background during idle time */
  LOW = 'low',
}

/** Defines a texture atlas grouping related sprites */
export interface TextureAtlasDefinition {
  /** Unique key for the atlas */
  key: string;
  /** Description of what this atlas contains */
  description: string;
  /** List of frame keys within the atlas */
  frames: string[];
  /** Estimated size in KB */
  estimatedSizeKB: number;
  /** Loading priority */
  priority: AssetPriority;
  /** Which scene(s) use this atlas */
  scenes: string[];
}

/** Defines an asset that can be lazy-loaded */
export interface LazyAssetDefinition {
  /** Asset key for Phaser's cache */
  key: string;
  /** Type of asset */
  type: 'image' | 'atlas' | 'audio' | 'json' | 'spritesheet';
  /** Loading priority */
  priority: AssetPriority;
  /** Scene that requires this asset */
  scene: string;
  /** Estimated memory footprint in KB */
  estimatedSizeKB: number;
}

/** Status of a lazy-loaded asset */
export enum AssetLoadStatus {
  NOT_LOADED = 'not_loaded',
  LOADING = 'loading',
  LOADED = 'loaded',
  FAILED = 'failed',
}

/** Tracks loading state for lazy assets */
export interface AssetLoadState {
  key: string;
  status: AssetLoadStatus;
  loadedAt?: number;
  sizeKB: number;
}

/**
 * Texture atlas definitions for the game.
 * Groups related sprites to reduce draw calls and improve GPU batching.
 */
export const TEXTURE_ATLASES: TextureAtlasDefinition[] = [
  {
    key: 'atlas-ui',
    description: 'UI elements: buttons, panels, dialog boxes',
    frames: ['ui-button', 'ui-panel', 'ui-dialog-box'],
    estimatedSizeKB: 128,
    priority: AssetPriority.CRITICAL,
    scenes: ['BootScene', 'MainMenuScene', 'TownHubScene'],
  },
  {
    key: 'atlas-icons',
    description: 'Resource and item icons',
    frames: [
      'icon-copper', 'icon-iron', 'icon-gold', 'icon-gem',
      'icon-carrot', 'icon-tomato', 'icon-book', 'icon-fish', 'icon-mushroom',
    ],
    estimatedSizeKB: 64,
    priority: AssetPriority.HIGH,
    scenes: ['InventoryScene', 'CraftingScene', 'GiftingScene'],
  },
  {
    key: 'atlas-mine',
    description: 'Mining mini-game tiles and effects',
    frames: ['tile-ore', 'tile-gem', 'tile-copper', 'tile-iron', 'tile-silver', 'tile-gold'],
    estimatedSizeKB: 96,
    priority: AssetPriority.NORMAL,
    scenes: ['MineScene'],
  },
  {
    key: 'atlas-garden',
    description: 'Garden plots, plants at various growth stages',
    frames: ['garden-plot', 'plant-seed', 'plant-sprout', 'plant-growing', 'plant-mature'],
    estimatedSizeKB: 96,
    priority: AssetPriority.NORMAL,
    scenes: ['GardenScene'],
  },
  {
    key: 'atlas-npcs',
    description: 'NPC character sprites and portraits',
    frames: [
      'npc-blacksmith', 'npc-gardener', 'npc-librarian',
      'npc-fisher', 'npc-forager', 'npc-artist', 'portrait-placeholder',
    ],
    estimatedSizeKB: 256,
    priority: AssetPriority.HIGH,
    scenes: ['DialogueScene', 'TownHubScene'],
  },
  {
    key: 'atlas-fishing',
    description: 'Fishing dock elements: water, fish, rod',
    frames: ['water-tile', 'fish-shadow', 'fishing-rod', 'timing-indicator'],
    estimatedSizeKB: 64,
    priority: AssetPriority.NORMAL,
    scenes: ['FishingDockScene'],
  },
  {
    key: 'atlas-forest',
    description: 'Forest memory cards and backgrounds',
    frames: ['card-back', 'card-front', 'forest-bg'],
    estimatedSizeKB: 80,
    priority: AssetPriority.NORMAL,
    scenes: ['ForestScene'],
  },
  {
    key: 'atlas-studio',
    description: 'Studio pattern puzzle shapes and palette',
    frames: ['shape-circle', 'shape-square', 'shape-triangle', 'shape-star', 'canvas-grid'],
    estimatedSizeKB: 48,
    priority: AssetPriority.NORMAL,
    scenes: ['StudioScene'],
  },
];

/**
 * Scene-to-asset mapping for lazy loading.
 * Lists which assets each scene requires so they can be loaded on demand.
 */
export const SCENE_ASSETS: Record<string, LazyAssetDefinition[]> = {
  MineScene: [
    { key: 'atlas-mine', type: 'atlas', priority: AssetPriority.NORMAL, scene: 'MineScene', estimatedSizeKB: 96 },
  ],
  GardenScene: [
    { key: 'atlas-garden', type: 'atlas', priority: AssetPriority.NORMAL, scene: 'GardenScene', estimatedSizeKB: 96 },
  ],
  LibraryScene: [
    { key: 'library-words', type: 'json', priority: AssetPriority.NORMAL, scene: 'LibraryScene', estimatedSizeKB: 200 },
  ],
  FishingDockScene: [
    { key: 'atlas-fishing', type: 'atlas', priority: AssetPriority.NORMAL, scene: 'FishingDockScene', estimatedSizeKB: 64 },
  ],
  ForestScene: [
    { key: 'atlas-forest', type: 'atlas', priority: AssetPriority.NORMAL, scene: 'ForestScene', estimatedSizeKB: 80 },
  ],
  StudioScene: [
    { key: 'atlas-studio', type: 'atlas', priority: AssetPriority.NORMAL, scene: 'StudioScene', estimatedSizeKB: 48 },
  ],
  DialogueScene: [
    { key: 'atlas-npcs', type: 'atlas', priority: AssetPriority.HIGH, scene: 'DialogueScene', estimatedSizeKB: 256 },
  ],
  DigSiteScene: [
    { key: 'dig-tiles', type: 'spritesheet', priority: AssetPriority.NORMAL, scene: 'DigSiteScene', estimatedSizeKB: 128 },
  ],
};

/**
 * AssetOptimizer manages lazy-loading of game assets and tracks memory usage.
 *
 * Usage:
 *   const optimizer = new AssetOptimizer();
 *   // Before transitioning to a scene:
 *   const assetsNeeded = optimizer.getAssetsForScene('MineScene');
 *   // Load them, then mark loaded:
 *   optimizer.markAssetLoaded('atlas-mine', 96);
 *   // Check memory budget:
 *   const withinBudget = optimizer.isWithinMemoryBudget();
 */
export class AssetOptimizer {
  /** Maximum memory budget in KB (200MB target for mobile) */
  private static readonly MAX_MEMORY_KB = 200 * 1024;

  /** Current loading state of all tracked assets */
  private assetStates: Map<string, AssetLoadState> = new Map();

  /** Total estimated memory used by loaded assets in KB */
  private totalMemoryUsedKB = 0;

  /**
   * Get the list of assets required for a given scene.
   * Returns only assets that are NOT already loaded.
   */
  getAssetsForScene(sceneKey: string): LazyAssetDefinition[] {
    const sceneDefs = SCENE_ASSETS[sceneKey] || [];
    return sceneDefs.filter((def) => {
      const state = this.assetStates.get(def.key);
      return !state || state.status === AssetLoadStatus.NOT_LOADED || state.status === AssetLoadStatus.FAILED;
    });
  }

  /**
   * Get all critical assets that should be loaded during boot.
   */
  getCriticalAssets(): TextureAtlasDefinition[] {
    return TEXTURE_ATLASES.filter((atlas) => atlas.priority === AssetPriority.CRITICAL);
  }

  /**
   * Get high-priority assets to load after boot but before gameplay.
   */
  getHighPriorityAssets(): TextureAtlasDefinition[] {
    return TEXTURE_ATLASES.filter((atlas) => atlas.priority === AssetPriority.HIGH);
  }

  /**
   * Mark an asset as loaded and track its memory contribution.
   */
  markAssetLoaded(key: string, sizeKB: number): void {
    const existingState = this.assetStates.get(key);
    if (existingState && existingState.status === AssetLoadStatus.LOADED) {
      return; // Already loaded, don't double-count
    }

    this.assetStates.set(key, {
      key,
      status: AssetLoadStatus.LOADED,
      loadedAt: Date.now(),
      sizeKB,
    });
    this.totalMemoryUsedKB += sizeKB;
  }

  /**
   * Mark an asset as currently loading.
   */
  markAssetLoading(key: string, sizeKB: number): void {
    this.assetStates.set(key, {
      key,
      status: AssetLoadStatus.LOADING,
      sizeKB,
    });
  }

  /**
   * Mark an asset as failed to load.
   */
  markAssetFailed(key: string): void {
    const existing = this.assetStates.get(key);
    this.assetStates.set(key, {
      key,
      status: AssetLoadStatus.FAILED,
      sizeKB: existing?.sizeKB ?? 0,
    });
  }

  /**
   * Unload an asset and reclaim its memory budget.
   */
  unloadAsset(key: string): void {
    const state = this.assetStates.get(key);
    if (state && state.status === AssetLoadStatus.LOADED) {
      this.totalMemoryUsedKB -= state.sizeKB;
      this.assetStates.set(key, {
        key,
        status: AssetLoadStatus.NOT_LOADED,
        sizeKB: state.sizeKB,
      });
    }
  }

  /**
   * Check if the total loaded assets are within the memory budget.
   */
  isWithinMemoryBudget(): boolean {
    return this.totalMemoryUsedKB <= AssetOptimizer.MAX_MEMORY_KB;
  }

  /**
   * Get current estimated memory usage in KB.
   */
  getMemoryUsageKB(): number {
    return this.totalMemoryUsedKB;
  }

  /**
   * Get the maximum memory budget in KB.
   */
  getMemoryBudgetKB(): number {
    return AssetOptimizer.MAX_MEMORY_KB;
  }

  /**
   * Get loading status of a specific asset.
   */
  getAssetStatus(key: string): AssetLoadStatus {
    return this.assetStates.get(key)?.status ?? AssetLoadStatus.NOT_LOADED;
  }

  /**
   * Get a summary of all tracked asset states.
   */
  getLoadingSummary(): { loaded: number; loading: number; notLoaded: number; failed: number } {
    let loaded = 0;
    let loading = 0;
    let notLoaded = 0;
    let failed = 0;

    for (const state of this.assetStates.values()) {
      switch (state.status) {
        case AssetLoadStatus.LOADED: loaded++; break;
        case AssetLoadStatus.LOADING: loading++; break;
        case AssetLoadStatus.NOT_LOADED: notLoaded++; break;
        case AssetLoadStatus.FAILED: failed++; break;
      }
    }

    return { loaded, loading, notLoaded, failed };
  }

  /**
   * Get texture atlas definition by key.
   */
  getAtlasDefinition(key: string): TextureAtlasDefinition | undefined {
    return TEXTURE_ATLASES.find((atlas) => atlas.key === key);
  }

  /**
   * Suggest assets to unload based on least-recently-loaded and not in active scenes.
   * Useful when memory budget is tight.
   */
  suggestUnloadCandidates(activeScenes: string[]): string[] {
    const candidates: { key: string; loadedAt: number }[] = [];

    for (const state of this.assetStates.values()) {
      if (state.status !== AssetLoadStatus.LOADED || !state.loadedAt) continue;

      // Check if the asset is used by any active scene
      const usedByActive = Object.entries(SCENE_ASSETS).some(
        ([scene, assets]) =>
          activeScenes.includes(scene) && assets.some((a) => a.key === state.key)
      );

      if (!usedByActive) {
        candidates.push({ key: state.key, loadedAt: state.loadedAt });
      }
    }

    // Sort by oldest loaded first
    candidates.sort((a, b) => a.loadedAt - b.loadedAt);
    return candidates.map((c) => c.key);
  }
}
