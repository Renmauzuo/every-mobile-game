/**
 * RelationshipSystem - Manages NPC relationship progression and romance mechanics
 * 
 * Requirements covered:
 * - 3.1: Provide Mentor_NPCs associated with locations
 * - 3.2: Provide Romance_NPCs connected thematically to locations
 * - 3.3: Track Relationship_Meter for Mentor_NPCs (levels 0-6)
 * - 3.4: Track Romance_Meter for Romance_NPCs (levels 0-10+)
 * - 3.5: Increase relationship meters on gifts based on preference and fatigue
 * - 3.6: Increase relationship meters on quest completion
 * - 6.1: Allow pursuing all Romance_NPCs simultaneously up to Romantic_Interest (6-8)
 * - 6.2: Romance progression requires BOTH points AND milestones
 * - 6.3-6.5: Unlock content at Friend (4), Close_Friend (5), Romantic_Interest (6-8)
 * - 6.6: Allow multiple Romance_NPCs at Romantic_Interest level
 * - 6.7: Lock other Romance_NPCs when one reaches Partner (9+)
 * - 6.8: Partner choice is optional
 * - 6.9: Locked Romance_NPCs maintain current benefits
 * - 6.10: Provide clear indication when choosing Partner
 * 
 * Architecture: Core Systems Layer
 */

import { MENTOR_LEVELS, ROMANCE_LEVELS, NPC } from '../types';

/**
 * Gift preference categories with base point values
 */
export type GiftPreference = 'loved' | 'liked' | 'neutral' | 'disliked';

/**
 * Base point values for each gift preference
 * Requirements 28.2: loved=20, liked=10, neutral=5, disliked=0
 */
export const GIFT_BASE_VALUES: Record<GiftPreference, number> = {
  loved: 20,
  liked: 10,
  neutral: 5,
  disliked: 0,
};

/**
 * Fatigue multipliers based on daily gift count
 * Requirements 28.8: 1st=1.0, 2nd=0.5, 3rd+=0.1
 */
export function getFatigueMultiplier(dailyGiftCount: number): number {
  if (dailyGiftCount === 0) return 1.0; // First gift
  if (dailyGiftCount === 1) return 0.5; // Second gift
  return 0.1; // Third+ gift
}

/**
 * Stores gift preferences for an NPC
 */
export interface NPCGiftPreferences {
  loved: string[];    // Item IDs
  liked: string[];    // Item IDs
  neutral: string[];  // Item IDs (default for unlisted items)
  disliked: string[]; // Item IDs
}

/**
 * Result of giving a gift
 */
export interface GiftResult {
  success: boolean;
  pointsAwarded: number;
  preference: GiftPreference;
  fatigueMultiplier: number;
  newPoints: number;
  newLevel: number;
  leveledUp: boolean;
}

/**
 * Romance milestone types required for progression
 */
export type MilestoneType = 'quest_completed' | 'special_item_given' | 'collection_completed' | 'event_viewed';

/**
 * Romance milestone data
 */
export interface RomanceMilestone {
  npcId: string;
  type: MilestoneType;
  identifier: string; // Quest ID, item ID, collection ID, or event ID
  completedAt: number; // Timestamp
}

/**
 * Partner lock status information
 */
export interface PartnerLockStatus {
  hasPartner: boolean;
  partnerId: string | null;
  partnerName: string | null;
  lockedNpcIds: string[];
  lockedNpcNames: string[];
}

/**
 * RelationshipSystem manages all NPC relationship tracking
 * Handles both Mentor NPCs (cap at level 6) and Romance NPCs (can reach 9+)
 * Implements milestone tracking and Partner lock system for Romance NPCs
 */
export class RelationshipSystem {
  private relationshipPoints: Map<string, number> = new Map();
  private romanceMilestones: Map<string, RomanceMilestone[]> = new Map();
  private partnerId: string | null = null;
  private dailyGiftCounts: Map<string, Map<string, number>> = new Map(); // npcId -> itemId -> count

