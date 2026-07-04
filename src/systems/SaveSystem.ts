/**
 * SaveSystem - Manages game state persistence to LocalStorage
 * 
 * Requirements covered:
 * - 17.1: Persist Save_State data to local storage
 * - 17.2: Include Player_Stats, Relationship_Meters, inventory, quest progress, equipped tools
 * - 17.3: Auto-save on significant game state changes (< 5 seconds)
 * - 17.4: Load most recent Save_State on game launch
 * - 17.5: Handle corrupted save data with user notification
 * - 17.6: Version Save_State format for future migrations
 * - 17.7: Round-trip preservation property (serialize → deserialize → serialize = equivalent)
 * 
 * Architecture: Data Management Layer
 */

import { SaveData, DEFAULT_STATS, DEFAULT_AUDIO_SETTINGS } from '../types';

/**
 * Current save format version
 * Increment this when making breaking changes to SaveData structure
 */
const CURRENT_SAVE_VERSION = '1.0.0';

/**
 * LocalStorage keys
 */
const SAVE_KEY = 'gameState';
const BACKUP_KEY = 'gameState_backup';

/**
 * SaveSystem manages all game state persistence operations
 * Uses LocalStorage with JSON serialization/deserialization
 * Implements versioning, backup, and corruption recovery
 */
export class SaveSystem {
  private autoSaveTimer: number | null = null;
  private pendingSave: SaveData | null = null;
  private notificationCallback: ((message: string) => void) | null = null;

  /**
   * Register a callback for displaying user notifications
   * Used for corruption warnings and save failures
   */
  setNotificationCallback(callback: (message: string) => void): void {
    this.notificationCallback = callback;
  }

  /**
   * Show a notification to the user
   * @param message - Message to display
   */
  private showNotification(message: string): void {
    if (this.notificationCallback) {
      this.notificationCallback(message);
    } else {
      console.warn('SaveSystem notification:', message);
    }
  }

  /**
   * Save game state to LocalStorage
   * Requirement 17.1: Persist Save_State data to local storage
   * Requirement 17.3: Update Save_State within 5 seconds of changes
   * 
   * @param data - Game state to save
   * @returns Promise that resolves when save is complete
   */
  async save(data: SaveData): Promise<void> {
    try {
      // Ensure version is set
      data.version = CURRENT_SAVE_VERSION;
      data.timestamp = Date.now();

      // Backup current save before overwriting (Requirement 17.5)
      const currentSave = localStorage.getItem(SAVE_KEY);
      if (currentSave) {
        try {
          // Verify current save is valid before backing it up
          const parsed = JSON.parse(currentSave);
          if (this.validate(parsed)) {
            localStorage.setItem(BACKUP_KEY, currentSave);
          }
        } catch {
          // Current save is corrupted, don't back it up
        }
      }

      // Serialize and write new save
      const json = JSON.stringify(data);
      localStorage.setItem(SAVE_KEY, json);

      if (__DEV__) console.log(`[SaveSystem] Game saved successfully at ${new Date(data.timestamp).toLocaleTimeString()}`);
    } catch (error) {
      console.error('[SaveSystem] Save failed:', error);
      throw new Error(`Failed to save game: ${error}`);
    }
  }

  /**
   * Load game state from LocalStorage
   * Requirement 17.4: Load most recent Save_State on game launch
   * Requirement 17.5: Handle corrupted save data
   * Requirement 17.6: Version Save_State format
   * 
   * @returns Promise resolving to SaveData or null if no valid save exists
   */
  async load(): Promise<SaveData | null> {
    try {
      // Attempt to load primary save
      const json = localStorage.getItem(SAVE_KEY);
      if (!json) {
        if (__DEV__) console.log('[SaveSystem] No save data found');
        return null;
      }

      // Parse JSON
      let data: any;
      try {
        data = JSON.parse(json);
      } catch (parseError) {
        console.error('[SaveSystem] JSON parse failed:', parseError);
        return await this.handleCorruption();
      }

      // Validate save data structure
      if (!this.validate(data)) {
        console.error('[SaveSystem] Save data validation failed');
        return await this.handleCorruption();
      }

      // Check version and migrate if necessary
      if (data.version !== CURRENT_SAVE_VERSION) {
        if (__DEV__) console.log(`[SaveSystem] Migrating save from version ${data.version} to ${CURRENT_SAVE_VERSION}`);
        data = await this.migrateToLatest(data);
      }

      if (__DEV__) console.log(`[SaveSystem] Game loaded successfully from ${new Date(data.timestamp).toLocaleTimeString()}`);
      return data;

    } catch (error) {
      console.error('[SaveSystem] Load failed:', error);
      return await this.handleCorruption();
    }
  }

