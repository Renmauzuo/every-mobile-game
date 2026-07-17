/**
 * SceneTransitionManager - Handles scene transitions with fade animations and data passing
 * 
 * Task 19.3: Implement location-to-mini-game scene transitions
 * 
 * Responsibilities:
 * - Smooth fade in/out transitions between scenes
 * - Pass player stats, equipped tools, and diminishing returns state to mini-game scenes
 * - Record plays in DiminishingReturnsTracker when entering a mini-game
 * - Handle return-to-hub flow after mini-game session completion
 * - Save game state after each mini-game session completes
 * 
 * Requirements:
 * - 1.4: Launching associated mini-game when visiting a location
 * - 1.5: Launching archaeology puzzle when visiting a dig site
 * - 18.1: Provide Player_Stats, equipped Tools, and Drop_Rate modifiers to mini-games
 * - 18.2: Mini-game launch with proper context
 */

import Phaser from 'phaser';
import { GameEventBus } from './GameEventBus';
import type { PlayerStats, SaveData } from '../types';
import { DiminishingReturnsTracker } from './DiminishingReturnsTracker';
import { SaveSystem } from './SaveSystem';
import { SCENE_KEYS } from '../utils/constants';

/**
 * Data passed to mini-game scenes when transitioning from the hub
 */
export interface MiniGameInitData {
  playerStats: PlayerStats;
  equippedToolId?: string;
  equippedTools: Record<string, string>;
  diminishingReturnsModifier: number;
  locationId: string;
  saveData?: SaveData;
}

/**
 * Data returned from mini-game scenes when session completes
 */
export interface MiniGameResultData {
  locationId: string;
  score: number;
  rewards: { resourceId: string; quantity: number }[];
  sessionDuration: number;
}

/** Transition configuration */
const FADE_DURATION = 400; // ms for fade in/out

/**
 * Maps scene keys to location IDs used in diminishing returns tracker
 */
const SCENE_TO_LOCATION_MAP: Record<string, string> = {
  [SCENE_KEYS.MINE]: 'mine',
  [SCENE_KEYS.GARDEN]: 'garden',
  [SCENE_KEYS.LIBRARY]: 'library',
  [SCENE_KEYS.FISHING_DOCK]: 'fishing_dock',
  [SCENE_KEYS.FOREST]: 'forest',
  [SCENE_KEYS.STUDIO]: 'studio',
};

/**
 * Set of scene keys that are resource-gathering mini-game locations
 */
const MINI_GAME_SCENES: Set<string> = new Set([
  SCENE_KEYS.MINE,
  SCENE_KEYS.GARDEN,
  SCENE_KEYS.LIBRARY,
  SCENE_KEYS.FISHING_DOCK,
  SCENE_KEYS.FOREST,
  SCENE_KEYS.STUDIO,
]);

/**
 * SceneTransitionManager provides smooth scene transitions between the TownHub
 * and mini-game scenes with proper data context passing.
 */
export class SceneTransitionManager {
  private scene: Phaser.Scene;
  private diminishingReturnsTracker: DiminishingReturnsTracker;
  private saveSystem: SaveSystem;
  private isTransitioning: boolean = false;

  constructor(
    scene: Phaser.Scene,
    diminishingReturnsTracker: DiminishingReturnsTracker,
    saveSystem: SaveSystem
  ) {
    this.scene = scene;
    this.diminishingReturnsTracker = diminishingReturnsTracker;
    this.saveSystem = saveSystem;
  }

  /**
   * Check if a scene key corresponds to a mini-game location
   */
  isMiniGameScene(sceneKey: string): boolean {
    return MINI_GAME_SCENES.has(sceneKey);
  }

  /**
   * Get the location ID for a given scene key
   */
  getLocationId(sceneKey: string): string {
    return SCENE_TO_LOCATION_MAP[sceneKey] || sceneKey.toLowerCase().replace('scene', '');
  }

  /**
   * Get the NPC relationship level for a location from save data
   */
  getNpcRelationshipLevel(saveData: SaveData | undefined, locationId: string): number {
    if (!saveData?.npcs) return 0;
    
    // Map location IDs to NPC IDs
    const locationToNpc: Record<string, string> = {
      'mine': 'bjorn',
      'garden': 'rosemary',
      'library': 'aldous',
      'fishing_dock': 'marina',
      'forest': 'finn',
      'studio': 'celeste',
    };
    
    const npcId = locationToNpc[locationId];
    if (!npcId) return 0;
    
    const npc = saveData.npcs.find(n => n.id === npcId);
    return npc?.relationshipLevel ?? 0;
  }