  /**
   * Initialize relationship tracking for an NPC
   * @param npcId - NPC identifier
   * @param initialPoints - Starting points (default: 0)
   */
  initializeNPC(npcId: string, initialPoints: number = 0): void {
    if (!this.relationshipPoints.has(npcId)) {
      this.relationshipPoints.set(npcId, initialPoints);
      this.dailyGiftCounts.set(npcId, new Map());
      this.romanceMilestones.set(npcId, []);
    }
  }

  /**
   * Add relationship points to an NPC
   * Requirement 3.5, 3.6: Increase relationship meter on gifts and quests
   * 
   * @param npcId - NPC identifier
   * @param points - Points to add
   * @returns New total points for this NPC
   */
  addPoints(npcId: string, points: number): number {
    this.initializeNPC(npcId);
    
    const currentPoints = this.relationshipPoints.get(npcId) || 0;
    const newPoints = currentPoints + points;
    this.relationshipPoints.set(npcId, newPoints);
    
    console.log(`[RelationshipSystem] ${npcId} gained ${points} points (${currentPoints} → ${newPoints})`);
    return newPoints;
  }

  /**
   * Get current relationship points for an NPC
   * @param npcId - NPC identifier
   * @returns Current points
   */
  getPoints(npcId: string): number {
    return this.relationshipPoints.get(npcId) || 0;
  }

  /**
   * Get current relationship level for a Mentor NPC
   * Requirement 3.3: Track Relationship_Meter for Mentor_NPCs (levels 0-6)
   * 
   * @param npcId - Mentor NPC identifier
   * @returns Current level (0-6)
   */
  getMentorLevel(npcId: string): number {
    const points = this.getPoints(npcId);
    
    // Find the highest level the NPC has reached
    for (let i = MENTOR_LEVELS.length - 1; i >= 0; i--) {
      const level = MENTOR_LEVELS[i];
      if (level && points >= level.totalPointsFromStart) {
        return level.level;
      }
    }
    
    return 0; // Stranger
  }

  /**
   * Get current relationship level for a Romance NPC
   * Requirement 3.4: Track Romance_Meter for Romance_NPCs (levels 0-10+)
   * Requirement 6.7: Lock at current level when another NPC becomes Partner
   * 
   * @param npcId - Romance NPC identifier
   * @returns Current level (0-10+)
   */
  getRomanceLevel(npcId: string): number {
    const points = this.getPoints(npcId);
    
    // Find the highest level the NPC has reached
    for (let i = ROMANCE_LEVELS.length - 1; i >= 0; i--) {
      const level = ROMANCE_LEVELS[i];
      if (level && points >= level.totalPointsFromStart) {
        return level.level;
      }
    }
    
    return 0; // Stranger
  }

  /**
   * Get points needed to reach the next relationship level
   * @param npcId - NPC identifier
   * @param isRomance - Whether this is a Romance NPC
   * @returns Points needed for next level, or 0 if at cap
   */
  getPointsToNextLevel(npcId: string, isRomance: boolean): number {
    const currentPoints = this.getPoints(npcId);
    const levels = isRomance ? ROMANCE_LEVELS : MENTOR_LEVELS;
    
    // Find current level
    let currentLevel = 0;
    for (let i = levels.length - 1; i >= 0; i--) {
      const lvl = levels[i];
      if (lvl && currentPoints >= lvl.totalPointsFromStart) {
        currentLevel = i;
        break;
      }
    }
    
    // Check if at cap
    if (currentLevel >= levels.length - 1) {
      return 0; // Already at max level
    }
    
    // Calculate points needed
    const nextLevel = levels[currentLevel + 1];
    if (!nextLevel) return 0;
    return nextLevel.totalPointsFromStart - currentPoints;
  }

  /**
   * Add a romance milestone for an NPC
   * Requirement 6.2: Romance progression requires BOTH points AND milestones
   * 
   * @param npcId - Romance NPC identifier
   * @param type - Type of milestone
   * @param identifier - Quest ID, item ID, collection ID, or event ID
   */
  addRomanceMilestone(npcId: string, type: MilestoneType, identifier: string): void {
    this.initializeNPC(npcId);
    
    const milestones = this.romanceMilestones.get(npcId) || [];
    
    // Check if milestone already exists
    const exists = milestones.some(m => m.type === type && m.identifier === identifier);
    if (exists) {
      console.log(`[RelationshipSystem] Milestone already completed: ${npcId} - ${type} - ${identifier}`);
      return;
    }
    
    // Add new milestone
    milestones.push({
      npcId,
      type,
      identifier,
      completedAt: Date.now()
    });
    
    this.romanceMilestones.set(npcId, milestones);
    console.log(`[RelationshipSystem] Romance milestone added: ${npcId} - ${type} - ${identifier}`);
  }

