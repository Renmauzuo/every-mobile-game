/**
 * StatSystem - Manages player stats and temporary consumable effects
 * 
 * Requirements covered:
 * - 12.1: Maintain Player_Stats (strength, intelligence, speed, luck, charisma)
 * - 12.2: Player_Stats affect Mini_Game performance
 * - 12.3: Player completes Quest -> improve relevant Player_Stats
 * - 12.4: Player uses crafted Tool or Food -> improve relevant Player_Stats
 * 
 * Architecture: Core Systems Layer
 */

import { PlayerStats, DEFAULT_STATS } from '../types';

/**
 * Represents a temporary stat boost from a consumable
 */
interface TempBoost {
  stat: keyof PlayerStats;
  amount: number;
  sessionsRemaining: number;
}

/**
 * StatSystem manages all player stat operations including:
 * - Base stat tracking and modification
 * - Temporary consumable boosts with session-based duration
 * - Stat bounds enforcement [0, 100]
 * - Stat queries with active boost calculations
 */
export class StatSystem {
  private baseStats: PlayerStats;
  private activeBoosts: TempBoost[] = [];

  /**
   * Initialize StatSystem with default stats or loaded stats
   * Requirement 12.1: Maintain Player_Stats
   * 
   * @param initialStats - Initial stat values (defaults to DEFAULT_STATS)
   */
  constructor(initialStats: PlayerStats = { ...DEFAULT_STATS }) {
    this.baseStats = { ...initialStats };
    this.activeBoosts = [];
  }

  /**
   * Get current stats including all active temporary boosts
   * Requirement 12.2: Player_Stats affect Mini_Game performance
   * 
   * @returns PlayerStats with base stats + active boost amounts
   */
  getStats(): PlayerStats {
    // Start with base stats
    const stats: PlayerStats = { ...this.baseStats };

    // Apply all active temporary boosts
    for (const boost of this.activeBoosts) {
      stats[boost.stat] = Math.min(100, stats[boost.stat] + boost.amount);
    }

    return stats;
  }

  /**
   * Get base stats without temporary boosts
   * Useful for save/load operations
   * 
   * @returns Base PlayerStats without consumable effects
   */
  getBaseStats(): PlayerStats {
    return { ...this.baseStats };
  }

  /**
   * Increase a stat permanently (from quests or tools)
   * Requirement 12.3: Quest completion improves relevant Player_Stats
   * Requirement 12.4: Using crafted Tool or Food improves relevant Player_Stats
   * 
   * @param stat - Which stat to increase
   * @param amount - Amount to increase by
   */
  increaseStat(stat: keyof PlayerStats, amount: number): void {
    if (amount < 0) {
      throw new Error('Use decreaseStat() for negative amounts');
    }

    // Increase base stat with bounds checking [0, 100]
    this.baseStats[stat] = Math.min(100, this.baseStats[stat] + amount);
    
    if (__DEV__) console.log(`[StatSystem] ${stat} increased by ${amount} to ${this.baseStats[stat]}`);
  }

  /**
   * Decrease a stat permanently (rare, for special mechanics)
   * 
   * @param stat - Which stat to decrease
   * @param amount - Amount to decrease by
   */
  decreaseStat(stat: keyof PlayerStats, amount: number): void {
    if (amount < 0) {
      throw new Error('Amount must be positive');
    }

    // Decrease base stat with bounds checking [0, 100]
    this.baseStats[stat] = Math.max(0, this.baseStats[stat] - amount);
    
    if (__DEV__) console.log(`[StatSystem] ${stat} decreased by ${amount} to ${this.baseStats[stat]}`);
  }

  /**
   * Set a stat to a specific value
   * Useful for loading saved stats or testing
   * 
   * @param stat - Which stat to set
   * @param value - Value to set (will be clamped to [0, 100])
   */
  setStat(stat: keyof PlayerStats, value: number): void {
    // Clamp to valid range [0, 100]
    this.baseStats[stat] = Math.max(0, Math.min(100, value));
    
    if (__DEV__) console.log(`[StatSystem] ${stat} set to ${this.baseStats[stat]}`);
  }

  /**
   * Apply a temporary stat boost from a consumable
   * Requirement 12.4: Using crafted Food improves relevant Player_Stats (temporary)
   * 
   * @param stat - Which stat to boost
   * @param amount - Amount to boost by
   * @param duration - Number of mini-game sessions the boost lasts
   */
  applyTempBoost(stat: keyof PlayerStats, amount: number, duration: number): void {
    if (amount <= 0) {
      throw new Error('Boost amount must be positive');
    }

    if (duration <= 0) {
      throw new Error('Duration must be positive');
    }

    // Add new temporary boost
    this.activeBoosts.push({
      stat,
      amount,
      sessionsRemaining: duration,
    });

    if (__DEV__) console.log(`[StatSystem] Temporary boost applied: +${amount} ${stat} for ${duration} sessions`);
  }

  /**
   * Decrement session counters for all active boosts
   * Called after each mini-game session completes
   * Removes boosts that have expired
   * 
   * @returns Array of stat names whose boosts expired this session
   */
  decrementBoostSessions(): string[] {
    const expiredStats: string[] = [];

    // Decrement all boost counters
    for (const boost of this.activeBoosts) {
      boost.sessionsRemaining--;
    }

    // Remove expired boosts and track which stats were affected
    this.activeBoosts = this.activeBoosts.filter(boost => {
      if (boost.sessionsRemaining <= 0) {
        expiredStats.push(boost.stat);
        if (__DEV__) console.log(`[StatSystem] Temporary boost expired: ${boost.stat}`);
        return false;
      }
      return true;
    });

    return expiredStats;
  }

  /**
   * Get all active temporary boosts
   * Useful for displaying to player or saving state
   * 
   * @returns Array of active TempBoost objects
   */
  getActiveBoosts(): Array<{ stat: keyof PlayerStats; amount: number; sessionsRemaining: number }> {
    return this.activeBoosts.map(boost => ({ ...boost }));
  }

  /**
   * Clear all active temporary boosts
   * Useful for loading saved state or resetting
   */
  clearAllBoosts(): void {
    const count = this.activeBoosts.length;
    this.activeBoosts = [];
    
    if (count > 0) {
      if (__DEV__) console.log(`[StatSystem] Cleared ${count} active boost(s)`);
    }
  }

  /**
   * Load active boosts from save data
   * 
   * @param boosts - Array of boost data from save file
   */
  loadBoosts(boosts: Array<{ stat: keyof PlayerStats; amount: number; sessionsRemaining: number }>): void {
    this.activeBoosts = boosts.map(b => ({ ...b }));
    if (__DEV__) console.log(`[StatSystem] Loaded ${boosts.length} active boost(s)`);
  }

  /**
   * Reset all stats to default values
   * Useful for testing or new game creation
   */
  resetToDefaults(): void {
    this.baseStats = { ...DEFAULT_STATS };
    this.activeBoosts = [];
    if (__DEV__) console.log('[StatSystem] Stats reset to defaults');
  }

  /**
   * Get a specific stat value (including boosts)
   * 
   * @param stat - Which stat to get
   * @returns Current value of the stat including active boosts
   */
  getStat(stat: keyof PlayerStats): number {
    const stats = this.getStats();
    return stats[stat];
  }

  /**
   * Get total boost amount currently applied to a stat
   * 
   * @param stat - Which stat to check
   * @returns Total boost amount from all active consumables
   */
  getTotalBoostForStat(stat: keyof PlayerStats): number {
    return this.activeBoosts
      .filter(boost => boost.stat === stat)
      .reduce((sum, boost) => sum + boost.amount, 0);
  }
}
