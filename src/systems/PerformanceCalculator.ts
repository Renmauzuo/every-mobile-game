/**
 * PerformanceCalculator - Performance-Based Reward Tier System
 * 
 * This class manages the conversion of raw mini-game scores into normalized
 * performance percentages and maps them to reward tiers. It implements the
 * accessibility floor (0-30%) and skill ceiling (86-100%) mechanics.
 * 
 * Requirements covered:
 * - 29.1: Normalize raw mini-game scores to 0-100% scale
 * - 29.2: Map normalized scores to reward tiers deterministically
 * - 29.3: Define score normalization ranges per mini-game location
 * - 29.4: Support four reward tiers (Accessibility, Adequate, Good, Excellent)
 * - 38.6: Guarantee common resources for 0-30% accessibility floor
 * - 42.3: Ensure minimal progress regardless of skill level
 */

import { PlayerStats, RewardTier, ResourceRarity } from '../types/index';

/**
 * Score normalization ranges for each mini-game location
 * Maps raw score ranges to [0, 1] normalized values
 * 
 * @requirement 29.3 - Score normalization ranges per mini-game location
 */
export const SCORE_NORMALIZATION: Record<string, { min: number; max: number }> = {
  'mine': { min: 0, max: 5000 },        // Match-3 score range
  'garden': { min: 0, max: 1500 },      // Crops harvested * quality
  'library': { min: 0, max: 2000 },     // Word points
  'fishing_dock': { min: 0, max: 3000 }, // Fish quality scores
  'forest': { min: 0, max: 1000 },      // Memory pairs - moves
  'studio': { min: 0, max: 2500 },      // Pattern accuracy score
};

/**
 * Four performance-based reward tiers
 * Each tier defines threshold percentages and resource drop configurations
 * 
 * @requirement 29.4 - Four reward tiers
 * @requirement 38.6 - Accessibility floor guarantee
 * @requirement 42.3 - Minimal progress guarantee
 */
export const REWARD_TIERS: RewardTier[] = [
  {
    name: 'Accessibility Floor',
    threshold: { min: 0, max: 30 },
    guaranteedCommon: 2,
    resources: [
      { type: 'common', count: { min: 1, max: 3 }, chance: 1.0 },
    ]
  },
  {
    name: 'Adequate Performance',
    threshold: { min: 31, max: 60 },
    guaranteedCommon: 0,
    resources: [
      { type: 'common', count: { min: 3, max: 5 }, chance: 1.0 },
      { type: 'uncommon', count: { min: 1, max: 2 }, chance: 0.5 },
    ]
  },
  {
    name: 'Good Performance',
    threshold: { min: 61, max: 85 },
    guaranteedCommon: 0,
    resources: [
      { type: 'common', count: { min: 4, max: 7 }, chance: 1.0 },
      { type: 'uncommon', count: { min: 2, max: 4 }, chance: 1.0 },
      { type: 'rare', count: { min: 1, max: 2 }, chance: 0.3 },
    ]
  },
  {
    name: 'Excellent Performance',
    threshold: { min: 86, max: 100 },
    guaranteedCommon: 0,
    resources: [
      { type: 'common', count: { min: 6, max: 10 }, chance: 1.0 },
      { type: 'uncommon', count: { min: 4, max: 6 }, chance: 1.0 },
      { type: 'rare', count: { min: 2, max: 4 }, chance: 1.0 },
      { type: 'very_rare', count: { min: 1, max: 2 }, chance: 0.2 },
    ]
  }
];

/**
 * Resource pools for each location organized by rarity
 * Maps location identifiers to resource IDs per rarity tier
 */
export const LOCATION_RESOURCES: Record<string, Record<ResourceRarity, string[]>> = {
  'mine': {
    'common': ['copper_ore', 'iron_ore'],
    'uncommon': ['silver_ore', 'coal'],
    'rare': ['gold_ore', 'sapphire'],
    'very_rare': ['ruby', 'emerald']
  },
  'garden': {
    'common': ['carrots', 'lettuce', 'tomatoes'],
    'uncommon': ['pumpkins', 'corn', 'potatoes'],
    'rare': ['strawberries', 'blueberries', 'mushrooms_cultivated'],
    'very_rare': ['truffles_cultivated', 'rare_flowers', 'rare_herbs']
  },
  'library': {
    'common': ['novels', 'journals'],
    'uncommon': ['recipe_books', 'technical_manuals'],
    'rare': ['ancient_texts', 'rare_recipes'],
    'very_rare': ['legendary_tomes', 'master_recipes']
  },
  'fishing_dock': {
    'common': ['bass', 'trout', 'seaweed'],
    'uncommon': ['salmon', 'tuna', 'shells'],
    'rare': ['swordfish', 'octopus', 'pearls'],
    'very_rare': ['legendary_fish', 'perfect_pearls']
  },
  'forest': {
    'common': ['mushrooms_common', 'berries', 'herbs_common'],
    'uncommon': ['rare_mushrooms', 'medicinal_herbs'],
    'rare': ['truffles_wild', 'rare_berries', 'special_herbs'],
    'very_rare': ['legendary_mushrooms', 'ancient_herbs']
  },
  'studio': {
    'common': ['charcoal', 'basic_pigments', 'canvas'],
    'uncommon': ['quality_brushes', 'rare_pigments', 'frames'],
    'rare': ['masterwork_canvas', 'exotic_pigments', 'art_supplies'],
    'very_rare': ['legendary_art_supplies', 'inspiration_tokens', 'perfect_gifts']
  }
};

/**
 * Result of reward generation for a mini-game session
 */