  /**
   * Check if an NPC has completed a specific milestone
   * @param npcId - Romance NPC identifier
   * @param type - Type of milestone
   * @param identifier - Specific milestone identifier
   * @returns true if milestone completed
   */
  hasMilestone(npcId: string, type: MilestoneType, identifier: string): boolean {
    const milestones = this.romanceMilestones.get(npcId) || [];
    return milestones.some(m => m.type === type && m.identifier === identifier);
  }

  /**
   * Get all milestones for a Romance NPC
   * @param npcId - Romance NPC identifier
   * @returns Array of completed milestones
   */
  getMilestones(npcId: string): RomanceMilestone[] {
    return this.romanceMilestones.get(npcId) || [];
  }

  /**
   * Get count of milestones by type
   * @param npcId - Romance NPC identifier
   * @param type - Type of milestone
   * @returns Count of completed milestones of this type
   */
  getMilestoneCount(npcId: string, type: MilestoneType): number {
    const milestones = this.romanceMilestones.get(npcId) || [];
    return milestones.filter(m => m.type === type).length;
  }

  /**
   * Check if an NPC can advance to Romantic_Interest level (6-8)
   * Requirement 6.2: Requires BOTH points AND milestones
   * Requirement 6.5: Romantic_Interest unlocks when level 6-8 reached AND milestones complete
   * 
   * This checks if the NPC has sufficient points AND has completed required milestones
   * 
   * @param npcId - Romance NPC identifier
   * @returns true if NPC can advance to Romantic_Interest
   */
  canAdvanceToRomanticInterest(npcId: string): boolean {
    const level = this.getRomanceLevel(npcId);
    
    // Must have reached at least level 6 in points
    if (level < 6) {
      return false;
    }
    
    // Must have completed at least one quest milestone
    const questCount = this.getMilestoneCount(npcId, 'quest_completed');
    if (questCount < 1) {
      return false;
    }
    
    // Must have given at least one special item
    const itemCount = this.getMilestoneCount(npcId, 'special_item_given');
    if (itemCount < 1) {
      return false;
    }
    
    return true;
  }

  /**
   * Check if an NPC is locked due to Partner choice
   * Requirement 6.7: Lock other Romance_NPCs when one reaches Partner
   * 
   * @param npcId - Romance NPC identifier
   * @returns true if this NPC is locked
   */
  isRomanceLocked(npcId: string): boolean {
    // If no partner chosen, no one is locked
    if (!this.partnerId) {
      return false;
    }
    
    // The partner themselves is not locked
    if (npcId === this.partnerId) {
      return false;
    }
    
    // All other Romance NPCs are locked
    return true;
  }

  /**
   * Set an NPC as the player's Partner
   * Requirement 6.7: Lock other Romance_NPCs when one reaches Partner (9+)
   * Requirement 6.10: Provide clear indication that choosing Partner locks others
   * 
   * @param npcId - Romance NPC identifier to set as Partner
   * @returns true if successful, false if conditions not met
   */
  setPartner(npcId: string): boolean {
    // Check if already has a partner
    if (this.partnerId) {
      console.warn(`[RelationshipSystem] Cannot set partner: already has partner ${this.partnerId}`);
      return false;
    }
    
    // Check if NPC has reached level 9
    const level = this.getRomanceLevel(npcId);
    if (level < 9) {
      console.warn(`[RelationshipSystem] Cannot set partner: ${npcId} only at level ${level}, needs level 9`);
      return false;
    }
    
    // Check if milestone requirements are met
    if (!this.canAdvanceToRomanticInterest(npcId)) {
      console.warn(`[RelationshipSystem] Cannot set partner: ${npcId} missing required milestones`);
      return false;
    }
    
    // Set as partner
    this.partnerId = npcId;
    console.log(`[RelationshipSystem] ${npcId} is now the player's Partner. All other Romance NPCs are locked.`);
    return true;
  }

