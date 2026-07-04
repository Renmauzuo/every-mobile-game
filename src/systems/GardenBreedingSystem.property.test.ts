import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { generateHarvestedSeeds, calculateCropYield } from './GardenBreedingSystem';
import { isValidSeedAttributes, SEED_ATTRIBUTE_BOUNDS } from './SeedAttributes';
import type { SeedAttributes } from '../types';

/**
 * Property tests for the Garden Breeding System
 *
 * Tests cover:
 * - Property 2: Harvest Dual Output Guarantee (Task 10.3)
 * - Property 3: Seed Attribute Inheritance Bounds (Task 10.4)
 */

// -- Arbitrary for valid SeedAttributes (parent seed) --

const validSeedAttributesArb: fc.Arbitrary<SeedAttributes> = fc.record({
  variety: fc.constantFrom('Tomato', 'Carrot', 'Lettuce', 'Pumpkin', 'Strawberry'),
  yieldMultiplier: fc.double({
    min: SEED_ATTRIBUTE_BOUNDS.YIELD_MULTIPLIER.MIN,
    max: SEED_ATTRIBUTE_BOUNDS.YIELD_MULTIPLIER.MAX,
    noNaN: true,
  }),
  growthTime: fc.double({
    min: SEED_ATTRIBUTE_BOUNDS.GROWTH_TIME.MIN,
    max: SEED_ATTRIBUTE_BOUNDS.GROWTH_TIME.MAX,
    noNaN: true,
  }),
  visualVariant: fc.integer({
    min: SEED_ATTRIBUTE_BOUNDS.VISUAL_VARIANT.MIN,
    max: SEED_ATTRIBUTE_BOUNDS.VISUAL_VARIANT.MAX,
  }),
  rgbTint: fc.record({
    r: fc.integer({ min: 0, max: 255 }),
    g: fc.integer({ min: 0, max: 255 }),
    b: fc.integer({ min: 0, max: 255 }),
  }),
  generation: fc.integer({ min: 0, max: 100 }),
  parentIds: fc.option(
    fc.tuple(
      fc.string({ minLength: 1, maxLength: 20 }),
      fc.string({ minLength: 1, maxLength: 20 })
    ),
    { nil: undefined }
  ),
});

const luckStatArb = fc.integer({ min: 0, max: 100 });