  /**
   * Validate save data structure
   * Requirement 17.5: Detect corrupted save data
   * 
   * @param data - Data to validate
   * @returns true if data is valid SaveData
   */
  private validate(data: any): boolean {
    // Check required fields exist
    if (!data || typeof data !== 'object') {
      return false;
    }

    // Version must be present and string
    if (!data.version || typeof data.version !== 'string') {
      return false;
    }

    // Timestamp must be present and number
    if (!data.timestamp || typeof data.timestamp !== 'number') {
      return false;
    }

    // Player stats must exist and be valid
    if (!data.stats || typeof data.stats !== 'object') {
      return false;
    }

    const stats = data.stats;
    if (
      typeof stats.strength !== 'number' ||
      typeof stats.intelligence !== 'number' ||
      typeof stats.speed !== 'number' ||
      typeof stats.luck !== 'number' ||
      typeof stats.charisma !== 'number'
    ) {
      return false;
    }

    // Inventory must exist
    if (!data.inventory || !data.inventory.items) {
      return false;
    }

    // NPCs must be array
    if (!Array.isArray(data.npcs)) {
      return false;
    }

    // Quests must be array
    if (!Array.isArray(data.quests)) {
      return false;
    }

    // Equipped tools must be object
    if (!data.equippedTools || typeof data.equippedTools !== 'object') {
      return false;
    }

    // All validations passed
    return true;
  }

  /**
   * Handle corrupted save data by attempting backup recovery
   * Requirement 17.5: Handle corrupted save data with user notification
   * 
   * @returns Promise resolving to backup SaveData or null if no recovery possible
   */
  private async handleCorruption(): Promise<SaveData | null> {
    console.warn('[SaveSystem] Primary save corrupted, attempting backup recovery');

    // Try backup save
    const backup = localStorage.getItem(BACKUP_KEY);
    if (backup) {
      try {
        const data = JSON.parse(backup);
        if (this.validate(data)) {
          // Backup is valid, restore it as primary
          localStorage.setItem(SAVE_KEY, backup);
          this.showNotification('Primary save corrupted. Loaded backup from previous session.');
          if (__DEV__) console.log('[SaveSystem] Successfully recovered from backup');
          return data;
        }
      } catch (backupError) {
        console.error('[SaveSystem] Backup save also corrupted:', backupError);
      }
    }

    // No recovery possible
    this.showNotification('Save data corrupted. Starting fresh game. We apologize for the inconvenience.');
    console.error('[SaveSystem] No valid save data found, starting fresh');
    
    // Clear corrupted saves
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(BACKUP_KEY);
    
    return null;
  }

  /**
   * Migrate save data from older version to current version
   * Requirement 17.6: Version Save_State format for future migrations
   * 
   * @param data - Save data from older version
   * @returns Migrated SaveData compatible with current version
   */
  private async migrateToLatest(data: any): Promise<SaveData> {
    // Currently only one version exists (1.0.0)
    // Future migrations will be implemented here as version numbers increase
    
    // Example migration structure for future versions:
    // if (data.version === '1.0.0') {
    //   data = this.migrateFrom1_0_0(data);
    // }
    // if (data.version === '1.1.0') {
    //   data = this.migrateFrom1_1_0(data);
    // }

    // Ensure colorblindMode exists (added in accessibility update)
    if (!data.colorblindMode) {
      data.colorblindMode = 'off';
    }

    // Update version to current
    data.version = CURRENT_SAVE_VERSION;
    
    return data;
  }