  /**
   * Get the current Partner ID
   * @returns Partner NPC ID or null if no partner chosen
   */
  getPartnerId(): string | null {
    return this.partnerId;
  }

  /**
   * Check if player has chosen a Partner
   * @returns true if player has a Partner
   */
  hasPartner(): boolean {
    return this.partnerId !== null;
  }

  /**
   * Get Partner lock status information
   * Requirement 6.7, 6.9: Track which NPCs are locked and maintain their benefits
   * 
   * @param allRomanceNpcs - Array of all Romance NPCs
   * @returns Partner lock status information
   */
  getPartnerLockStatus(allRomanceNpcs: NPC[]): PartnerLockStatus {
    const status: PartnerLockStatus = {
      hasPartner: this.hasPartner(),
      partnerId: this.partnerId,
      partnerName: null,
      lockedNpcIds: [],
      lockedNpcNames: []
    };
    
    if (!this.partnerId) {
      return status;
    }
    
    // Find partner name
    const partner = allRomanceNpcs.find(npc => npc.id === this.partnerId);
    if (partner) {
      status.partnerName = partner.name;
    }
    
    // Identify locked NPCs
    for (const npc of allRomanceNpcs) {
      if (npc.id !== this.partnerId && npc.isRomanceable) {
        status.lockedNpcIds.push(npc.id);
        status.lockedNpcNames.push(npc.name);
      }
    }
    
    return status;
  }

  /**
   * Record a gift given to an NPC today
   * Used for gift fatigue tracking
   * 
   * @param npcId - NPC identifier
   * @param itemId - Item identifier
   */
  recordGift(npcId: string, itemId: string): void {
    this.initializeNPC(npcId);
    
    const npcGifts = this.dailyGiftCounts.get(npcId)!;
    const currentCount = npcGifts.get(itemId) || 0;
    npcGifts.set(itemId, currentCount + 1);
  }

  /**
   * Get gift count for today
   * Used for calculating gift fatigue
   * 
   * @param npcId - NPC identifier
   * @param itemId - Item identifier
   * @returns Number of times this item was gifted today
   */
  getGiftCount(npcId: string, itemId: string): number {
    const npcGifts = this.dailyGiftCounts.get(npcId);
    if (!npcGifts) {
      return 0;
    }
    return npcGifts.get(itemId) || 0;
  }

  /**
   * Calculate gift fatigue multiplier
   * Requirement 3.5: Gift points affected by fatigue
   * 
   * 1st gift: 1.0x (100%)
   * 2nd gift: 0.5x (50%)
   * 3rd+ gifts: 0.1x (10%)
   * 
   * @param npcId - NPC identifier
   * @param itemId - Item identifier
   * @returns Fatigue multiplier (1.0, 0.5, or 0.1)
   */
  getGiftFatigueMultiplier(npcId: string, itemId: string): number {
    const count = this.getGiftCount(npcId, itemId);
    
    if (count === 0) {
      return 1.0; // First gift, full points
    } else if (count === 1) {
      return 0.5; // Second gift, 50% points
    } else {
      return 0.1; // Third+ gift, 10% points
    }
  }

  /**
   * Reset daily gift counts
   * Should be called during daily reset
   */
  resetDailyGifts(): void {
    for (const [, gifts] of this.dailyGiftCounts) {
      gifts.clear();
    }
    console.log('[RelationshipSystem] Daily gift counts reset');
  }

  // ==========================================================================
  // Task 3.2: Gift System with Preference and Fatigue
  // ==========================================================================

  private giftPreferences: Map<string, NPCGiftPreferences> = new Map();

  /**
   * Register gift preferences for an NPC
   * Requirements 28.2: Gift_Preference categorization (loved, liked, neutral, disliked)
   * 
   * @param npcId - NPC identifier
   * @param preferences - Gift preference data for this NPC
   */
  registerGiftPreferences(npcId: string, preferences: NPCGiftPreferences): void {
    this.giftPreferences.set(npcId, preferences);
  }