describe('GardenBreedingSystem - Property-Based Tests', () => {
  describe('Property 2: Harvest Dual Output Guarantee', () => {
    /**
     * **Validates: Requirements 2.2**
     * Harvesting mature crops produces BOTH resources AND seeds.
     * The generateHarvestedSeeds function always produces at least 1 seed,
     * and calculateCropYield always produces at least 1 resource.
     * This verifies the harvest never produces only resources or only seeds.
     */
    it('harvesting always produces at least 1 seed (seed output guarantee)', () => {
      fc.assert(
        fc.property(validSeedAttributesArb, luckStatArb, (parentSeed, luck) => {
          const seeds = generateHarvestedSeeds(parentSeed, luck);

          // Must produce at least 1 seed
          expect(seeds.length).toBeGreaterThanOrEqual(1);
          // Must produce at most 3 seeds
          expect(seeds.length).toBeLessThanOrEqual(3);
        }),
        { numRuns: 500 }
      );
    });

    it('harvesting always produces at least 1 resource (resource output guarantee)', () => {
      fc.assert(
        fc.property(
          validSeedAttributesArb,
          fc.integer({ min: 1, max: 10 }), // baseYield
          fc.integer({ min: 0, max: 100 }), // strengthStat
          (seedAttributes, baseYield, strengthStat) => {
            const yield_ = calculateCropYield(seedAttributes, baseYield, strengthStat);

            // Must always produce at least 1 resource
            expect(yield_).toBeGreaterThanOrEqual(1);
          }
        ),
        { numRuns: 500 }
      );
    });

    it('harvest produces both seeds AND resources (dual output)', () => {
      fc.assert(
        fc.property(
          validSeedAttributesArb,
          luckStatArb,
          fc.integer({ min: 1, max: 10 }), // baseYield
          fc.integer({ min: 0, max: 100 }), // strengthStat
          (parentSeed, luck, baseYield, strengthStat) => {
            // Seeds produced
            const seeds = generateHarvestedSeeds(parentSeed, luck);
            // Resources produced
            const resources = calculateCropYield(parentSeed, baseYield, strengthStat);

            // BOTH must be produced - never only one or the other
            expect(seeds.length).toBeGreaterThanOrEqual(1);
            expect(resources).toBeGreaterThanOrEqual(1);
          }
        ),
        { numRuns: 500 }
      );
    });
  });

  describe('Property 3: Seed Attribute Inheritance Bounds', () => {
    /**
     * **Validates: Requirements 2.4**
     * Harvested seeds have attributes within valid ranges:
     * - yieldMultiplier: [0.8, 1.5]
     * - growthTime: [8, 12]
     * - visualVariant: [0, 7]
     * - RGB channels: [0, 255]
     */
    it('all harvested seeds have yieldMultiplier within [0.8, 1.5]', () => {
      fc.assert(
        fc.property(validSeedAttributesArb, luckStatArb, (parentSeed, luck) => {
          const seeds = generateHarvestedSeeds(parentSeed, luck);

          for (const seed of seeds) {
            expect(seed.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
            expect(seed.yieldMultiplier).toBeLessThanOrEqual(1.5);
          }
        }),
        { numRuns: 500 }
      );
    });

    it('all harvested seeds have growthTime within [8, 12]', () => {
      fc.assert(
        fc.property(validSeedAttributesArb, luckStatArb, (parentSeed, luck) => {
          const seeds = generateHarvestedSeeds(parentSeed, luck);

          for (const seed of seeds) {
            expect(seed.growthTime).toBeGreaterThanOrEqual(8);
            expect(seed.growthTime).toBeLessThanOrEqual(12);
          }
        }),
        { numRuns: 500 }
      );
    });

    it('all harvested seeds have visualVariant within [0, 7]', () => {
      fc.assert(
        fc.property(validSeedAttributesArb, luckStatArb, (parentSeed, luck) => {
          const seeds = generateHarvestedSeeds(parentSeed, luck);

          for (const seed of seeds) {
            expect(seed.visualVariant).toBeGreaterThanOrEqual(0);
            expect(seed.visualVariant).toBeLessThanOrEqual(7);
          }
        }),
        { numRuns: 500 }
      );
    });

    it('all harvested seeds have RGB channels within [0, 255]', () => {
      fc.assert(
        fc.property(validSeedAttributesArb, luckStatArb, (parentSeed, luck) => {
          const seeds = generateHarvestedSeeds(parentSeed, luck);

          for (const seed of seeds) {
            expect(seed.rgbTint.r).toBeGreaterThanOrEqual(0);
            expect(seed.rgbTint.r).toBeLessThanOrEqual(255);
            expect(seed.rgbTint.g).toBeGreaterThanOrEqual(0);
            expect(seed.rgbTint.g).toBeLessThanOrEqual(255);
            expect(seed.rgbTint.b).toBeGreaterThanOrEqual(0);
            expect(seed.rgbTint.b).toBeLessThanOrEqual(255);
          }
        }),
        { numRuns: 500 }
      );
    });

    it('all harvested seeds pass full attribute validation', () => {
      fc.assert(
        fc.property(validSeedAttributesArb, luckStatArb, (parentSeed, luck) => {
          const seeds = generateHarvestedSeeds(parentSeed, luck);

          for (const seed of seeds) {
            expect(isValidSeedAttributes(seed)).toBe(true);
          }
        }),
        { numRuns: 500 }
      );
    });
  });
});
