/**
 * StatSystem - Manages player stats and temporary consumable effects
 * 
 * Requirements covered:
 * - 12.1: Maintain Player_Stats (strength, intelligence, speed, luck, charisma)
 * - 12.2: Player_Stats affect Mini_Game performance
 * - 12.3: Player completes Quest -> improve relevant Player_Stats
 * - 12.4: Player uses crafted Tool or Food -> improve relevant Player_Stats
 * - 13.1: Track equipped Tools for each Mini_Game type
 * - 13.2: Apply Tool performance bonuses during Mini_Game sessions
 * - 13.4: Better Tools improve Drop_Rate or performance
 * - 13.5: Tools have multiple quality tiers with increasing benefits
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
 * Valid location IDs for tool equipping
 */
export type ToolLocationId = 'mine' | 'garden' | 'fishing_dock' | 'library' | 'forest' | 'studio';

/**
 * Mapping of tool ID prefixes to their tier number
 * Tier determines stat bonus: Tier 1 = +5, Tier 2 = +10, Tier 3 = +15, Tier 4 = +20
 */
const TIER_NAMES = ['copper', 'iron', 'silver', 'gold'] as const;

/**
 * Stat bonuses per tool tier
 * Requirement 13.5: Tools have multiple quality tiers with increasing benefits
 */
const TIER_STAT_BONUS: Record<number, number> = {
  1: 5,
  2: 10,
  3: 15,
  4: 20,
};

/**
 * Mapping of location to the stat that its tool affects
 * Requirement 13.2: Apply Tool performance bonuses during Mini_Game sessions
 */
const LOCATION_TOOL_STAT: Record<ToolLocationId, keyof PlayerStats> = {
  mine: 'strength',
  garden: 'strength',
  fishing_dock: 'speed',
  library: 'intelligence',
  forest: 'strength',
  studio: 'intelligence',
};

/**
 * Mapping of location to expected tool type prefix in tool ID
 */
const LOCATION_TOOL_TYPE: Record<ToolLocationId, string> = {
  mine: 'pickaxe',
  garden: 'hoe',
  fishing_dock: 'fishing_rod',
  library: 'reading_glass',
  forest: 'foraging_basket',
  studio: 'brush_set',
};

/**
 * Extract tier number from a tool ID
 * Tool IDs follow the pattern: tool_{tierName}_{toolType}
 * Returns 0 if the tool ID format is unrecognized
 */
export function getToolTier(toolId: string): number {
  for (let i = 0; i < TIER_NAMES.length; i++) {
    if (toolId.includes(`_${TIER_NAMES[i]}_`)) {
      return i + 1;
    }
  }
  return 0;
}

/**
 * Get the stat bonus amount for a given tool tier
 */
export function getToolStatBonus(tier: number): number {
  return TIER_STAT_BONUS[tier] ?? 0;
}

/**
 * Get the stat affected by a tool at a given location
 */
export function getLocationToolStat(locationId: ToolLocationId): keyof PlayerStats {
  return LOCATION_TOOL_STAT[locationId];
}

/**
 * StatSystem manages all player stat operations including:
 * - Base stat tracking and modification
 * - Temporary consumable boosts with session-based duration
 * - Stat bounds enforcement [0, 100]
 * - Stat queries with active boost calculations
 * - Equipped tool tracking per location with stat bonus application
 */