  /**
   * Determine gift preference for a specific item and NPC
   * Requirements 28.2: Categorize items as loved, liked, neutral, disliked
   * 
   * @param npcId - NPC receiving the gift
   * @param itemId - Item being given
   * @returns Gift preference category
   */
  getGiftPreference(npcId: string, itemId: string): GiftPreference {
    const prefs = this.giftPreferences.get(npcId);
    if (!prefs) {
      return 'neutral'; // Default if no preferences registered
    }

    if (prefs.loved.includes(itemId)) return 'loved';
    if (prefs.liked.includes(itemId)) return 'liked';
    if (prefs.disliked.includes(itemId)) return 'disliked';
    return 'neutral'; // Default for items not in any category
  }

  /**
   * Give a gift to an NPC
   * Requirements 3.5: Gift giving increases relationship based on preference and fatigue
   * Requirements 28.2: BaseValue - loved=20, liked=10, neutral=5, disliked=0
   * Requirements 28.8: FatigueMultiplier - 1st=1.0, 2nd=0.5, 3rd+=0.1
   * 
   * @param npcId - NPC receiving the gift
   * @param itemId - Item being given
   * @returns Gift result with points awarded and level changes
   */
  giveGift(npcId: string, itemId: string): GiftResult {
    this.initializeNPC(npcId);
    
    const oldLevel = this.getMentorLevel(npcId); // Assuming mentor for now

    // Determine preference
    const preference = this.getGiftPreference(npcId, itemId);

    // Get base value
    const baseValue = GIFT_BASE_VALUES[preference];

    // Get fatigue multiplier based on current gift count
    const dailyCount = this.getGiftCount(npcId, itemId);
    const fatigueMultiplier = dailyCount === 0 ? 1.0 : (dailyCount === 1 ? 0.5 : 0.1);

    // Calculate final points
    const pointsAwarded = Math.floor(baseValue * fatigueMultiplier);

    // Add points
    this.addPoints(npcId, pointsAwarded);
    
    // Record gift for fatigue tracking
    this.recordGift(npcId, itemId);

    // Calculate new level
    const newLevel = this.getMentorLevel(npcId);
    const newPoints = this.getPoints(npcId);

    const leveledUp = newLevel > oldLevel;

    console.log(
      `[RelationshipSystem] Gift given to ${npcId}: ${itemId} (${preference}, ${pointsAwarded} points, fatigue: ${fatigueMultiplier}x)`
    );

    if (leveledUp) {
      console.log(`[RelationshipSystem] ${npcId} leveled up to ${newLevel}!`);
    }

    return {
      success: true,
      pointsAwarded,
      preference,
      fatigueMultiplier,
      newPoints,
      newLevel,
      leveledUp,
    };
  }

  /**
   * Export relationship data for saving
   * @returns Serializable relationship data
   */
  exportData(): {
    relationshipPoints: [string, number][];
    romanceMilestones: [string, RomanceMilestone[]][];
    partnerId: string | null;
    dailyGiftCounts: [string, [string, number][]][];
    unlockedCosmetics: [string, string[]][];
  } {
    return {
      relationshipPoints: Array.from(this.relationshipPoints.entries()),
      romanceMilestones: Array.from(this.romanceMilestones.entries()),
      partnerId: this.partnerId,
      dailyGiftCounts: Array.from(this.dailyGiftCounts.entries()).map(
        ([npcId, gifts]) => [npcId, Array.from(gifts.entries())]
      ),
      unlockedCosmetics: Array.from(this.unlockedCosmetics.entries())
    };
  }

  /**
   * Import relationship data from save
   * @param data - Saved relationship data
   */
  importData(data: {
    relationshipPoints: [string, number][];
    romanceMilestones: [string, RomanceMilestone[]][];
    partnerId: string | null;
    dailyGiftCounts: [string, [string, number][]][];
    unlockedCosmetics?: [string, string[]][];
  }): void {
    this.relationshipPoints = new Map(data.relationshipPoints);
    this.romanceMilestones = new Map(data.romanceMilestones);
    this.partnerId = data.partnerId;
    this.dailyGiftCounts = new Map(
      data.dailyGiftCounts.map(
        ([npcId, gifts]) => [npcId, new Map(gifts)]
      )
    );
    this.unlockedCosmetics = new Map(data.unlockedCosmetics || []);
    
    console.log('[RelationshipSystem] Data imported successfully');
  }

