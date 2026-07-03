/**
 * LocationUnlockSystem - Manages location unlock progression
 * 
 * Requirements covered:
 * - 19.2: Location unlocking progression
 * - 20.14: Progressive location unlocks through tutorial
 * - 31.2: Display locked locations with unlock requirements
 * 
 * Locations unlock based on quest completions and relationship levels:
 * - Mine: Always unlocked (tutorial starts here)
 * - Garden: Unlocks after completing first mine session (tutorial_tool_trouble)
 * - Library: Unlocks after tutorial_getting_started quest
 * - Fishing Dock: Unlocks after tutorial_getting_started quest
 * - Forest: Unlocks after tutorial chain completion
 * - Studio: Unlocks after tutorial chain completion
 */

import type { SaveData } from '../types';
import { getUnlockedLocations } from '../data/quests/tutorialQuests';

/**
 * Location unlock requirement descriptor
 * Used for displaying lock reasons to the player
 */
export interface LocationUnlockRequirement {
  locationId: string;
  description: string;
  questId?: string;
  relationshipNpcId?: string;
  relationshipLevel?: number;
}

/**
 * Map of location IDs to their scene keys
 */
const LOCATION_ID_TO_SCENE: Record<string, string> = {
  'mine': 'MineScene',
  'garden': 'GardenScene',
  'library': 'LibraryScene',
  'fishing_dock': 'FishingDockScene',
  'forest': 'ForestScene',
  'studio': 'StudioScene',
};

/**
 * Map of scene keys to location IDs
 */
const SCENE_TO_LOCATION_ID: Record<string, string> = {
  'MineScene': 'mine',
  'GardenScene': 'garden',
  'LibraryScene': 'library',
  'FishingDockScene': 'fishing_dock',
  'ForestScene': 'forest',
  'StudioScene': 'studio',
};

/**
 * Human-readable unlock requirement descriptions for each location
 */
const UNLOCK_REQUIREMENTS: Record<string, LocationUnlockRequirement> = {
  'mine': {
    locationId: 'mine',
    description: 'Always available',
  },
  'garden': {
    locationId: 'garden',
    description: 'Complete "Tool Trouble" quest for Bjorn',
    questId: 'tutorial_tool_trouble',
  },
  'library': {
    locationId: 'library',
    description: 'Complete "Getting Started" quest for Rosemary',
    questId: 'tutorial_getting_started',
  },
  'fishing_dock': {
    locationId: 'fishing_dock',
    description: 'Complete "Getting Started" quest for Rosemary',
    questId: 'tutorial_getting_started',
  },
  'forest': {
    locationId: 'forest',
    description: 'Complete all tutorial quests',
    questId: 'tutorial_meet_neighbors',
  },
  'studio': {
    locationId: 'studio',
    description: 'Complete all tutorial quests',
    questId: 'tutorial_meet_neighbors',
  },
};

export class LocationUnlockSystem {
  /**
   * Get all unlocked location IDs based on save data.
   * Combines persisted unlocked locations with dynamically computed unlocks
   * from quest completions.
   * 
   * @param saveData - Current save data
   * @returns Array of unlocked location IDs
   */
  static getUnlockedLocationIds(saveData: SaveData | undefined): string[] {
    if (!saveData) {
      // No save data means new game - only mine is unlocked
      return ['mine'];
    }

    // Start with persisted unlocked locations
    const unlocked = new Set<string>(saveData.unlockedLocations || ['mine']);

    // Also check quest completions dynamically (in case save data is stale)
    const completedQuests = saveData.quests
      ?.filter(q => q.status === 'completed')
      .map(q => q.id) ?? [];

    const questUnlocks = getUnlockedLocations(completedQuests);
    questUnlocks.forEach(loc => unlocked.add(loc));

    return Array.from(unlocked);
  }

  /**
   * Check if a specific location is unlocked
   * 
   * @param locationId - Location ID to check (e.g., 'mine', 'garden')
   * @param saveData - Current save data
   * @returns true if location is unlocked
   */
  static isLocationUnlocked(locationId: string, saveData: SaveData | undefined): boolean {
    const unlockedLocations = this.getUnlockedLocationIds(saveData);
    return unlockedLocations.includes(locationId);
  }

  /**
   * Check if a location is unlocked by its scene key
   * 
   * @param sceneKey - Scene key (e.g., 'MineScene', 'GardenScene')
   * @param saveData - Current save data
   * @returns true if location is unlocked
   */
  static isSceneUnlocked(sceneKey: string, saveData: SaveData | undefined): boolean {
    const locationId = SCENE_TO_LOCATION_ID[sceneKey];
    if (!locationId) return true; // Unknown scenes are accessible by default
    return this.isLocationUnlocked(locationId, saveData);
  }

  /**
   * Get the unlock requirement description for a locked location
   * 
   * @param locationId - Location ID to get requirements for
   * @returns Human-readable requirement string, or null if always unlocked
   */
  static getUnlockRequirement(locationId: string): LocationUnlockRequirement | null {
    const req = UNLOCK_REQUIREMENTS[locationId];
    if (!req || locationId === 'mine') return null;
    return req;
  }

  /**
   * Get the unlock requirement description for a scene key
   * 
   * @param sceneKey - Scene key to get requirements for
   * @returns Human-readable requirement string, or null if always unlocked
   */
  static getUnlockRequirementForScene(sceneKey: string): LocationUnlockRequirement | null {
    const locationId = SCENE_TO_LOCATION_ID[sceneKey];
    if (!locationId) return null;
    return this.getUnlockRequirement(locationId);
  }

  /**
   * Convert a scene key to a location ID
   */
  static sceneKeyToLocationId(sceneKey: string): string | undefined {
    return SCENE_TO_LOCATION_ID[sceneKey];
  }

  /**
   * Convert a location ID to a scene key
   */
  static locationIdToSceneKey(locationId: string): string | undefined {
    return LOCATION_ID_TO_SCENE[locationId];
  }

  /**
   * Unlock a location and persist it to save data.
   * Returns the updated unlockedLocations array.
   * 
   * @param locationId - Location ID to unlock
   * @param saveData - Save data to update
   * @returns Updated array of unlocked locations
   */
  static unlockLocation(locationId: string, saveData: SaveData): string[] {
    if (!saveData.unlockedLocations) {
      saveData.unlockedLocations = ['mine'];
    }
    if (!saveData.unlockedLocations.includes(locationId)) {
      saveData.unlockedLocations.push(locationId);
    }
    return saveData.unlockedLocations;
  }

  /**
   * Sync unlocked locations based on current quest completions.
   * Call this after quest completions to ensure save data reflects
   * all earned unlocks.
   * 
   * @param saveData - Save data to sync
   * @returns Updated save data with synced unlocked locations
   */
  static syncUnlockedLocations(saveData: SaveData): SaveData {
    const allUnlocked = this.getUnlockedLocationIds(saveData);
    saveData.unlockedLocations = allUnlocked;
    return saveData;
  }
}
