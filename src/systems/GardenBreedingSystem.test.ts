/**
 * Unit tests for Garden Breeding System
 * Tests seed inheritance, breeding logic, and attribute variation
 */

import { describe, it, expect } from 'vitest';
import {
  generateHarvestedSeeds,
  createStoreBoughtSeed,
  createHarvestedSeed,
  calculateCropYield,
} from './GardenBreedingSystem';
import { SeedAttributes } from '../types';

describe('GardenBreedingSystem', () => {
  describe('generateHarvestedSeeds', () => {
    it('should generate 1-3 seeds per harvest', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const seeds = generateHarvestedSeeds(parentSeed, 50);
      
      expect(seeds.length).toBeGreaterThanOrEqual(1);
      expect(seeds.length).toBeLessThanOrEqual(3);
    });

    it('should inherit variety from parent', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Carrot',
        yieldMultiplier: 1.2,
        growthTime: 9,
        visualVariant: 3,
        rgbTint: { r: 200, g: 100, b: 50 },
        generation: 2,
      };

      const seeds = generateHarvestedSeeds(parentSeed, 50);
      
      seeds.forEach(seed => {
        expect(seed.variety).toBe('Carrot');
      });
    });

    it('should clamp yieldMultiplier to [0.8, 1.5]', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.5, // At max
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      // Run multiple times to test variation
      for (let i = 0; i < 20; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 0);
        seeds.forEach(seed => {
          expect(seed.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
          expect(seed.yieldMultiplier).toBeLessThanOrEqual(1.5);
        });
      }
    });

    it('should clamp growthTime to [8, 12]', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 8, // At min
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      // Run multiple times to test variation
      for (let i = 0; i < 20; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 0);
        seeds.forEach(seed => {
          expect(seed.growthTime).toBeGreaterThanOrEqual(8);
          expect(seed.growthTime).toBeLessThanOrEqual(12);
        });
      }
    });

    it('should clamp RGB values to [0, 255]', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 255, g: 0, b: 128 }, // At extremes
        generation: 0,
      };

      // Run multiple times to test variation
      for (let i = 0; i < 20; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 0);
        seeds.forEach(seed => {
          expect(seed.rgbTint.r).toBeGreaterThanOrEqual(0);
          expect(seed.rgbTint.r).toBeLessThanOrEqual(255);
          expect(seed.rgbTint.g).toBeGreaterThanOrEqual(0);
          expect(seed.rgbTint.g).toBeLessThanOrEqual(255);
          expect(seed.rgbTint.b).toBeGreaterThanOrEqual(0);
          expect(seed.rgbTint.b).toBeLessThanOrEqual(255);
        });
      }
    });

    it('should increment generation counter', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 3,
      };

      const seeds = generateHarvestedSeeds(parentSeed, 50);
      
      seeds.forEach(seed => {
        expect(seed.generation).toBe(4);
      });
    });

    it('should apply luck bonus with high luck stat', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      // With 100% luck, should always get at least one lucky seed
      let foundLuckyBonus = false;
      
      // Run multiple times to ensure luck bonus triggers
      for (let i = 0; i < 10; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 100);
        
        // Check if any seed got the lucky bonus
        const hasHighYield = seeds.some(seed => seed.yieldMultiplier > 1.05);
        if (hasHighYield) {
          foundLuckyBonus = true;
          break;
        }
      }
      
      expect(foundLuckyBonus).toBe(true);
    });

    it('should not apply luck bonus with zero luck', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      // With 0% luck, should never get lucky bonus (beyond natural variation)
      for (let i = 0; i < 10; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 0);
        
        // Natural variation is ±0.15, so max without luck bonus should be ~1.15
        // Lucky bonus adds +0.1, so we check no seed exceeds natural variation significantly
        seeds.forEach(seed => {
          // Allow for natural variation but not the +0.1 lucky bonus
          expect(seed.yieldMultiplier).toBeLessThanOrEqual(1.16);
        });
      }
    });

    it('should preserve visual variant mostly, with 10% mutation chance', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 5,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      let sameVariantCount = 0;
      let totalSeeds = 0;

      // Run multiple times to test the 10% mutation rate
      for (let i = 0; i < 50; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 50);
        seeds.forEach(seed => {
          totalSeeds++;
          if (seed.visualVariant === 5) {
            sameVariantCount++;
          }
        });
      }

      // Should be roughly 90% same variant (allowing for randomness)
      const sameVariantRatio = sameVariantCount / totalSeeds;
      expect(sameVariantRatio).toBeGreaterThan(0.75); // Allow some variance
      expect(sameVariantRatio).toBeLessThan(1.0);
    });
  });

  describe('createStoreBoughtSeed', () => {
    it('should create seed with standard attributes', () => {
      const seed = createStoreBoughtSeed('Carrot', 'resource_carrot');

      expect(seed.name).toBe('Carrot Seeds');
      expect(seed.baseResourceId).toBe('resource_carrot');
      expect(seed.attributes.variety).toBe('Carrot');
      expect(seed.attributes.yieldMultiplier).toBe(1.0);
      expect(seed.attributes.growthTime).toBe(10);
      expect(seed.attributes.visualVariant).toBe(0);
      expect(seed.attributes.generation).toBe(0);
      expect(seed.attributes.parentIds).toBeUndefined();
    });

    it('should generate unique IDs', () => {
      const seed1 = createStoreBoughtSeed('Tomato', 'resource_tomato');
      const seed2 = createStoreBoughtSeed('Tomato', 'resource_tomato');

      expect(seed1.id).not.toBe(seed2.id);
    });

    it('should have neutral RGB tint', () => {
      const seed = createStoreBoughtSeed('Lettuce', 'resource_lettuce');

      expect(seed.attributes.rgbTint.r).toBe(128);
      expect(seed.attributes.rgbTint.g).toBe(128);
      expect(seed.attributes.rgbTint.b).toBe(128);
    });
  });

  describe('createHarvestedSeed', () => {
    it('should create seed with given attributes', () => {
      const attributes: SeedAttributes = {
        variety: 'SuperTomato',
        yieldMultiplier: 1.4,
        growthTime: 8.5,
        visualVariant: 3,
        rgbTint: { r: 200, g: 50, b: 50 },
        generation: 5,
      };

      const seed = createHarvestedSeed(attributes, 'resource_tomato');

      expect(seed.name).toBe('SuperTomato Seeds (Gen 5)');
      expect(seed.baseResourceId).toBe('resource_tomato');
      expect(seed.attributes).toEqual(attributes);
    });

    it('should generate unique IDs', () => {
      const attributes: SeedAttributes = {
        variety: 'Carrot',
        yieldMultiplier: 1.2,
        growthTime: 9,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 2,
      };

      const seed1 = createHarvestedSeed(attributes, 'resource_carrot');
      const seed2 = createHarvestedSeed(attributes, 'resource_carrot');

      expect(seed1.id).not.toBe(seed2.id);
    });
  });

  describe('calculateCropYield', () => {
    it('should calculate base yield correctly', () => {
      const attributes: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const yield1 = calculateCropYield(attributes, 5, 0);
      expect(yield1).toBe(5); // 5 * 1.0 * 1.0 = 5
    });

    it('should apply seed yield multiplier', () => {
      const attributes: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.5,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const yield1 = calculateCropYield(attributes, 10, 0);
      expect(yield1).toBe(15); // 10 * 1.5 * 1.0 = 15
    });

    it('should apply strength stat multiplier', () => {
      const attributes: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const yieldLowStr = calculateCropYield(attributes, 10, 0);
      const yieldMidStr = calculateCropYield(attributes, 10, 50);
      const yieldHighStr = calculateCropYield(attributes, 10, 100);

      expect(yieldLowStr).toBe(10); // 10 * 1.0 * 1.0 = 10
      expect(yieldMidStr).toBe(13); // 10 * 1.0 * 1.33 = 13.3 -> 13
      expect(yieldHighStr).toBe(16); // 10 * 1.0 * 1.67 = 16.7 -> 16
    });

    it('should combine seed and strength multipliers', () => {
      const attributes: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.5,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const yield1 = calculateCropYield(attributes, 10, 100);
      // 10 * 1.5 * (1 + 100/150) = 10 * 1.5 * 1.6666... = 24.999 -> 24
      expect(yield1).toBe(24);
    });

    it('should always yield at least 1 resource', () => {
      const attributes: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 0.8,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      // Even with low base and multiplier, should yield at least 1
      const yield1 = calculateCropYield(attributes, 1, 0);
      expect(yield1).toBeGreaterThanOrEqual(1);
    });
  });
});