  /**
   * Clear all relationship data
   * Used for testing or new game
   */
  reset(): void {
    this.relationshipPoints.clear();
    this.romanceMilestones.clear();
    this.partnerId = null;
    this.dailyGiftCounts.clear();
    this.unlockedCosmetics.clear();
    console.log('[RelationshipSystem] All relationship data cleared');
  }

  // ==========================================================================
  // Task 3.4: Mentor NPC Relationship Benefits
  // ==========================================================================

  /**
   * Get the relationship level for any NPC (Mentor or Romance)
   * Delegates to getMentorLevel or getRomanceLevel based on context
   * For task 3.4, this defaults to Mentor NPC behavior
   * 
   * @param npcId - NPC identifier
   * @returns Current relationship level
   */
  getLevel(npcId: string): number {
    // For task 3.4, we assume Mentor NPC behavior
    return this.getMentorLevel(npcId);
  }

  /**
   * Task 3.4: Get Normal Play count based on relationship level with Mentor NPC
   * 
   * Based on design document:
   * - Level 0: 5 Normal Play
   * - Level 1: +2 (7 total)
   * - Level 2: No change (7 total)
   * - Level 3: +2 (9 total)
   * - Level 4: No change (9 total)
   * - Level 5: +3 (12 total)
   * - Level 6: +3 (15 total)
   * 
   * Requirement 5.1: Increase Normal_Play count at higher relationship levels
   * 
   * @param npcId - The Mentor NPC identifier
   * @returns Normal Play count for the associated location
   */
  getNormalPlayCount(npcId: string): number {
    const level = this.getMentorLevel(npcId);
    
    // Map level to Normal Play count based on design document table
    const normalPlayByLevel: Record<number, number> = {
      0: 5,   // Stranger
      1: 7,   // Level 1: +2
      2: 7,   // Friend: no change
      3: 9,   // Level 3: +2
      4: 9,   // Close Friend: no change
      5: 12,  // Level 5: +3
      6: 15,  // Respected Elder: +3
    };
    
    return normalPlayByLevel[level] || 5; // Default to 5 if level not found
  }

  /**
   * Task 3.4: Get drop rate bonus percentage based on relationship level
   * 
   * Based on design document:
   * - Level 0: 0% (base drop rates)
   * - Level 1: 0% (no drop rate change)
   * - Level 2: +10%
   * - Level 3: +15%
   * - Level 4: +15% (no change)
   * - Level 5: +20%
   * - Level 6: +25%
   * 
   * Requirement 5.2: Improve Drop_Rate at higher relationship levels
   * 
   * @param npcId - The Mentor NPC identifier
   * @returns Drop rate bonus as a percentage (e.g., 10 for 10%)
   */
  getDropRateBonus(npcId: string): number {
    const level = this.getMentorLevel(npcId);
    
    // Map level to drop rate bonus based on design document table
    const dropRateBonusByLevel: Record<number, number> = {
      0: 0,   // Stranger: base drop rates
      1: 0,   // Level 1: no drop rate change
      2: 10,  // Friend: +10%
      3: 15,  // Level 3: +15%
      4: 15,  // Close Friend: no change from level 3
      5: 20,  // Level 5: +20%
      6: 25,  // Respected Elder: +25%
    };
    
    return dropRateBonusByLevel[level] || 0; // Default to 0% if level not found
  }

  /**
   * Task 3.4: Get unlocked resource IDs based on relationship level
   * 
   * Based on design document:
   * - Level 0-1: Base resources only
   * - Level 2+: New resource types unlocked
   * - Level 4+: Special rare resources unlocked
   * 
   * This method returns resource type identifiers that should be available at the given level.
   * The actual resource definitions would be defined per location.
   * 
   * Requirements 5.3, 5.5: Unlock new resource types and special rare resources
   * 
   * @param npcId - The Mentor NPC identifier
   * @returns Array of resource type identifiers unlocked at this level
   */
  getUnlockedResources(npcId: string): string[] {
    const level = this.getMentorLevel(npcId);
    
    // Resource unlocks are cumulative - higher levels include all previous unlocks
    const unlockedResources: string[] = [];
    
    // Level 0-1: Base resources (common tier)
    if (level >= 0) {
      unlockedResources.push('common');
    }
    
    // Level 2+: New resource types (uncommon tier)
    if (level >= 2) {
      unlockedResources.push('uncommon');
    }
    
    // Implicitly, rare resources are available once uncommon is unlocked
    // But the design document specifically calls out "special rare resources" at level 4
    if (level >= 2) {
      unlockedResources.push('rare');
    }
    
    // Level 4+: Special rare resources (very rare tier)
    if (level >= 4) {
      unlockedResources.push('very_rare');
    }
    
    return unlockedResources;
  }