  /**
   * Transition from TownHub to a mini-game scene with fade animation
   * 
   * - Records play in DiminishingReturnsTracker
   * - Passes player stats, equipped tool, and drop rate modifier
   * - Applies fade out/in animation
   * 
   * @param targetScene - The scene key to transition to
   * @param saveData - Current save data for extracting player context
   */
  transitionToMiniGame(targetScene: string, saveData?: SaveData, extraData?: Record<string, unknown>): void {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    const locationId = this.getLocationId(targetScene);
    const npcLevel = this.getNpcRelationshipLevel(saveData, locationId);

    // Record play in DiminishingReturnsTracker (Requirement 8.1)
    this.diminishingReturnsTracker.recordPlay(locationId);

    // Get diminishing returns modifier for this session
    const diminishingReturnsModifier = this.diminishingReturnsTracker.getDropRateModifier(
      locationId,
      npcLevel
    );

    // Build mini-game init data
    const playerStats = this.getPlayerStats(saveData);
    const equippedTools = saveData?.equippedTools || {};
    const equippedToolId = equippedTools[locationId];

    const initData: MiniGameInitData = {
      playerStats,
      equippedToolId,
      equippedTools,
      diminishingReturnsModifier,
      locationId,
      saveData,
    };

    if (__DEV__) {
      console.log(`[SceneTransition] Transitioning to ${targetScene}`, {
        locationId,
        npcLevel,
        diminishingReturnsModifier,
        equippedToolId,
        playerStats,
      });
    }

    // Update diminishing returns in save data before transitioning
    if (saveData) {
      saveData.diminishingReturns = this.diminishingReturnsTracker.exportData();
    }

    // Perform fade-out transition, then start the target scene
    this.fadeOut(() => {
      this.scene.scene.start(targetScene, { ...initData, ...extraData });
      this.isTransitioning = false;

      // Emit location visited event for quest tracking
      GameEventBus.emit('location.visited', { locationId, sceneKey: targetScene });
    });
  }

  /**
   * Transition to a non-mini-game scene (buildings, menus, etc.)
   * These don't record diminishing returns but still use fade transitions
   * 
   * @param targetScene - The scene key to transition to
   * @param data - Any data to pass to the target scene
   */
  transitionToScene(targetScene: string, data?: Record<string, any>): void {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    if (__DEV__) {
      console.log(`[SceneTransition] Transitioning to ${targetScene} (non-mini-game)`);
    }

    this.fadeOut(() => {
      this.scene.scene.start(targetScene, data || {});
      this.isTransitioning = false;

      // Emit location visited event for quest tracking
      const locationId = this.getLocationId(targetScene);
      GameEventBus.emit('location.visited', { locationId, sceneKey: targetScene });
    });
  }

  /**
   * Handle return to TownHub after a mini-game session completes.
   * Called by mini-game scenes when they finish.
   * 
   * - Saves game state
   * - Transitions back to TownHub with fade animation
   * 
   * @param resultData - The results from the mini-game session
   * @param saveData - Updated save data to persist
   */
  async handleReturnToHub(resultData: MiniGameResultData, saveData: SaveData): Promise<void> {
    if (__DEV__) {
      console.log('[SceneTransition] Mini-game session complete, returning to hub', resultData);
    }

    // Save game state after mini-game session (Requirement 17.3)
    try {
      await this.saveSystem.save(saveData);
      if (__DEV__) console.log('[SceneTransition] Game state saved after mini-game session');
    } catch (error) {
      console.error('[SceneTransition] Failed to save after mini-game session:', error);
    }

    // Transition back to TownHub with updated save data
    this.fadeOut(() => {
      this.scene.scene.start(SCENE_KEYS.TOWN_HUB, { saveData });
      this.isTransitioning = false;
    });
  }

  /**
   * Perform a fade-out animation on the current scene camera
   * 
   * @param onComplete - Callback to execute when fade-out is complete
   */
  private fadeOut(onComplete: () => void): void {
    const camera = this.scene.cameras.main;
    
    camera.fadeOut(FADE_DURATION, 0, 0, 0);
    
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      onComplete();
    });
  }

  /**
   * Perform a fade-in animation on the current scene camera.
   * Called in the create() method of the target scene.
   * 
   * @param scene - The scene to fade in
   */
  static fadeIn(scene: Phaser.Scene): void {
    scene.cameras.main.fadeIn(FADE_DURATION, 0, 0, 0);
  }

  /**
   * Extract player stats from save data, with defaults
   */
  private getPlayerStats(saveData?: SaveData): PlayerStats {
    if (saveData?.stats) {
      return { ...saveData.stats };
    }
    return { strength: 10, intelligence: 10, speed: 10, luck: 10, charisma: 10 };
  }

  /**
   * Check if a transition is currently in progress
   */
  getIsTransitioning(): boolean {
    return this.isTransitioning;
  }
}
