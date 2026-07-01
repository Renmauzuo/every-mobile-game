/**
 * SeedAttributes Data Structure for Garden Breeding System
 * Provides attribute validation and factory methods for seed creation
 * 
 * Requirements covered:
 * - 2.2: SeedAttributes with all required properties
 * - 2.3: Store-bought seed factory with consistent attributes
 * - 2.4: Attribute validation with bounds checking
 */

import { SeedAttributes } from '../types';
import { clamp } from '../utils/mathUtils';

/**
 * Validation bounds for seed attributes
 * These constants define the valid ranges for all seed properties
 */
export const SEED_ATTRIBUTE_BOUNDS = {
  YIELD_MULTIPLIER: { MIN: 0.8, MAX: 1.5 },
  GROWTH_TIME: { MIN: 8, MAX: 12 },
  VISUAL_VARIANT: { MIN: 0, MAX: 7 },
  RGB_CHANNEL: { MIN: 0, MAX: 255 },
  GENERATION: { MIN: 0, MAX: Number.MAX_SAFE_INTEGER },
} as const;

/**
 * Standard values for store-bought seeds
 * These provide reliable baseline performance for casual players
 */
export const STORE_BOUGHT_DEFAULTS = {
  YIELD_MULTIPLIER: 1.0,
  GROWTH_TIME: 10,
  VISUAL_VARIANT: 0,
  RGB_TINT: { r: 128, g: 128, b: 128 }, // Neutral gray
  GENERATION: 0,
} as const;

/**
 * Validates seed attributes and ensures all values are within valid bounds
 * 
 * This function performs comprehensive validation:
 * - Clamps numeric values to their valid ranges
 * - Ensures RGB tint values are valid
 * - Validates generation counter
 * - Ensures parentIds structure is correct
 * 
 * @param attributes - The seed attributes to validate
 * @returns Validated and clamped seed attributes
 * 
 * @requirement 2.4 - Implement attribute validation with bounds checking
 */
export function validateSeedAttributes(attributes: SeedAttributes): SeedAttributes {
  const { YIELD_MULTIPLIER, GROWTH_TIME, VISUAL_VARIANT, RGB_CHANNEL, GENERATION } = SEED_ATTRIBUTE_BOUNDS;

  return {
    variety: attributes.variety,
    
    // Clamp yield multiplier to valid range [0.8, 1.5]
    yieldMultiplier: clamp(
      attributes.yieldMultiplier,
      YIELD_MULTIPLIER.MIN,
      YIELD_MULTIPLIER.MAX
    ),
    
    // Clamp growth time to valid range [8, 12] seconds
    growthTime: clamp(
      attributes.growthTime,
      GROWTH_TIME.MIN,
      GROWTH_TIME.MAX
    ),
    
    // Clamp visual variant to valid range [0, 7]
    visualVariant: Math.floor(clamp(
      attributes.visualVariant,
      VISUAL_VARIANT.MIN,
      VISUAL_VARIANT.MAX
    )),
    
    // Clamp each RGB channel to valid range [0, 255]
    rgbTint: {
      r: Math.floor(clamp(attributes.rgbTint.r, RGB_CHANNEL.MIN, RGB_CHANNEL.MAX)),
      g: Math.floor(clamp(attributes.rgbTint.g, RGB_CHANNEL.MIN, RGB_CHANNEL.MAX)),
      b: Math.floor(clamp(attributes.rgbTint.b, RGB_CHANNEL.MIN, RGB_CHANNEL.MAX)),
    },
    
    // Clamp generation to valid range [0, max safe integer]
    generation: Math.max(GENERATION.MIN, Math.floor(attributes.generation)),
    
    // Preserve parentIds if present (optional field)
    parentIds: attributes.parentIds,
  };
}

/**
 * Creates a store-bought seed with standard consistent attributes
 * 
 * Store-bought seeds provide:
 * - Reliable baseline performance (yield=1.0x, growth=10s)
 * - No variation between purchases
 * - Suitable for casual players who don't want to engage with breeding
 * - Generation 0 (not bred)
 * - No parent tracking
 * 
 * @param variety - The crop variety (e.g., "Tomato", "Carrot", "Lettuce")
 * @returns SeedAttributes with standard values
 * 
 * @requirement 2.3 - Store-bought seed factory with consistent attributes
 */
export function createStoreBoughtSeedAttributes(variety: string): SeedAttributes {
  return {
    variety,
    yieldMultiplier: STORE_BOUGHT_DEFAULTS.YIELD_MULTIPLIER,
    growthTime: STORE_BOUGHT_DEFAULTS.GROWTH_TIME,
    visualVariant: STORE_BOUGHT_DEFAULTS.VISUAL_VARIANT,
    rgbTint: { ...STORE_BOUGHT_DEFAULTS.RGB_TINT }, // Clone to avoid mutation
    generation: STORE_BOUGHT_DEFAULTS.GENERATION,
    parentIds: undefined, // No parents for store-bought seeds
  };
}

/**
 * Checks if seed attributes are within valid bounds
 * 
 * This is a non-mutating validation check that returns a boolean
 * Use this to check validity without modifying the data
 * 
 * @param attributes - The seed attributes to check
 * @returns true if all attributes are within valid bounds
 * 
 * @requirement 2.4 - Attribute validation with bounds checking
 */