  /**
   * Create a new default save data
   * Used when starting a new game
   * 
   * @param playerName - Player's chosen name
   * @param genderPreference - Player's gender preference
   * @returns New SaveData with default values
   */
  createNewSave(playerName: string, genderPreference: 'men' | 'women' | 'everyone'): SaveData {
    return {
      version: CURRENT_SAVE_VERSION,
      timestamp: Date.now(),
      playerName,
      genderPreference,
      playTime: 0,
      stats: { ...DEFAULT_STATS },
      colorblindMode: 'off',
      audioSettings: { ...DEFAULT_AUDIO_SETTINGS },
      inventory: {
        items: [], // Empty inventory
      },
      npcs: [], // Will be populated by NPCManager
      quests: [], // Will be populated by QuestSystem
      artifacts: [],
      collections: [],
      seeds: [],
      equippedTools: {},
      activeConsumables: [],
      gameFlags: {},
      giftFatigue: {},
      tutorialCompleted: false,
      lastDailyReset: Date.now(),
      // Relationship system data
      relationshipPoints: [],
      romanceMilestones: [],
      partnerId: null,
      dailyGiftCounts: [],
      // Location unlock tracking (mine always starts unlocked)
      unlockedLocations: ['mine'],
      // Diminishing returns data
      diminishingReturns: {
        playCountsByLocation: [],
        lastResetTimestamp: Date.now(),
      },
    };
  }

  /**
   * Start auto-save timer
   * Requirement 17.3: Update Save_State within 5 seconds of changes
   * 
   * @param intervalMs - Auto-save interval in milliseconds (default: 2000ms = 2 seconds)
   */
  startAutoSave(intervalMs: number = 2000): void {
    if (this.autoSaveTimer !== null) {
      this.stopAutoSave();
    }

    this.autoSaveTimer = window.setInterval(() => {
      if (this.pendingSave) {
        this.save(this.pendingSave).catch(error => {
          console.error('[SaveSystem] Auto-save failed:', error);
        });
        this.pendingSave = null;
      }
    }, intervalMs);

    if (__DEV__) console.log(`[SaveSystem] Auto-save started (interval: ${intervalMs}ms)`);
  }

  /**
   * Stop auto-save timer
   */
  stopAutoSave(): void {
    if (this.autoSaveTimer !== null) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
      if (__DEV__) console.log('[SaveSystem] Auto-save stopped');
    }
  }

  /**
   * Queue a save for the next auto-save interval
   * Requirement 17.3: Auto-save on game state changes (< 2 second target)
   * 
   * This method is non-blocking and defers the actual save operation
   * to the auto-save timer, preventing frequent saves from blocking gameplay
   * 
   * @param data - Game state to save
   */
  queueSave(data: SaveData): void {
    this.pendingSave = data;
  }

  /**
   * Immediately save and flush any pending saves
   * Used when the game is closing or backgrounding
   * 
   * @param data - Game state to save
   * @returns Promise that resolves when save is complete
   */
  async saveImmediately(data: SaveData): Promise<void> {
    this.pendingSave = null; // Clear any queued save
    return this.save(data);
  }

  /**
   * Delete all save data (for testing or starting completely fresh)
   */
  deleteSave(): void {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(BACKUP_KEY);
    if (__DEV__) console.log('[SaveSystem] Save data deleted');
  }

  /**
   * Check if a save exists
   * @returns true if save data exists in LocalStorage
   */
  hasSave(): boolean {
    return localStorage.getItem(SAVE_KEY) !== null;
  }

  /**
   * Export save data as JSON string
   * Useful for manual backups or cloud sync
   * 
   * @returns JSON string of current save data, or null if no save exists
   */
  async exportSave(): Promise<string | null> {
    const data = await this.load();
    if (!data) {
      return null;
    }
    return JSON.stringify(data, null, 2);
  }

  /**
   * Import save data from JSON string
   * Useful for restoring manual backups or cloud sync
   * 
   * @param json - JSON string containing SaveData
   * @returns true if import successful, false otherwise
   */
  async importSave(json: string): Promise<boolean> {
    try {
      const data = JSON.parse(json);
      if (!this.validate(data)) {
        this.showNotification('Invalid save data format');
        return false;
      }

      await this.save(data);
      this.showNotification('Save data imported successfully');
      return true;
    } catch (error) {
      console.error('[SaveSystem] Import failed:', error);
      this.showNotification('Failed to import save data');
      return false;
    }
  }
}
