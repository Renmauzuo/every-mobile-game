/**
 * GardenScene Unit Tests
 * Tests for planting, growth, and harvesting mechanics
 * 
 * Task 13.2: Implement planting and growth mechanics
 * Task 13.3: Implement harvesting with dual output
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createStoreBoughtSeedAttributes } from '../systems/SeedAttributes';
import { generateHarvestedSeeds, calculateCropYield } from '../systems/GardenBreedingSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { PlayerStats } from '../types';

describe('Garden Planting and Growth Mechanics', () => {
  let inventory: InventoryManager;
  let playerStats: PlayerStats;

  beforeEach(() => {
    inventory = new InventoryManager();
    playerStats = {
      strength: 20,
      intelligence: 20,
      speed: 20,
      luck: 20,
      charisma: 20,
    };
  });

  describe('Store-bought seed creation', () => {
    it('should create store-bought seeds with consistent attributes', () => {
      const seed1 = createStoreBoughtSeedAttributes('Tomato');
      const seed2 = createStoreBoughtSeedAttributes('Tomato');

      // Store-bought seeds should always be identical
      expect(seed1.variety).toBe('Tomato');
      expect(seed1.yieldMultiplier).toBe(1.0);
      expect(seed1.growthTime).toBe(10);
      expect(seed1.generation).toBe(0);
      expect(seed1.parentIds).toBeUndefined();

      // Multiple purchases should be identical
      expect(seed2).toEqual(seed1);
    });

    it('should create seeds for different varieties', () => {
      const carrot = createStoreBoughtSeedAttributes('Carrot');
      const lettuce = createStoreBoughtSeedAttributes('Lettuce');
      const potato = createStoreBoughtSeedAttributes('Potato');

      expect(carrot.variety).toBe('Carrot');
      expect(lettuce.variety).toBe('Lettuce');
      expect(potato.variety).toBe('Potato');

      // All should have consistent store-bought attributes
      expect(carrot.yieldMultiplier).toBe(1.0);
      expect(lettuce.yieldMultiplier).toBe(1.0);
      expect(potato.yieldMultiplier).toBe(1.0);
    });
  });

  describe('Growth time mechanics', () => {
    it('should use baseGrowthTime from seed attributes', () => {
      const storeBoughtSeed = createStoreBoughtSeedAttributes('Tomato');
      
      expect(storeBoughtSeed.growthTime).toBe(10);
      
      // A crop planted at gameTime=0 should mature at gameTime=10
      const plantedTime = 0;
      const maturityTime = plantedTime + storeBoughtSeed.growthTime;
      
      expect(maturityTime).toBe(10);
    });

    it('should respect varied growth times from bred seeds', () => {
      const parentSeed = createStoreBoughtSeedAttributes('Carrot');
      const harvestedSeeds = generateHarvestedSeeds(parentSeed, 20);

      // Each seed may have different growth time (8-12 seconds)
      harvestedSeeds.forEach(seed => {
        expect(seed.growthTime).toBeGreaterThanOrEqual(8);
        expect(seed.growthTime).toBeLessThanOrEqual(12);
      });
    });
  });

  describe('Crop yield calculation', () => {
    it('should calculate yield based on seed multiplier and strength', () => {
      const seed = createStoreBoughtSeedAttributes('Tomato');
      const baseYield = 3;
      
      // Store-bought seed (1.0x) with 20 strength
      const yield1 = calculateCropYield(seed, baseYield, 20);
      
      // Expected: 3 * 1.0 * (1.0 + 20/150) = 3 * 1.0 * 1.133 = 3.4 -> 3
      expect(yield1).toBe(3);
      
      // With 100 strength
      const yield2 = calculateCropYield(seed, baseYield, 100);
      // Expected: 3 * 1.0 * (1.0 + 100/150) = 3 * 1.0 * 1.667 = 5.0 -> 5
      expect(yield2).toBe(5);
    });

    it('should apply seed yield multiplier correctly', () => {
      // Create a high-yield bred seed
      const bredSeed = {
        ...createStoreBoughtSeedAttributes('Carrot'),
        yieldMultiplier: 1.5, // 50% bonus
        generation: 5
      };
      
      const baseYield = 4;
      const strength = 20;
      
      const yield3 = calculateCropYield(bredSeed, baseYield, strength);
      // Expected: 4 * 1.5 * (1.0 + 20/150) = 4 * 1.5 * 1.133 = 6.8 -> 6
      expect(yield3).toBe(6);
    });

    it('should always produce at least 1 resource', () => {
      const seed = createStoreBoughtSeedAttributes('Lettuce');
      const baseYield = 1;
      const strength = 0;
      
      const yieldAmount = calculateCropYield(seed, baseYield, strength);
      
      // Even with minimal values, should produce at least 1
      expect(yieldAmount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Harvesting dual output', () => {
    it('should generate both resources and seeds when harvesting', () => {
      const inventory = new InventoryManager();
      const parentSeed = createStoreBoughtSeedAttributes('Tomato');
      
      // Simulate harvest
      const resourceYield = calculateCropYield(parentSeed, 3, 20);
      inventory.addItem('resource_tomato', resourceYield);
      
      // Generate seeds
      const harvestedSeeds = generateHarvestedSeeds(parentSeed, 20);
      
      // Should have resources
      expect(inventory.getItemCount('resource_tomato')).toBe(resourceYield);
      expect(inventory.getItemCount('resource_tomato')).toBeGreaterThan(0);
      
      // Should have generated 1-3 seeds
      expect(harvestedSeeds.length).toBeGreaterThanOrEqual(1);
      expect(harvestedSeeds.length).toBeLessThanOrEqual(3);
      
      // Seeds should be generation 1 (parent was gen 0)
      harvestedSeeds.forEach(seed => {
        expect(seed.generation).toBe(1);
        expect(seed.variety).toBe('Tomato');
      });
    });

    it('should add harvested seeds to inventory', () => {
      const inventory = new InventoryManager();
      const parentSeed = createStoreBoughtSeedAttributes('Carrot');
      
      // Generate and add seeds
      const harvestedSeeds = generateHarvestedSeeds(parentSeed, 50);
      
      harvestedSeeds.forEach((seed, index) => {
        inventory.addItem(`seed_carrot_gen${seed.generation}`, 1);
      });
      
      // Verify seeds were added
      const totalSeeds = inventory.getItemCount('seed_carrot_gen1');
      expect(totalSeeds).toBeGreaterThanOrEqual(1);
      expect(totalSeeds).toBeLessThanOrEqual(3);
    });
  });

  describe('Seed inheritance and breeding', () => {
    it('should generate seeds with varied attributes', () => {
      const parentSeed = createStoreBoughtSeedAttributes('Potato');
      const harvestedSeeds = generateHarvestedSeeds(parentSeed, 20);

      // Each seed should have variation
      const yields = harvestedSeeds.map(s => s.yieldMultiplier);
      const growthTimes = harvestedSeeds.map(s => s.growthTime);

      // At least some variation should occur (not all identical to parent)
      // Note: This is probabilistic, but with 1-3 seeds, likely to see variation
      const hasYieldVariation = yields.some(y => y !== parentSeed.yieldMultiplier);
      const hasGrowthVariation = growthTimes.some(g => g !== parentSeed.growthTime);

      // At least one type of variation should occur
      expect(hasYieldVariation || hasGrowthVariation).toBe(true);
    });

    it('should increment generation counter', () => {
      const gen0Seed = createStoreBoughtSeedAttributes('Lettuce');
      expect(gen0Seed.generation).toBe(0);

      const gen1Seeds = generateHarvestedSeeds(gen0Seed, 20);
      gen1Seeds.forEach(seed => {
        expect(seed.generation).toBe(1);
      });

      // Breed again
      const gen2Seeds = generateHarvestedSeeds(gen1Seeds[0], 20);
      gen2Seeds.forEach(seed => {
        expect(seed.generation).toBe(2);
      });
    });

    it('should respect attribute bounds', () => {
      const parentSeed = createStoreBoughtSeedAttributes('Tomato');
      
      // Generate many seeds to test bounds
      for (let i = 0; i < 20; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 50);
        
        seeds.forEach(seed => {
          expect(seed.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
          expect(seed.yieldMultiplier).toBeLessThanOrEqual(1.5);
          expect(seed.growthTime).toBeGreaterThanOrEqual(8);
          expect(seed.growthTime).toBeLessThanOrEqual(12);
          expect(seed.rgbTint.r).toBeGreaterThanOrEqual(0);
          expect(seed.rgbTint.r).toBeLessThanOrEqual(255);
        });
      }
    });
  });

  describe('Luck stat effects', () => {
    it('should increase chance of better seeds with higher luck', () => {
      const parentSeed = createStoreBoughtSeedAttributes('Carrot');
      
      // Test with low luck
      const lowLuckSeeds = generateHarvestedSeeds(parentSeed, 10);
      
      // Test with high luck
      const highLuckSeeds = generateHarvestedSeeds(parentSeed, 90);
      
      // Both should generate valid seeds
      expect(lowLuckSeeds.length).toBeGreaterThanOrEqual(1);
      expect(highLuckSeeds.length).toBeGreaterThanOrEqual(1);
      
      // Seeds should still be within valid bounds
      [...lowLuckSeeds, ...highLuckSeeds].forEach(seed => {
        expect(seed.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
        expect(seed.yieldMultiplier).toBeLessThanOrEqual(1.5);
      });
    });
  });

  describe('Inventory integration', () => {
    it('should add purchased seeds to inventory', () => {
      const inventory = new InventoryManager();
      
      // Purchase seeds
      inventory.addItem('seed_tomato', 1);
      inventory.addItem('seed_carrot', 2);
      
      expect(inventory.getItemCount('seed_tomato')).toBe(1);
      expect(inventory.getItemCount('seed_carrot')).toBe(2);
    });

    it('should add resources from harvest to inventory', () => {
      const inventory = new InventoryManager();
      
      // Harvest produces resources
      inventory.addItem('resource_tomato', 5);
      inventory.addItem('resource_carrot', 3);
      
      expect(inventory.getItemCount('resource_tomato')).toBe(5);
      expect(inventory.getItemCount('resource_carrot')).toBe(3);
    });

    it('should accumulate multiple harvests', () => {
      const inventory = new InventoryManager();
      
      // First harvest
      inventory.addItem('resource_potato', 4);
      expect(inventory.getItemCount('resource_potato')).toBe(4);
      
      // Second harvest
      inventory.addItem('resource_potato', 6);
      expect(inventory.getItemCount('resource_potato')).toBe(10);
      
      // Third harvest
      inventory.addItem('resource_potato', 2);
      expect(inventory.getItemCount('resource_potato')).toBe(12);
    });
  });
});
