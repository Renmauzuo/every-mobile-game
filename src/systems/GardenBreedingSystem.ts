/**
 * Garden Breeding System for Cozy Town Life Sim
 * Implements seed inheritance and breeding logic
 * 
 * Requirements covered:
 * - 2.2: Seed generation with variable attributes
 * - 2.4: Attribute variation within valid ranges
 * - 2.5: Luck bonus application to seed quality
 */

import { SeedAttributes, Seed } from '../types';
import { randomInt, randomFloat, clamp } from '../utils/mathUtils';
import { validateSeedAttributes } from './SeedAttributes';

/**
 * Generates a simple unique ID for seeds
 */
function generateSeedId(): string {
  return `seed_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Generates harvested seeds with inherited and varied attributes
 * 
 * This function implements selective breeding mechanics where:
 * - Each harvest produces 1-3 seeds
 * - Seeds inherit parent attributes with random variation
 * - Attributes are clamped to valid ranges
 * - Luck stat provides chance for enhanced seeds
 * - Generation counter increments for breeding tracking
 * 
 * @param parentSeed - The seed attributes of the harvested crop
 * @param luck - Player's luck stat (0-100) affecting seed quality
 * @returns Array of 1-3 seeds with varied attributes
 * 
 * @requirement 2.2 - Generate seeds with variable attributes from harvest
 * @requirement 2.4 - Apply attribute variation within valid ranges
 * @requirement 2.5 - Apply luck bonus to seed quality
 */
export function generateHarvestedSeeds(
  parentSeed: SeedAttributes,
  luck: number
): SeedAttributes[] {
  // Generate 1-3 seeds per harvest
  const seedCount = randomInt(1, 3);
  const seeds: SeedAttributes[] = [];

  for (let i = 0; i < seedCount; i++) {
    // Inherit variety from parent (always same)
    const variety = parentSeed.variety;

    // Apply yield variation: ±0.15 with slight bias toward improvement (+0.15 max, -0.1 min)
    const yieldVariation = randomFloat(-0.1, 0.15);
    const yieldMultiplier = clamp(
      parentSeed.yieldMultiplier + yieldVariation,
      0.8,  // Minimum yield multiplier
      1.5   // Maximum yield multiplier
    );

    // Apply growth time variation: ±1 second
    const growthVariation = randomFloat(-1, 1);
    const growthTime = clamp(
      parentSeed.growthTime + growthVariation,
      8,   // Minimum growth time (seconds)
      12   // Maximum growth time (seconds)
    );

    // Visual variant has 10% chance to mutate to random variant
    const visualVariant = Math.random() < 0.1
      ? randomInt(0, 7)
      : parentSeed.visualVariant;

    // RGB tint variation: ±20 per channel
    const rgbTint = {
      r: clamp(parentSeed.rgbTint.r + randomInt(-20, 20), 0, 255),
      g: clamp(parentSeed.rgbTint.g + randomInt(-20, 20), 0, 255),
      b: clamp(parentSeed.rgbTint.b + randomInt(-20, 20), 0, 255),
    };

    // Increment generation counter
    const generation = parentSeed.generation + 1;

    // Create the new seed and validate it
    const newSeed: SeedAttributes = {
      variety,
      yieldMultiplier,
      growthTime,
      visualVariant,
      rgbTint,
      generation,
      parentIds: [
        parentSeed.parentIds?.[0] || 'unknown',
        parentSeed.parentIds?.[1] || 'unknown'
      ],
    };
    
    // Validate and clamp to ensure all attributes are within bounds
    seeds.push(validateSeedAttributes(newSeed));
  }

  // Luck bonus: chance for one "lucky" seed with enhanced yield
  // Luck stat ranges from 0-100, providing 0-100% chance
  if (Math.random() < (luck / 100) && seeds.length > 0) {
    // Select a random seed to be "lucky"
    const luckyIndex = randomInt(0, seeds.length - 1);
    const luckySeed = seeds[luckyIndex];
    
    // Apply +0.1 yield bonus, still respecting the maximum cap
    // Validate the modified seed to ensure it stays within bounds
    if (luckySeed) {
      seeds[luckyIndex] = validateSeedAttributes({
        ...luckySeed,
        yieldMultiplier: clamp(
          luckySeed.yieldMultiplier + 0.1,
          0.8,
          1.5
        )
      });
    }
  }

  return seeds;
}

/**
 * Creates a store-bought seed with standard consistent attributes
 * These seeds provide reliable baseline performance for casual players
 * 
 * @param variety - The crop variety (e.g., "Tomato", "Carrot")
 * @param baseResourceId - The resource ID this seed produces when harvested
 * @returns A seed with standard attributes (yield=1.0, growth=10s)
 * 
 * @requirement 2.3 - Store-bought seeds with consistent attributes
 */
export function createStoreBoughtSeed(
  variety: string,
  baseResourceId: string
): Seed {
  return {
    id: generateSeedId(),
    name: `${variety} Seeds`,
    baseResourceId,
    attributes: {
      variety,
      yieldMultiplier: 1.0,    // Standard yield
      growthTime: 10,          // Standard growth time (seconds)
      visualVariant: 0,        // Default visual
      rgbTint: { r: 128, g: 128, b: 128 }, // Neutral gray tint (base color)
      generation: 0,           // Generation 0 = store-bought
      parentIds: undefined,    // No parents for store-bought seeds
    },
  };
}

/**
 * Creates a seed from harvested attributes
 * Wraps seed attributes into a full Seed object for inventory
 * 
 * @param attributes - The seed attributes (from generateHarvestedSeeds)
 * @param baseResourceId - The resource ID this seed produces
 * @returns A complete Seed object ready for inventory
 */
export function createHarvestedSeed(
  attributes: SeedAttributes,
  baseResourceId: string
): Seed {
  return {
    id: generateSeedId(),
    name: `${attributes.variety} Seeds (Gen ${attributes.generation})`,
    baseResourceId,
    attributes,
  };
}

/**
 * Calculates the effective yield for a crop based on seed attributes and player strength
 * 
 * @param seedAttributes - The attributes of the planted seed
 * @param baseYield - The base resource yield for this crop variety
 * @param strengthStat - Player's strength stat (0-100)
 * @returns The final yield (number of resources)
 * 
 * @requirement 12.7 - Apply strength stat to resource yield
 */
export function calculateCropYield(
  seedAttributes: SeedAttributes,
  baseYield: number,
  strengthStat: number
): number {
  // Apply seed's yield multiplier
  const seedBonus = seedAttributes.yieldMultiplier;
  
  // Apply strength stat bonus: 1.0 + (strength / 150)
  // At strength 0: 1.0x multiplier
  // At strength 150: 2.0x multiplier (capped by design at 100, so max ~1.67x)
  const strengthMultiplier = 1.0 + (strengthStat / 150);
  
  // Calculate final yield
  const finalYield = Math.floor(baseYield * seedBonus * strengthMultiplier);
  
  // Ensure at least 1 resource is produced
  return Math.max(1, finalYield);
}