export interface GeneratedReward {
  resourceId: string;
  quantity: number;
  rarity: ResourceRarity;
}

/**
 * PerformanceCalculator class
 * Handles performance score normalization and reward tier calculation
 */
export class PerformanceCalculator {
  /**
   * Normalizes a raw mini-game score to [0, 1] range
   * 
   * @param rawScore - The raw score from the mini-game
   * @param location - The mini-game location identifier
   * @returns Normalized score clamped to [0, 1]
   * 
   * @requirement 29.1 - Normalize raw scores to 0-100% scale
   * @requirement 29.3 - Use location-specific normalization ranges
   */
  normalizeScore(rawScore: number, location: string): number {
    const range = SCORE_NORMALIZATION[location];
    
    if (!range) {
      console.warn(`Unknown location '${location}', defaulting to [0, 1000] range`);
      return this.clamp(rawScore / 1000, 0, 1);
    }
    
    // Normalize: (score - min) / (max - min)
    const normalized = (rawScore - range.min) / (range.max - range.min);
    
    // Clamp to [0, 1] to handle edge cases
    return this.clamp(normalized, 0, 1);
  }

  /**
   * Calculates the reward tier based on normalized score
   * 
   * @param normalizedScore - Score normalized to [0, 1]
   * @param location - The mini-game location identifier
   * @param playerStats - Player stats (used for luck in future implementation)
   * @returns The reward tier that matches the performance
   * 
   * @requirement 29.2 - Map normalized scores to reward tiers deterministically
   * @requirement 29.4 - Support four reward tiers
   */
  calculateRewardTier(
    normalizedScore: number,
    _location: string,
    _playerStats: PlayerStats
  ): RewardTier {
    // Convert normalized score [0, 1] to percentage [0, 100]
    const percentage = normalizedScore * 100;
    
    // Find the matching tier
    // Note: REWARD_TIERS must cover the full [0, 100] range without gaps
    const tier = REWARD_TIERS.find(t => 
      percentage >= t.threshold.min && percentage <= t.threshold.max
    );
    
    if (!tier) {
      // Fallback to accessibility floor if no tier found (shouldn't happen)
      console.warn(`No tier found for percentage ${percentage}, using Accessibility Floor`);
      return REWARD_TIERS[0]!;
    }
    
    return tier;
  }

  /**
   * Generates rewards based on tier, location, and player luck
   * 
   * @param tier - The reward tier achieved
   * @param location - The mini-game location identifier
   * @param luck - Player's luck stat (0-100)
   * @returns Array of generated rewards with resource IDs and quantities
   * 
   * @requirement 29.5 - Use tier resource drop definitions
   * @requirement 29.6 - Apply chance rolls for uncommon/rare/very_rare drops
   * @requirement 38.6 - Guarantee at least guaranteedCommon resources for Accessibility tier
   * @requirement 42.3 - Ensure minimal progress regardless of skill level
   */
  generateRewards(tier: RewardTier, location: string, luck: number): GeneratedReward[] {
    const rewards: GeneratedReward[] = [];
    const locationResources = LOCATION_RESOURCES[location];
    
    if (!locationResources) {
      console.warn(`Unknown location '${location}', no resources available`);
      return rewards;
    }
    
    // Process each resource drop definition in the tier
    for (const drop of tier.resources) {
      // Roll for chance of this drop occurring
      const roll = Math.random();
      
      // Adjust chance for very_rare items based on luck stat
      let effectiveChance = drop.chance;
      if (drop.type === 'very_rare') {
        // Base chance + luck bonus (luck / 500 as per design doc)
        effectiveChance = drop.chance + (luck / 500);
        effectiveChance = Math.min(effectiveChance, 1.0); // Cap at 100%
      }
      
      // Check if this drop succeeds
      if (roll <= effectiveChance) {
        // Randomly select quantity within the range
        const quantity = this.randomInt(drop.count.min, drop.count.max);
        
        // Select random resource(s) from this rarity tier for the location
        const availableResources = locationResources[drop.type];
        
        if (availableResources && availableResources.length > 0) {
          // Randomly select one resource from the available pool
          const resourceId = availableResources[Math.floor(Math.random() * availableResources.length)];
          
          if (resourceId) {
            rewards.push({
              resourceId,
              quantity,
              rarity: drop.type
            });
          }
        }
      }
    }
    
    // Apply accessibility floor guarantee
    if (tier.guaranteedCommon > 0) {
      // Check if we have at least guaranteedCommon common resources
      const commonRewards = rewards.filter(r => r.rarity === 'common');
      const totalCommon = commonRewards.reduce((sum, r) => sum + r.quantity, 0);
      
      if (totalCommon < tier.guaranteedCommon) {
        // Add more common resources to meet the guarantee
        const needed = tier.guaranteedCommon - totalCommon;
        const commonResources = locationResources['common'];
        
        if (commonResources && commonResources.length > 0) {
          const resourceId = commonResources[Math.floor(Math.random() * commonResources.length)];
          if (resourceId) {
            rewards.push({
              resourceId,
              quantity: needed,
              rarity: 'common'
            });
          }
        }
      }
    }
    
    return rewards;
  }

  /**
   * Utility function to clamp a value between min and max
   * 
   * @param value - The value to clamp
   * @param min - Minimum allowed value
   * @param max - Maximum allowed value
   * @returns Clamped value
   */
  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Utility function to generate a random integer between min and max (inclusive)
   * 
   * @param min - Minimum value (inclusive)
   * @param max - Maximum value (inclusive)
   * @returns Random integer in range [min, max]
   */
  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
