/**
 * Unit tests for SeedAttributes data structure
 * Tests validation, factory methods, and bounds checking
 */

import { describe, it, expect } from 'vitest';
import {
  validateSeedAttributes,
  createStoreBoughtSeedAttributes,
  createCustomSeedAttributes,
  isValidSeedAttributes,
  seedAttributesEqual,
  calculateSeedQualityScore,
  SEED_ATTRIBUTE_BOUNDS,
  STORE_BOUGHT_DEFAULTS,
} from './SeedAttributes';
import { SeedAttributes } from '../types';

describe('SeedAttributes', () => {
  describe('createStoreBoughtSeedAttributes', () => {
    it('should create seed with standard consistent attributes', () => {
      const seed = createStoreBoughtSeedAttributes('Tomato');

      expect(seed.variety).toBe('Tomato');
      expect(seed.yieldMultiplier).toBe(1.0);
      expect(seed.growthTime).toBe(10);
      expect(seed.visualVariant).toBe(0);
      expect(seed.rgbTint).toEqual({ r: 128, g: 128, b: 128 });
      expect(seed.generation).toBe(0);
      expect(seed.parentIds).toBeUndefined();
    });

    it('should create identical seeds for same variety', () => {
      const seed1 = createStoreBoughtSeedAttributes('Carrot');
      const seed2 = createStoreBoughtSeedAttributes('Carrot');

      expect(seedAttributesEqual(seed1, seed2)).toBe(true);
    });

    it('should create seeds with different varieties', () => {
      const tomato = createStoreBoughtSeedAttributes('Tomato');
      const carrot = createStoreBoughtSeedAttributes('Carrot');

      expect(tomato.variety).toBe('Tomato');
      expect(carrot.variety).toBe('Carrot');
      expect(seedAttributesEqual(tomato, carrot)).toBe(false);
    });
  });

  describe('validateSeedAttributes', () => {
    it('should clamp yield multiplier to valid range', () => {
      const tooLow: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 0.5, // Below min 0.8
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const validated = validateSeedAttributes(tooLow);
      expect(validated.yieldMultiplier).toBe(SEED_ATTRIBUTE_BOUNDS.YIELD_MULTIPLIER.MIN);

      const tooHigh: SeedAttributes = {
        ...tooLow,
        yieldMultiplier: 2.0, // Above max 1.5
      };

      const validated2 = validateSeedAttributes(tooHigh);
      expect(validated2.yieldMultiplier).toBe(SEED_ATTRIBUTE_BOUNDS.YIELD_MULTIPLIER.MAX);
    });

    it('should clamp growth time to valid range', () => {
      const tooFast: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 5, // Below min 8
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const validated = validateSeedAttributes(tooFast);
      expect(validated.growthTime).toBe(SEED_ATTRIBUTE_BOUNDS.GROWTH_TIME.MIN);

      const tooSlow: SeedAttributes = {
        ...tooFast,
        growthTime: 20, // Above max 12
      };

      const validated2 = validateSeedAttributes(tooSlow);
      expect(validated2.growthTime).toBe(SEED_ATTRIBUTE_BOUNDS.GROWTH_TIME.MAX);
    });

    it('should clamp visual variant to valid range', () => {
      const negative: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: -1, // Below min 0
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      const validated = validateSeedAttributes(negative);
      expect(validated.visualVariant).toBe(0);

      const tooHigh: SeedAttributes = {
        ...negative,
        visualVariant: 10, // Above max 7
      };

      const validated2 = validateSeedAttributes(tooHigh);
      expect(validated2.visualVariant).toBe(7);
    });

    it('should clamp RGB values to valid range', () => {
      const invalid: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: -10, g: 300, b: 128 },
        generation: 0,
      };

      const validated = validateSeedAttributes(invalid);
      expect(validated.rgbTint.r).toBe(0);
      expect(validated.rgbTint.g).toBe(255);
      expect(validated.rgbTint.b).toBe(128);
    });

    it('should floor visual variant and RGB to integers', () => {
      const floats: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 3.7,
        rgbTint: { r: 128.9, g: 64.2, b: 200.5 },
        generation: 0,
      };

      const validated = validateSeedAttributes(floats);
      expect(validated.visualVariant).toBe(3);
      expect(validated.rgbTint.r).toBe(128);
      expect(validated.rgbTint.g).toBe(64);
      expect(validated.rgbTint.b).toBe(200);
    });

    it('should preserve valid parentIds', () => {
      const withParents: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.2,
        growthTime: 9,
        visualVariant: 2,
        rgbTint: { r: 150, g: 100, b: 200 },
        generation: 3,
        parentIds: ['parent-1', 'parent-2'],
      };

      const validated = validateSeedAttributes(withParents);
      expect(validated.parentIds).toEqual(['parent-1', 'parent-2']);
    });

    it('should preserve undefined parentIds', () => {
      const noParents: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
        parentIds: undefined,
      };

      const validated = validateSeedAttributes(noParents);
      expect(validated.parentIds).toBeUndefined();
    });
  });

  describe('isValidSeedAttributes', () => {
    it('should return true for valid attributes', () => {
      const valid = createStoreBoughtSeedAttributes('Tomato');
      expect(isValidSeedAttributes(valid)).toBe(true);
    });

    it('should return false for invalid yield multiplier', () => {
      const invalid: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 2.0, // Above max
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      expect(isValidSeedAttributes(invalid)).toBe(false);
    });

    it('should return false for invalid growth time', () => {
      const invalid: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 5, // Below min
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      expect(isValidSeedAttributes(invalid)).toBe(false);
    });

    it('should return false for invalid visual variant', () => {
      const invalid: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 10, // Above max
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };

      expect(isValidSeedAttributes(invalid)).toBe(false);
    });

    it('should return false for invalid RGB values', () => {
      const invalid: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: -1, g: 128, b: 128 },
        generation: 0,
      };

      expect(isValidSeedAttributes(invalid)).toBe(false);
    });

    it('should return false for negative generation', () => {
      const invalid: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: -1,
      };

      expect(isValidSeedAttributes(invalid)).toBe(false);
    });

    it('should return false for malformed parentIds', () => {
      const invalid: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 1,
        parentIds: ['only-one'] as any, // Should be array of 2
      };

      expect(isValidSeedAttributes(invalid)).toBe(false);
    });
  });

  describe('createCustomSeedAttributes', () => {
    it('should create seed with custom values', () => {
      const custom = createCustomSeedAttributes({
        variety: 'SuperTomato',
        yieldMultiplier: 1.4,
        growthTime: 8,
        visualVariant: 5,
        rgbTint: { r: 255, g: 0, b: 0 },
        generation: 3,
        parentIds: ['parent-a', 'parent-b'],
      });

      expect(custom.variety).toBe('SuperTomato');
      expect(custom.yieldMultiplier).toBe(1.4);
      expect(custom.growthTime).toBe(8);
      expect(custom.visualVariant).toBe(5);
      expect(custom.rgbTint).toEqual({ r: 255, g: 0, b: 0 });
      expect(custom.generation).toBe(3);
      expect(custom.parentIds).toEqual(['parent-a', 'parent-b']);
    });

    it('should use defaults for missing values', () => {
      const custom = createCustomSeedAttributes({
        variety: 'Carrot',
      });

      expect(custom.variety).toBe('Carrot');
      expect(custom.yieldMultiplier).toBe(STORE_BOUGHT_DEFAULTS.YIELD_MULTIPLIER);
      expect(custom.growthTime).toBe(STORE_BOUGHT_DEFAULTS.GROWTH_TIME);
      expect(custom.visualVariant).toBe(STORE_BOUGHT_DEFAULTS.VISUAL_VARIANT);
      expect(custom.rgbTint).toEqual(STORE_BOUGHT_DEFAULTS.RGB_TINT);
      expect(custom.generation).toBe(STORE_BOUGHT_DEFAULTS.GENERATION);
    });

    it('should validate and clamp custom values', () => {
      const custom = createCustomSeedAttributes({
        variety: 'Test',
        yieldMultiplier: 5.0, // Will be clamped to 1.5
        growthTime: 1, // Will be clamped to 8
        visualVariant: 100, // Will be clamped to 7
        rgbTint: { r: 500, g: -100, b: 128 }, // Will be clamped
      });

      expect(custom.yieldMultiplier).toBe(1.5);
      expect(custom.growthTime).toBe(8);
      expect(custom.visualVariant).toBe(7);
      expect(custom.rgbTint).toEqual({ r: 255, g: 0, b: 128 });
    });
  });

  describe('seedAttributesEqual', () => {
    it('should return true for identical seeds', () => {
      const seed1 = createStoreBoughtSeedAttributes('Tomato');
      const seed2 = createStoreBoughtSeedAttributes('Tomato');

      expect(seedAttributesEqual(seed1, seed2)).toBe(true);
    });

    it('should return false for different varieties', () => {
      const seed1 = createStoreBoughtSeedAttributes('Tomato');
      const seed2 = createStoreBoughtSeedAttributes('Carrot');

      expect(seedAttributesEqual(seed1, seed2)).toBe(false);
    });

    it('should return false for different yield multipliers', () => {
      const seed1 = createCustomSeedAttributes({ variety: 'Test', yieldMultiplier: 1.0 });
      const seed2 = createCustomSeedAttributes({ variety: 'Test', yieldMultiplier: 1.2 });

      expect(seedAttributesEqual(seed1, seed2)).toBe(false);
    });

    it('should return false for different RGB tints', () => {
      const seed1 = createCustomSeedAttributes({ variety: 'Test', rgbTint: { r: 255, g: 0, b: 0 } });
      const seed2 = createCustomSeedAttributes({ variety: 'Test', rgbTint: { r: 0, g: 255, b: 0 } });

      expect(seedAttributesEqual(seed1, seed2)).toBe(false);
    });

    it('should handle parentIds correctly', () => {
      const seed1 = createCustomSeedAttributes({ variety: 'Test' }); // No parents
      const seed2 = createCustomSeedAttributes({ variety: 'Test', parentIds: ['a', 'b'] });
      const seed3 = createCustomSeedAttributes({ variety: 'Test', parentIds: ['a', 'b'] });

      expect(seedAttributesEqual(seed1, seed2)).toBe(false);
      expect(seedAttributesEqual(seed2, seed3)).toBe(true);
    });
  });

  describe('calculateSeedQualityScore', () => {
    it('should give store-bought seed a baseline score', () => {
      const storeSeed = createStoreBoughtSeedAttributes('Tomato');
      const score = calculateSeedQualityScore(storeSeed);

      // Store-bought has yield=1.0, growth=10, gen=0
      // Should get mid-range score
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(200);
    });

    it('should give higher score for better yield', () => {
      const lowYield = createCustomSeedAttributes({ variety: 'Test', yieldMultiplier: 0.8 });
      const highYield = createCustomSeedAttributes({ variety: 'Test', yieldMultiplier: 1.5 });

      const lowScore = calculateSeedQualityScore(lowYield);
      const highScore = calculateSeedQualityScore(highYield);

      expect(highScore).toBeGreaterThan(lowScore);
    });

    it('should give higher score for faster growth', () => {
      const slow = createCustomSeedAttributes({ variety: 'Test', growthTime: 12 });
      const fast = createCustomSeedAttributes({ variety: 'Test', growthTime: 8 });

      const slowScore = calculateSeedQualityScore(slow);
      const fastScore = calculateSeedQualityScore(fast);

      expect(fastScore).toBeGreaterThan(slowScore);
    });

    it('should add bonus for generation depth', () => {
      const gen0 = createCustomSeedAttributes({ variety: 'Test', generation: 0 });
      const gen5 = createCustomSeedAttributes({ variety: 'Test', generation: 5 });

      const score0 = calculateSeedQualityScore(gen0);
      const score5 = calculateSeedQualityScore(gen5);

      // Gen 5 should have +25 points (5 * 5)
      expect(score5).toBe(score0 + 25);
    });

    it('should give perfect seed highest score', () => {
      const perfect = createCustomSeedAttributes({
        variety: 'Perfect',
        yieldMultiplier: 1.5,
        growthTime: 8,
        generation: 10,
      });

      const score = calculateSeedQualityScore(perfect);

      // Perfect yield (100) + perfect growth (50) + gen bonus (50) = 200
      expect(score).toBe(200);
    });

    it('should give worst seed lowest score', () => {
      const worst = createCustomSeedAttributes({
        variety: 'Worst',
        yieldMultiplier: 0.8,
        growthTime: 12,
        generation: 0,
      });

      const score = calculateSeedQualityScore(worst);

      // Worst yield (0) + worst growth (0) + no gen bonus (0) = 0
      expect(score).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle extreme float precision in validation', () => {
      const seed: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.23456789123456789,
        growthTime: 9.87654321,
        visualVariant: 3.14159,
        rgbTint: { r: 127.999, g: 64.001, b: 200.5 },
        generation: 0,
      };

      const validated = validateSeedAttributes(seed);
      
      // Should preserve float precision for yield and growth
      expect(validated.yieldMultiplier).toBeCloseTo(1.23456789123456789, 10);
      expect(validated.growthTime).toBeCloseTo(9.87654321, 10);
      
      // Should floor integers
      expect(validated.visualVariant).toBe(3);
      expect(validated.rgbTint.r).toBe(127);
      expect(validated.rgbTint.g).toBe(64);
      expect(validated.rgbTint.b).toBe(200);
    });

    it('should handle very large generation numbers', () => {
      const highGen = createCustomSeedAttributes({
        variety: 'Test',
        generation: 1000000,
      });

      expect(highGen.generation).toBe(1000000);
      expect(isValidSeedAttributes(highGen)).toBe(true);
    });

    it('should handle RGB at exact boundaries', () => {
      const boundaries: SeedAttributes = {
        variety: 'Test',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 0, g: 255, b: 128 },
        generation: 0,
      };

      expect(isValidSeedAttributes(boundaries)).toBe(true);
      
      const validated = validateSeedAttributes(boundaries);
      expect(validated.rgbTint).toEqual({ r: 0, g: 255, b: 128 });
    });
  });
});