export class StatSystem {
  private baseStats: PlayerStats;
  private activeBoosts: TempBoost[] = [];
  private equippedTools: Map<ToolLocationId, string> = new Map();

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
   * Get current stats including all active temporary boosts and equipped tool bonuses
   * Requirement 12.2: Player_Stats affect Mini_Game performance
   * Requirement 13.2: Apply Tool performance bonuses during Mini_Game sessions
   * 
   * @returns PlayerStats with base stats + active boost amounts + tool bonuses
   */
  getStats(): PlayerStats {
    // Start with base stats
    const stats: PlayerStats = { ...this.baseStats };

    // Apply all active temporary boosts
    for (const boost of this.activeBoosts) {
      stats[boost.stat] = Math.min(100, stats[boost.stat] + boost.amount);
    }

    // Apply equipped tool bonuses
    for (const [locationId, toolId] of this.equippedTools) {
      const tier = getToolTier(toolId);
      const bonus = getToolStatBonus(tier);
      const stat = LOCATION_TOOL_STAT[locationId];
      if (stat && bonus > 0) {
        stats[stat] = Math.min(100, stats[stat] + bonus);
      }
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

  // ============================================================================
  // Tool Equipping (Requirements 13.1, 13.2, 13.4, 13.5)
  // ============================================================================

  /**
   * Equip a tool to a specific location
   * Requirement 13.1: Track equipped Tools for each Mini_Game type
   * Requirement 13.4: Better Tools improve Drop_Rate or performance
   * Requirement 13.5: Tools have multiple quality tiers with increasing benefits
   * 
   * Only one tool per location can be equipped at a time.
   * Higher tier tools replace lower tier tools automatically.
   * Lower tier tools will NOT replace a currently equipped higher tier tool.
   * 
   * @param locationId - The location to equip the tool for
   * @param toolId - The tool ID to equip (e.g., 'tool_copper_pickaxe')
   * @returns true if tool was equipped, false if rejected (lower tier than current)
   */
  equipTool(locationId: ToolLocationId, toolId: string): boolean {
    // Validate that the location is recognized
    if (!LOCATION_TOOL_STAT[locationId]) {
      if (__DEV__) console.warn(`[StatSystem] Invalid location for tool equip: ${locationId}`);
      return false;
    }

    // Validate tool ID matches the expected tool type for this location
    const expectedToolType = LOCATION_TOOL_TYPE[locationId];
    if (!toolId.includes(expectedToolType)) {
      if (__DEV__) console.warn(`[StatSystem] Tool ${toolId} does not match location ${locationId} (expected ${expectedToolType})`);
      return false;
    }

    const newTier = getToolTier(toolId);
    if (newTier === 0) {
      if (__DEV__) console.warn(`[StatSystem] Unrecognized tool tier for: ${toolId}`);
      return false;
    }

    // Check if there's already a tool equipped at this location
    const currentToolId = this.equippedTools.get(locationId);
    if (currentToolId) {
      const currentTier = getToolTier(currentToolId);
      // Only replace if new tool is higher tier
      if (newTier <= currentTier) {
        if (__DEV__) console.log(`[StatSystem] Tool ${toolId} (tier ${newTier}) not equipped - current tool ${currentToolId} (tier ${currentTier}) is equal or better`);
        return false;
      }
    }

    // Equip the tool
    this.equippedTools.set(locationId, toolId);
    
    if (__DEV__) {
      const stat = LOCATION_TOOL_STAT[locationId];
      const bonus = getToolStatBonus(newTier);
      console.log(`[StatSystem] Equipped ${toolId} (tier ${newTier}) at ${locationId}: +${bonus} ${stat}`);
    }

    return true;
  }

  /**
   * Unequip a tool from a specific location
   * 
   * @param locationId - The location to unequip the tool from
   * @returns The unequipped tool ID, or undefined if no tool was equipped
   */
  unequipTool(locationId: ToolLocationId): string | undefined {
    const toolId = this.equippedTools.get(locationId);
    if (toolId) {
      this.equippedTools.delete(locationId);
      if (__DEV__) console.log(`[StatSystem] Unequipped ${toolId} from ${locationId}`);
    }
    return toolId;
  }

  /**
   * Get the currently equipped tool for a specific location
   * 
   * @param locationId - The location to check
   * @returns The equipped tool ID, or undefined if none equipped
   */
  getEquippedTool(locationId: ToolLocationId): string | undefined {
    return this.equippedTools.get(locationId);
  }

  /**
   * Get all equipped tools as a Record (for save data serialization)
   * Requirement 13.1: Track equipped Tools for each Mini_Game type
   * 
   * @returns Record mapping location IDs to equipped tool IDs
   */
  getEquippedTools(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [location, toolId] of this.equippedTools) {
      result[location] = toolId;
    }
    return result;
  }

  /**
   * Load equipped tools from save data
   * 
   * @param tools - Record mapping location IDs to tool IDs
   */
  loadEquippedTools(tools: Record<string, string>): void {
    this.equippedTools.clear();
    for (const [location, toolId] of Object.entries(tools)) {
      if (LOCATION_TOOL_STAT[location as ToolLocationId]) {
        this.equippedTools.set(location as ToolLocationId, toolId);
      }
    }
    if (__DEV__) console.log(`[StatSystem] Loaded ${this.equippedTools.size} equipped tool(s)`);
  }

  /**
   * Get the stat bonus applied by the tool equipped at a given location
   * Useful for UI display showing tool contribution
   * 
   * @param locationId - The location to check
   * @returns Object with stat name and bonus amount, or undefined if no tool
   */
  getToolBonusForLocation(locationId: ToolLocationId): { stat: keyof PlayerStats; amount: number } | undefined {
    const toolId = this.equippedTools.get(locationId);
    if (!toolId) return undefined;

    const tier = getToolTier(toolId);
    const bonus = getToolStatBonus(tier);
    const stat = LOCATION_TOOL_STAT[locationId];

    return { stat, amount: bonus };
  }

  /**
   * Reset all stats to default values
   * Useful for testing or new game creation
   */
  resetToDefaults(): void {
    this.baseStats = { ...DEFAULT_STATS };
    this.activeBoosts = [];
    this.equippedTools.clear();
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
