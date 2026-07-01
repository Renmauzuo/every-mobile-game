/**
 * DiminishingReturnsTracker
 * 
 * Task 8.1: Implement DiminishingReturnsTracker
 * 
 * Tracks play counts per location per day and calculates drop rate modifiers
 * based on relationship levels with Mentor NPCs.
 * 
 * Requirements:
 * - 8.1: Track the number of plays at each Location per day
 * - 8.2: 100% Drop_Rate within Normal_Play limit
 * - 8.3: 50% Drop_Rate when exceeds Normal_Play limit
 * - 8.4: 25% Drop_Rate when significantly exceeds Normal_Play limit
 * - 8.5: Daily reset restores full Normal_Play count
 * - 8.6: Initial Normal_Play count is 5 plays per Location for Stranger relationship level
 */

export class DiminishingReturnsTracker {
  // Track play count per location for the current day
  private playCountsByLocation: Map<string, number> = new Map();
  
  // Timestamp of last daily reset (in milliseconds)
  private lastResetTimestamp: number = Date.now();

  /**
   * Record a play session at a specific location
   * Increments the counter for that location for the current day
   * 
   * Requirement 8.1: Track the number of plays at each Location per day
   * 
   * @param locationId - The location identifier (e.g., 'mine', 'garden', 'library')
   */
  recordPlay(locationId: string): void {
    const currentCount = this.playCountsByLocation.get(locationId) || 0;
    this.playCountsByLocation.set(locationId, currentCount + 1);
  }

  /**
   * Get the current play count for a location
   * 
   * @param locationId - The location identifier
   * @returns The number of plays at this location today
   */
  getPlayCount(locationId: string): number {
    return this.playCountsByLocation.get(locationId) || 0;
  }

  /**
   * Calculate the drop rate modifier based on play count and relationship level
   * 
   * Requirements:
   * - 8.2: 100% when playCount ≤ normalPlayLimit
   * - 8.3: 50% when playCount > normalPlayLimit and ≤ 2×limit
   * - 8.4: 25% when playCount > 2×limit
   * 
   * The normalPlayLimit is based on Mentor NPC relationship level:
   * - Base: 5 plays (Stranger, level 0)
   * - +2 per level increase (with variations based on design doc)
   * 
   * From design document (task 3.4 reference):
   * Level 0: 5, Level 1: 7, Level 2: 7, Level 3: 9, Level 4: 9, Level 5: 12, Level 6: 15
   * 
   * @param locationId - The location identifier
   * @param npcRelationshipLevel - The Mentor NPC's relationship level (0-6)
   * @returns Drop rate modifier as a percentage (100, 50, or 25)
   */
  getDropRateModifier(locationId: string, npcRelationshipLevel: number): number {
    const playCount = this.getPlayCount(locationId);
    const normalPlayLimit = this.calculateNormalPlayLimit(npcRelationshipLevel);
    
    // Requirement 8.2: 100% Drop_Rate within Normal_Play limit
    if (playCount <= normalPlayLimit) {
      return 100;
    }
    
    // Requirement 8.3: 50% Drop_Rate when exceeds Normal_Play limit
    if (playCount <= normalPlayLimit * 2) {
      return 50;
    }
    
    // Requirement 8.4: 25% Drop_Rate when significantly exceeds Normal_Play limit
    return 25;
  }

  /**
   * Calculate the normal play limit based on NPC relationship level
   * 
   * Based on design document relationship benefits table:
   * - Level 0 (Stranger): 5 plays
   * - Level 1: 7 plays (+2)
   * - Level 2 (Friend): 7 plays (no change)
   * - Level 3: 9 plays (+2)
   * - Level 4 (Close Friend): 9 plays (no change)
   * - Level 5: 12 plays (+3)
   * - Level 6 (Respected Elder): 15 plays (+3)
   * 
   * Requirement 8.6: Initial Normal_Play count is 5 for Stranger relationship level
   * 
   * @param npcRelationshipLevel - The Mentor NPC's relationship level (0-6)
   * @returns The normal play limit for this relationship level
   */
  private calculateNormalPlayLimit(npcRelationshipLevel: number): number {
    const normalPlayByLevel: Record<number, number> = {
      0: 5,   // Stranger - Requirement 8.6
      1: 7,   // Level 1: +2
      2: 7,   // Friend: no change
      3: 9,   // Level 3: +2
      4: 9,   // Close Friend: no change
      5: 12,  // Level 5: +3
      6: 15,  // Respected Elder: +3
    };
    
    return normalPlayByLevel[npcRelationshipLevel] || 5; // Default to 5 if level not found
  }

  /**
   * Reset all play counters for a new day
   * 
   * Requirement 8.5: Daily reset restores full Normal_Play count for all Locations
   * 
   * This should be called at the start of each in-game day
   */
  dailyReset(): void {
    this.playCountsByLocation.clear();
    this.lastResetTimestamp = Date.now();
  }

  /**
   * Get the timestamp of the last daily reset
   * Useful for save/load functionality
   * 
   * @returns Timestamp in milliseconds
   */
  getLastResetTimestamp(): number {
    return this.lastResetTimestamp;
  }

  /**
   * Export tracker data for saving
   * 
   * @returns Serializable object containing tracker state
   */
  exportData(): {
    playCountsByLocation: [string, number][];
    lastResetTimestamp: number;
  } {
    return {
      playCountsByLocation: Array.from(this.playCountsByLocation.entries()),
      lastResetTimestamp: this.lastResetTimestamp,
    };
  }

  /**
   * Import tracker data from saved game
   * 
   * @param data - Saved tracker state
   */
  importData(data: {
    playCountsByLocation: [string, number][];
    lastResetTimestamp: number;
  }): void {
    this.playCountsByLocation = new Map(data.playCountsByLocation);
    this.lastResetTimestamp = data.lastResetTimestamp;
  }

  /**
   * Reset tracker to initial state
   * Useful for testing or starting a new game
   */
  reset(): void {
    this.playCountsByLocation.clear();
    this.lastResetTimestamp = Date.now();
  }
}