export function isValidSeedAttributes(attributes: SeedAttributes): boolean {
  const { YIELD_MULTIPLIER, GROWTH_TIME, VISUAL_VARIANT, RGB_CHANNEL, GENERATION } = SEED_ATTRIBUTE_BOUNDS;

  // Check yield multiplier bounds
  if (attributes.yieldMultiplier < YIELD_MULTIPLIER.MIN || attributes.yieldMultiplier > YIELD_MULTIPLIER.MAX) {
    return false;
  }

  // Check growth time bounds
  if (attributes.growthTime < GROWTH_TIME.MIN || attributes.growthTime > GROWTH_TIME.MAX) {
    return false;
  }

  // Check visual variant bounds
  if (attributes.visualVariant < VISUAL_VARIANT.MIN || attributes.visualVariant > VISUAL_VARIANT.MAX) {
    return false;
  }

  // Check RGB tint bounds
  const { r, g, b } = attributes.rgbTint;
  if (r < RGB_CHANNEL.MIN || r > RGB_CHANNEL.MAX ||
      g < RGB_CHANNEL.MIN || g > RGB_CHANNEL.MAX ||
      b < RGB_CHANNEL.MIN || b > RGB_CHANNEL.MAX) {
    return false;
  }

  // Check generation bounds
  if (attributes.generation < GENERATION.MIN || !Number.isSafeInteger(attributes.generation)) {
    return false;
  }

  // Check parentIds structure (should be undefined or array of 2 strings)
  if (attributes.parentIds !== undefined) {
    if (!Array.isArray(attributes.parentIds) || attributes.parentIds.length !== 2) {
      return false;
    }
    if (typeof attributes.parentIds[0] !== 'string' || typeof attributes.parentIds[1] !== 'string') {
      return false;
    }
  }

  return true;
}

/**
 * Creates seed attributes with custom values and validation
 * 
 * Use this factory when you need to create seed attributes with specific values
 * (e.g., for testing, cheat codes, or special quest rewards)
 * All values are automatically validated and clamped to valid ranges
 * 
 * @param params - Partial seed attributes (missing values use defaults)
 * @returns Validated seed attributes
 * 
 * @requirement 2.2 - SeedAttributes data structure with all properties
 * @requirement 2.4 - Attribute validation with bounds checking
 */
export function createCustomSeedAttributes(
  params: {
    variety: string;
    yieldMultiplier?: number;
    growthTime?: number;
    visualVariant?: number;
    rgbTint?: { r: number; g: number; b: number };
    generation?: number;
    parentIds?: [string, string];
  }
): SeedAttributes {
  const attributes: SeedAttributes = {
    variety: params.variety,
    yieldMultiplier: params.yieldMultiplier ?? STORE_BOUGHT_DEFAULTS.YIELD_MULTIPLIER,
    growthTime: params.growthTime ?? STORE_BOUGHT_DEFAULTS.GROWTH_TIME,
    visualVariant: params.visualVariant ?? STORE_BOUGHT_DEFAULTS.VISUAL_VARIANT,
    rgbTint: params.rgbTint ?? { ...STORE_BOUGHT_DEFAULTS.RGB_TINT },
    generation: params.generation ?? STORE_BOUGHT_DEFAULTS.GENERATION,
    parentIds: params.parentIds,
  };

  // Validate and clamp all values
  return validateSeedAttributes(attributes);
}

/**
 * Compares two seed attributes for equality
 * 
 * Useful for testing, deduplication, and tracking breeding lineages
 * 
 * @param a - First seed attributes
 * @param b - Second seed attributes
 * @returns true if all attributes match
 */
export function seedAttributesEqual(a: SeedAttributes, b: SeedAttributes): boolean {
  if (a.variety !== b.variety) return false;
  if (a.yieldMultiplier !== b.yieldMultiplier) return false;
  if (a.growthTime !== b.growthTime) return false;
  if (a.visualVariant !== b.visualVariant) return false;
  if (a.generation !== b.generation) return false;
  
  // Check RGB tint
  if (a.rgbTint.r !== b.rgbTint.r || 
      a.rgbTint.g !== b.rgbTint.g || 
      a.rgbTint.b !== b.rgbTint.b) {
    return false;
  }
  
  // Check parentIds
  if (a.parentIds === undefined && b.parentIds === undefined) {
    return true;
  }
  if (a.parentIds === undefined || b.parentIds === undefined) {
    return false;
  }
  if (a.parentIds[0] !== b.parentIds[0] || a.parentIds[1] !== b.parentIds[1]) {
    return false;
  }
  
  return true;
}

/**
 * Calculates a quality score for seed attributes
 * 
 * Higher scores indicate better seeds for breeding
 * Useful for UI sorting and player decision-making
 * 
 * Score components:
 * - Yield multiplier: 0-100 points (normalized)
 * - Growth time: 0-50 points (faster = better)
 * - Generation: +5 points per generation (breeding depth)
 * 
 * @param attributes - The seed attributes to score
 * @returns Quality score (higher is better)
 */
export function calculateSeedQualityScore(attributes: SeedAttributes): number {
  const { YIELD_MULTIPLIER, GROWTH_TIME } = SEED_ATTRIBUTE_BOUNDS;
  
  // Normalize yield to 0-100 scale
  const yieldScore = ((attributes.yieldMultiplier - YIELD_MULTIPLIER.MIN) / 
                      (YIELD_MULTIPLIER.MAX - YIELD_MULTIPLIER.MIN)) * 100;
  
  // Normalize growth time (lower is better, so invert)
  const growthScore = ((GROWTH_TIME.MAX - attributes.growthTime) / 
                       (GROWTH_TIME.MAX - GROWTH_TIME.MIN)) * 50;
  
  // Bonus points for generation depth (breeding depth)
  const generationBonus = attributes.generation * 5;
  
  return Math.floor(yieldScore + growthScore + generationBonus);
}
