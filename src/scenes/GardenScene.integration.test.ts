/**
 * GardenScene Integration Tests
 * End-to-end tests for complete planting → growth → harvest workflow
 * 
 * Task 13.2: Full workflow integration test
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createStoreBoughtSeedAttributes } from '../systems/SeedAttributes';
import { generateHarvestedSeeds, calculateCropYield } from '../systems/GardenBreedingSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { PlayerStats } from '../types';

describe('Garden Scene - Complete Planting to Harvest Workflow', () => {
  let inventory: InventoryManager;
  let playerStats: PlayerStats;
  let playerCoins: number;

  beforeEach(() => {
    inventory = new InventoryManager();
    playerStats = {
      strength: 20,
      intelligence: 20,
      speed: 20,
      luck: 20,
      charisma: 20,
    };
    playerCoins = 100;
  });

  it('should complete full workflow: purchase → plant → grow → harvest', () => {
    // Step 1: Purchase seeds from shop
    const seedPrice = 10;
    expect(playerCoins).toBe(100);
    
    playerCoins -= seedPrice;
    expect(playerCoins).toBe(90);
    
    // Create store-bought seed
    const seed = createStoreBoughtSeedAttributes('Carrot');
    inventory.addItem('seed_carrot', 1);
    
    expect(inventory.getItemCount('seed_carrot')).toBe(1);
    expect(seed.generation).toBe(0); // Store-bought is Gen 0
    expect(seed.yieldMultiplier).toBe(1.0); // Standard yield
    expect(seed.growthTime).toBe(10); // Standard growth time
    
    // Step 2: Plant seed (simulated)
    const plantedTime = 0;
    const maturityTime = plantedTime + seed.growthTime;
    
    expect(maturityTime).toBe(10);
    
    // Step 3: Growth stages (simulated)
    const gameTime = 10; // Crop is now mature
    const isMatured = gameTime >= maturityTime;
    
    expect(isMatured).toBe(true);
    
    // Step 4: Harvest crop
    const baseYield = 3; // Carrot base yield
    const resourceYield = calculateCropYield(seed, baseYield, playerStats.strength);
    
    expect(resourceYield).toBeGreaterThan(0);
    
    // Add resources to inventory
    inventory.addItem('resource_carrot', resourceYield);
    expect(inventory.getItemCount('resource_carrot')).toBe(resourceYield);
    
    // Generate harvested seeds
    const harvestedSeeds = generateHarvestedSeeds(seed, playerStats.luck);
    
    expect(harvestedSeeds.length).toBeGreaterThanOrEqual(1);
    expect(harvestedSeeds.length).toBeLessThanOrEqual(3);
    
    // Add seeds to inventory
    harvestedSeeds.forEach((harvestedSeed, index) => {
      inventory.addItem(`seed_carrot_gen${harvestedSeed.generation}`, 1);
      
      // Verify seed attributes
      expect(harvestedSeed.variety).toBe('Carrot');
      expect(harvestedSeed.generation).toBe(1); // First generation
      expect(harvestedSeed.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
      expect(harvestedSeed.yieldMultiplier).toBeLessThanOrEqual(1.5);
    });
    
    // Verify we have both resources AND seeds
    expect(inventory.getItemCount('resource_carrot')).toBeGreaterThan(0);
    expect(inventory.getItemCount('seed_carrot_gen1')).toBeGreaterThan(0);
  });

  it('should demonstrate selective breeding over multiple generations', () => {
    // Start with store-bought seed (Gen 0)
    let currentSeed = createStoreBoughtSeedAttributes('Tomato');
    expect(currentSeed.generation).toBe(0);
    expect(currentSeed.yieldMultiplier).toBe(1.0);
    
    // Breed for 3 generations
    for (let gen = 1; gen <= 3; gen++) {
      // Harvest and generate new seeds
      const harvestedSeeds = generateHarvestedSeeds(currentSeed, 50); // Medium luck
      
      // All should be next generation
      harvestedSeeds.forEach(seed => {
        expect(seed.generation).toBe(gen);
        expect(seed.variety).toBe('Tomato');
      });
      
      // Select best seed for next generation (highest yield)
      currentSeed = harvestedSeeds.reduce((best, seed) => 
        seed.yieldMultiplier > best.yieldMultiplier ? seed : best
      );
      
      console.log(`Gen ${gen}: yield=${currentSeed.yieldMultiplier.toFixed(3)}, growth=${currentSeed.growthTime.toFixed(1)}s`);
    }
    
    // After 3 generations of selection, should have some improvement
    expect(currentSeed.generation).toBe(3);
    // Yield could be better or worse than starting (random), but within bounds
    expect(currentSeed.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
    expect(currentSeed.yieldMultiplier).toBeLessThanOrEqual(1.5);
  });

  it('should demonstrate impact of player stats on yield', () => {
    const seed = createStoreBoughtSeedAttributes('Potato');
    const baseYield = 5; // Potato base yield
    
    // Low strength
    const lowStrengthStats: PlayerStats = { ...playerStats, strength: 10 };
    const yieldAmountLow = calculateCropYield(seed, baseYield, lowStrengthStats.strength);
    
    // Medium strength
    const medStrengthStats: PlayerStats = { ...playerStats, strength: 50 };
    const yieldAmountMed = calculateCropYield(seed, baseYield, medStrengthStats.strength);
    
    // High strength
    const highStrengthStats: PlayerStats = { ...playerStats, strength: 100 };
    const yieldAmountHigh = calculateCropYield(seed, baseYield, highStrengthStats.strength);
    
    // Higher strength should produce equal or better yields
    expect(yieldAmountMed).toBeGreaterThanOrEqual(yieldAmountLow);
    expect(yieldAmountHigh).toBeGreaterThanOrEqual(yieldAmountMed);
    
    console.log(`Yield progression: ${yieldAmountLow} → ${yieldAmountMed} → ${yieldAmountHigh}`);
  });

  it('should track multiple crops in parallel', () => {
    // Plant 4 different crop types
    const crops = [
      { id: 'carrot', seed: createStoreBoughtSeedAttributes('Carrot'), baseYield: 3 },
      { id: 'tomato', seed: createStoreBoughtSeedAttributes('Tomato'), baseYield: 4 },
      { id: 'lettuce', seed: createStoreBoughtSeedAttributes('Lettuce'), baseYield: 2 },
      { id: 'potato', seed: createStoreBoughtSeedAttributes('Potato'), baseYield: 5 },
    ];
    
    // Simulate planting and harvesting all
    crops.forEach(crop => {
      // Harvest
      const yieldAmount = calculateCropYield(crop.seed, crop.baseYield, playerStats.strength);
      inventory.addItem(`resource_${crop.id}`, yieldAmount);
      
      // Generate seeds
      const seeds = generateHarvestedSeeds(crop.seed, playerStats.luck);
      seeds.forEach(seed => {
        inventory.addItem(`seed_${crop.id}_gen1`, 1);
      });
    });
    
    // Verify all resources collected
    expect(inventory.getItemCount('resource_carrot')).toBeGreaterThan(0);
    expect(inventory.getItemCount('resource_tomato')).toBeGreaterThan(0);
    expect(inventory.getItemCount('resource_lettuce')).toBeGreaterThan(0);
    expect(inventory.getItemCount('resource_potato')).toBeGreaterThan(0);
    
    // Verify all seeds generated
    expect(inventory.getItemCount('seed_carrot_gen1')).toBeGreaterThan(0);
    expect(inventory.getItemCount('seed_tomato_gen1')).toBeGreaterThan(0);
    expect(inventory.getItemCount('seed_lettuce_gen1')).toBeGreaterThan(0);
    expect(inventory.getItemCount('seed_potato_gen1')).toBeGreaterThan(0);
  });

  it('should demonstrate coin economy', () => {
    const seedPrices = {
      carrot: 10,
      tomato: 15,
      lettuce: 8,
      potato: 20,
    };
    
    let coins = 100;
    
    // Purchase sequence
    coins -= seedPrices.carrot;
    expect(coins).toBe(90);
    inventory.addItem('seed_carrot', 1);
    
    coins -= seedPrices.lettuce;
    expect(coins).toBe(82);
    inventory.addItem('seed_lettuce', 1);
    
    coins -= seedPrices.tomato;
    expect(coins).toBe(67);
    inventory.addItem('seed_tomato', 1);
    
    // Try to buy potato (20 coins)
    coins -= seedPrices.potato;
    expect(coins).toBe(47);
    inventory.addItem('seed_potato', 1);
    
    // Try to buy another potato
    coins -= seedPrices.potato;
    expect(coins).toBe(27);
    inventory.addItem('seed_potato', 1);
    
    // Try to buy another potato (should fail - only 27 coins left)
    const canAfford = coins >= seedPrices.potato;
    expect(canAfford).toBe(true); // 27 >= 20, so actually can afford
    
    coins -= seedPrices.potato;
    expect(coins).toBe(7);
    
    // Now definitely can't afford another potato
    const canAffordNow = coins >= seedPrices.potato;
    expect(canAffordNow).toBe(false); // 7 < 20
  });

  it('should accumulate resources over multiple harvests', () => {
    const seed = createStoreBoughtSeedAttributes('Carrot');
    const baseYield = 3;
    
    // First harvest
    let yieldAmount1 = calculateCropYield(seed, baseYield, playerStats.strength);
    inventory.addItem('resource_carrot', yieldAmount1);
    
    // Second harvest (same seed type)
    let yieldAmount2 = calculateCropYield(seed, baseYield, playerStats.strength);
    inventory.addItem('resource_carrot', yieldAmount2);
    
    // Third harvest
    let yieldAmount3 = calculateCropYield(seed, baseYield, playerStats.strength);
    inventory.addItem('resource_carrot', yieldAmount3);
    
    // Total should be sum of all yields
    const expectedTotal = yieldAmount1 + yieldAmount2 + yieldAmount3;
    expect(inventory.getItemCount('resource_carrot')).toBe(expectedTotal);
    expect(inventory.getItemCount('resource_carrot')).toBeGreaterThanOrEqual(3); // At least 1 per harvest
  });

  it('should validate seed attribute bounds after multiple breeding generations', () => {
    let seed = createStoreBoughtSeedAttributes('Lettuce');
    
    // Breed for many generations to ensure bounds are respected
    for (let i = 0; i < 10; i++) {
      const seeds = generateHarvestedSeeds(seed, 50);
      
      // Check all seeds are within bounds
      seeds.forEach(s => {
        expect(s.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
        expect(s.yieldMultiplier).toBeLessThanOrEqual(1.5);
        expect(s.growthTime).toBeGreaterThanOrEqual(8);
        expect(s.growthTime).toBeLessThanOrEqual(12);
        expect(s.visualVariant).toBeGreaterThanOrEqual(0);
        expect(s.visualVariant).toBeLessThanOrEqual(7);
        expect(s.rgbTint.r).toBeGreaterThanOrEqual(0);
        expect(s.rgbTint.r).toBeLessThanOrEqual(255);
        expect(s.rgbTint.g).toBeGreaterThanOrEqual(0);
        expect(s.rgbTint.g).toBeLessThanOrEqual(255);
        expect(s.rgbTint.b).toBeGreaterThanOrEqual(0);
        expect(s.rgbTint.b).toBeLessThanOrEqual(255);
      });
      
      // Use first seed for next generation
      seed = seeds[0];
    }
    
    expect(seed.generation).toBe(10);
  });
});