  /**
   * Task 3.4: Get diminishing returns modifier for level 4+ benefit
   * 
   * Based on design document:
   * - Level 0-3: Standard diminishing returns (50% at second tier)
   * - Level 4+: Reduced diminishing returns (60% at second tier instead of 50%)
   * 
   * This modifier is applied to the second tier of diminishing returns.
   * The first tier (within Normal Play count) is always 100%.
   * The second tier is normally 50%, but at level 4+ it becomes 60%.
   * The third tier remains 25% regardless of level.
   * 
   * Requirements 5.4: Reduce diminishing returns penalty at Close_Friend (level 4+)
   * 
   * @param npcId - The Mentor NPC identifier
   * @returns Diminishing returns modifier for second tier (0.5 or 0.6)
   */
  getDiminishingReturnsModifier(npcId: string): number {
    const level = this.getMentorLevel(npcId);
    
    // At level 4 (Close Friend) or higher, reduce diminishing returns penalty
    // Second tier changes from 50% to 60%
    if (level >= 4) {
      return 0.6; // 60% instead of 50%
    }
    
    return 0.5; // Standard 50% for levels 0-3
  }

  // ==========================================================================
  // Task 3.7: Romance NPC Cosmetic Rewards and Benefits
  // ==========================================================================

  /**
   * Track unlocked cosmetic outfits per Romance NPC
   * Key: npcId, Value: array of cosmetic outfit IDs
   */
  private unlockedCosmetics: Map<string, string[]> = new Map();

  /**
   * Cosmetic outfit definitions available at each Romance relationship level tier
   * These are unlocked progressively as the player advances Romance NPC relationships
   */
  private static readonly ROMANCE_COSMETIC_TIERS: Record<number, string[]> = {
    // Level 6 (Romantic Interest start): First cosmetic unlock
    6: ['casual_outfit'],
    // Level 7: Additional cosmetic
    7: ['formal_outfit'],
    // Level 8: More cosmetics
    8: ['seasonal_outfit'],
    // Level 9 (Partner): Exclusive partner cosmetics
    9: ['partner_outfit', 'matching_accessory'],
    // Level 10 (Partner+): Ultimate cosmetic
    10: ['legendary_outfit'],
  };

  /**
   * Task 3.7: Get mini-game performance bonus multiplier for a Romance NPC
   * 
   * Based on design document:
   * - Level 0-3: 0% (no bonus)
   * - Level 4 (Friend): +5% performance bonus
   * - Level 5 (Close Friend): +10% performance bonus
   * - Level 6-8 (Romantic Interest): +15% performance bonus
   * - Level 9+ (Partner): +20% performance bonus
   * 
   * Applied as score multiplier: finalScore = rawScore * (1 + bonus)
   * 
   * Requirement 7.1: Minor mini-game performance bonuses at Close_Friend (5) or higher
   * Requirement 7.8: Bonuses smaller than Mentor NPC gameplay benefits
   *   - Compare: Mentor drop rate bonus goes up to +25%, but affects DROP RATES directly
   *   - Romance bonus is only a score multiplier (+5% to +20%), much smaller net effect
   * 
   * @param npcId - Romance NPC identifier
   * @returns Performance multiplier (e.g., 1.05 for +5%, 1.0 for no bonus)
   */
  getMinigameBonus(npcId: string): number {
    const level = this.getRomanceLevel(npcId);

    // Map Romance level to performance bonus multiplier
    const bonusByLevel: Record<number, number> = {
      0: 1.0,    // Stranger: no bonus
      1: 1.0,    // no bonus
      2: 1.0,    // no bonus
      3: 1.0,    // no bonus
      4: 1.05,   // Friend: +5%
      5: 1.10,   // Close Friend: +10%
      6: 1.15,   // Romantic Interest: +15%
      7: 1.15,   // Romantic Interest: +15%
      8: 1.15,   // Romantic Interest: +15%
      9: 1.20,   // Partner: +20%
      10: 1.20,  // Partner+: +20%
    };

    return bonusByLevel[level] ?? 1.0;
  }

  /**
   * Task 3.7: Get unlocked cosmetic outfits for a Romance NPC based on relationship level
   * 
   * Cosmetic outfits unlock progressively:
   * - Level 6 (Romantic Interest): First cosmetic outfit unlock
   * - Level 7: Additional outfit
   * - Level 8: Seasonal outfit
   * - Level 9 (Partner): Exclusive partner cosmetics
   * - Level 10+: Legendary outfit
   * 
   * Requirement 7.2: Unlock cosmetic outfit options at Romantic_Interest (6-8)
   * Requirement 7.5: Unlock exclusive cosmetic items at Partner (9+)
   * Requirement 7.7: No exclusive gameplay mechanics gated behind cosmetics
   * 
   * @param npcId - Romance NPC identifier
   * @returns Array of unlocked cosmetic outfit IDs (cumulative)
   */
  getUnlockedCosmetics(npcId: string): string[] {
    const level = this.getRomanceLevel(npcId);
    const cosmetics: string[] = [];

    // Accumulate cosmetics from all unlocked tiers
    for (const [tierLevel, outfits] of Object.entries(RelationshipSystem.ROMANCE_COSMETIC_TIERS)) {
      if (level >= parseInt(tierLevel, 10)) {
        cosmetics.push(...outfits);
      }
    }

    // Also include any manually unlocked cosmetics (e.g., from special events)
    const manualUnlocks = this.unlockedCosmetics.get(npcId) || [];
    for (const cosmetic of manualUnlocks) {
      if (!cosmetics.includes(cosmetic)) {
        cosmetics.push(cosmetic);
      }
    }

    return cosmetics;
  }

  /**
   * Task 3.7: Check if a Romance NPC has companion presence (appears at locations)
   * 
   * Companion presence is available only at Partner level (9+).
   * The Partner NPC will occasionally appear at the player's visited locations.
   * 
   * Requirement 7.6: Companion presence features where Partner occasionally appears at Locations
   * 
   * @param npcId - Romance NPC identifier
   * @returns true if the NPC has companion presence (is the player's Partner at level 9+)
   */
  hasCompanionPresence(npcId: string): boolean {
    // Only the chosen Partner has companion presence
    if (this.partnerId !== npcId) {
      return false;
    }

    // Partner must be at level 9 or higher
    const level = this.getRomanceLevel(npcId);
    return level >= 9;
  }

  /**
   * Manually unlock a cosmetic outfit for a Romance NPC
   * Used for special events, achievements, or store purchases
   * 
   * @param npcId - Romance NPC identifier
   * @param cosmeticId - Cosmetic outfit ID to unlock
   */
  unlockCosmetic(npcId: string, cosmeticId: string): void {
    if (!this.unlockedCosmetics.has(npcId)) {
      this.unlockedCosmetics.set(npcId, []);
    }

    const cosmetics = this.unlockedCosmetics.get(npcId)!;
    if (!cosmetics.includes(cosmeticId)) {
      cosmetics.push(cosmeticId);
      console.log(`[RelationshipSystem] Cosmetic unlocked for ${npcId}: ${cosmeticId}`);
    }
  }

  /**
   * Get all cosmetic tier definitions (useful for UI display)
   * @returns The static cosmetic tier definitions
   */
  static getCosmeticTierDefinitions(): Record<number, string[]> {
    return { ...RelationshipSystem.ROMANCE_COSMETIC_TIERS };
  }

  /**
   * Compatibility methods for saving/loading
   * Aliases for exportData/importData to match test expectations
   */
  getSaveData() {
    return this.exportData();
  }

  loadSaveData(data: any) {
    this.importData(data);
  }
}
