/**
 * Data Layer Integration Tests (Task 11.1)
 * 
 * Validates that all data layer systems work together correctly:
 * - PerformanceCalculator maps scores to tiers
 * - DiminishingReturnsTracker affects play counts and relationship levels
 * - DialogueManager loads and evaluates dialogue
 * - GardenBreedingSystem produces valid seeds
 * - All systems integrate without conflicts
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { PerformanceCalculator } from './PerformanceCalculator';
import { DiminishingReturnsTracker } from './DiminishingReturnsTracker';
import { DialogueManager, RelationshipProvider, QuestProvider } from './DialogueManager';
import { StatSystem } from './StatSystem';
import { InventoryManager } from '../managers/InventoryManager';
import { generateHarvestedSeeds, createStoreBoughtSeed, calculateCropYield } from './GardenBreedingSystem';
import { DialogueCondition, SeedAttributes, PlayerStats } from '../types';

// Mock providers for integration testing
class MockRelationshipProvider implements RelationshipProvider {
  private relationships: Map<string, number> = new Map();

  setRelationshipLevel(npcId: string, level: number): void {
    this.relationships.set(npcId, level);
  }

  getRelationshipLevel(npcId: string): number {
    return this.relationships.get(npcId) || 0;
  }
}

class MockQuestProvider implements QuestProvider {
  private flags: Map<string, boolean | number | string> = new Map();

  setQuestFlag(flagName: string, value: boolean | number | string): void {
    this.flags.set(flagName, value);
  }

  getQuestFlag(flagName: string): boolean | number | string {
    return this.flags.get(flagName) || false;
  }
}

describe('Data Layer Integration Tests', () => {
  let performanceCalculator: PerformanceCalculator;
  let diminishingReturnsTracker: DiminishingReturnsTracker;
  let dialogueManager: DialogueManager;
  let statSystem: StatSystem;
  let inventoryManager: InventoryManager;
  let relationshipProvider: MockRelationshipProvider;
  let questProvider: MockQuestProvider;

  beforeEach(() => {
    // Initialize all systems
    performanceCalculator = new PerformanceCalculator();
    diminishingReturnsTracker = new DiminishingReturnsTracker();
    statSystem = new StatSystem();
    inventoryManager = new InventoryManager();
    relationshipProvider = new MockRelationshipProvider();
    questProvider = new MockQuestProvider();
    
    dialogueManager = new DialogueManager(statSystem, inventoryManager);
    dialogueManager.setRelationshipProvider(relationshipProvider);
    dialogueManager.setQuestProvider(questProvider);
  });

  describe('PerformanceCalculator Integration', () => {
    it('should correctly map scores to tiers across all locations', () => {
      const locations = ['mine', 'garden', 'library', 'fishing_dock', 'forest', 'studio'];
      
      locations.forEach(location => {
        // Test poor performance -> Accessibility Floor
        const poorScore = 100;
        const poorNormalized = performanceCalculator.normalizeScore(poorScore, location);
        const poorTier = performanceCalculator.calculateRewardTier(poorNormalized, location, statSystem.getStats());
        expect(poorTier.name).toBe('Accessibility Floor');
        
        // Test good performance (at least Adequate or better)
        const goodScore = location === 'mine' ? 3500 : 1000;
        const goodNormalized = performanceCalculator.normalizeScore(goodScore, location);
        const goodTier = performanceCalculator.calculateRewardTier(goodNormalized, location, statSystem.getStats());
        // Should be at least adequate or better, not accessibility floor
        expect(goodTier.name).not.toBe('Accessibility Floor');
        expect(['Adequate Performance', 'Good Performance', 'Excellent Performance']).toContain(goodTier.name);
      });
    });

    it('should generate valid rewards for all tiers', () => {
      const location = 'mine';
      const scores = [500, 2000, 3500, 4500]; // Different performance levels
      
      scores.forEach(score => {
        const normalized = performanceCalculator.normalizeScore(score, location);
        const tier = performanceCalculator.calculateRewardTier(normalized, location, statSystem.getStats());
        const rewards = performanceCalculator.generateRewards(tier, location, statSystem.getStat('luck'));
        
        // All tiers should generate some rewards
        expect(rewards.length).toBeGreaterThan(0);
        
        // All rewards should have valid properties
        rewards.forEach(reward => {
          expect(reward.resourceId).toBeTruthy();
          expect(reward.rarity).toBeTruthy();
          expect(reward.quantity).toBeGreaterThan(0);
        });
      });
    });

    it('should respect luck stat when generating very rare rewards', () => {
      const location = 'mine';
      const excellentScore = 4500; // 90% performance
      const normalized = performanceCalculator.normalizeScore(excellentScore, location);
      
      // Test with low luck
      statSystem.setStat('luck', 20);
      const tier1 = performanceCalculator.calculateRewardTier(normalized, location, statSystem.getStats());
      let lowLuckVeryRare = 0;
      
      for (let i = 0; i < 50; i++) {
        const rewards = performanceCalculator.generateRewards(tier1, location, 20);
        if (rewards.some(r => r.rarity === 'very_rare')) {
          lowLuckVeryRare++;
        }
      }
      
      // Test with high luck
      statSystem.setStat('luck', 100);
      const tier2 = performanceCalculator.calculateRewardTier(normalized, location, statSystem.getStats());
      let highLuckVeryRare = 0;
      
      for (let i = 0; i < 50; i++) {
        const rewards = performanceCalculator.generateRewards(tier2, location, 100);
        if (rewards.some(r => r.rarity === 'very_rare')) {
          highLuckVeryRare++;
        }
      }
      
      // High luck should result in more very rare drops
      expect(highLuckVeryRare).toBeGreaterThan(lowLuckVeryRare);
    });
  });

  describe('DiminishingReturnsTracker Integration', () => {
    it('should track plays and apply correct modifiers at different relationship levels', () => {
      const location = 'mine';
      
      // Test at relationship level 0 (Stranger)
      for (let i = 0; i < 5; i++) {
        diminishingReturnsTracker.recordPlay(location);
      }
      expect(diminishingReturnsTracker.getDropRateModifier(location, 0)).toBe(100);
      
      diminishingReturnsTracker.recordPlay(location); // 6th play
      expect(diminishingReturnsTracker.getDropRateModifier(location, 0)).toBe(50);
      
      // Reset and test at relationship level 6 (Respected Elder)
      diminishingReturnsTracker.dailyReset();
      
      for (let i = 0; i < 15; i++) {
        diminishingReturnsTracker.recordPlay(location);
      }
      expect(diminishingReturnsTracker.getDropRateModifier(location, 6)).toBe(100);
      
      diminishingReturnsTracker.recordPlay(location); // 16th play
      expect(diminishingReturnsTracker.getDropRateModifier(location, 6)).toBe(50);
    });

    it('should integrate with relationship levels from RelationshipProvider', () => {
      const location = 'mine';
      const mentorNpc = 'bjorn'; // Blacksmith at mine
      
      // Start at level 0
      relationshipProvider.setRelationshipLevel(mentorNpc, 0);
      
      // Play 5 times (at limit for level 0)
      for (let i = 0; i < 5; i++) {
        diminishingReturnsTracker.recordPlay(location);
      }
      expect(diminishingReturnsTracker.getDropRateModifier(location, 0)).toBe(100);
      
      // One more play should drop to 50%
      diminishingReturnsTracker.recordPlay(location);
      expect(diminishingReturnsTracker.getDropRateModifier(location, 0)).toBe(50);
      
      // Now level up relationship
      relationshipProvider.setRelationshipLevel(mentorNpc, 4); // Close Friend
      diminishingReturnsTracker.dailyReset();
      
      // Can now play 9 times at 100%
      for (let i = 0; i < 9; i++) {
        diminishingReturnsTracker.recordPlay(location);
      }
      expect(diminishingReturnsTracker.getDropRateModifier(location, 4)).toBe(100);
    });

    it('should save and restore state correctly', () => {
      const location = 'mine';
      
      // Record some plays
      for (let i = 0; i < 8; i++) {
        diminishingReturnsTracker.recordPlay(location);
      }
      
      const playCount = diminishingReturnsTracker.getPlayCount(location);
      const modifier = diminishingReturnsTracker.getDropRateModifier(location, 0);
      
      // Export and import
      const data = diminishingReturnsTracker.exportData();
      const newTracker = new DiminishingReturnsTracker();
      newTracker.importData(data);
      
      // Verify state preserved
      expect(newTracker.getPlayCount(location)).toBe(playCount);
      expect(newTracker.getDropRateModifier(location, 0)).toBe(modifier);
    });
  });

  describe('DialogueManager Integration', () => {
    it('should evaluate complex conditions using multiple systems', () => {
      // Set up game state across multiple systems
      relationshipProvider.setRelationshipLevel('bjorn', 4);
      questProvider.setQuestFlag('tutorial_complete', true);
      inventoryManager.addItem('copper_ore', 15);
      statSystem.setStat('strength', 45);
      
      // Create complex dialogue condition
      const conditions: DialogueCondition[] = [
        { type: 'relationship', target: 'bjorn', operator: '>=', value: 3 },
        { type: 'quest_flag', target: 'tutorial_complete', operator: '==', value: true },
        { type: 'inventory', target: 'copper_ore', operator: '>=', value: 10 },
        { type: 'stat', target: 'strength', operator: '>=', value: 40 },
      ];
      
      // Should pass all conditions
      expect(dialogueManager.checkConditions(conditions)).toBe(true);
    });

    it('should fail when any system reports unmet condition', () => {
      relationshipProvider.setRelationshipLevel('bjorn', 2); // Too low
      questProvider.setQuestFlag('tutorial_complete', true);
      inventoryManager.addItem('copper_ore', 15);
      statSystem.setStat('strength', 45);
      
      const conditions: DialogueCondition[] = [
        { type: 'relationship', target: 'bjorn', operator: '>=', value: 3 },
        { type: 'quest_flag', target: 'tutorial_complete', operator: '==', value: true },
        { type: 'inventory', target: 'copper_ore', operator: '>=', value: 10 },
        { type: 'stat', target: 'strength', operator: '>=', value: 40 },
      ];
      
      // Should fail due to relationship level
      expect(dialogueManager.checkConditions(conditions)).toBe(false);
    });

    it('should work with stat system including temporary boosts', () => {
      statSystem.setStat('strength', 30);
      statSystem.applyTempBoost('strength', 20, 3); // +20 boost for 3 sessions
      
      const condition: DialogueCondition = {
        type: 'stat',
        target: 'strength',
        operator: '>=',
        value: 45,
      };
      
      // Should pass with temporary boost
      expect(dialogueManager.checkConditions([condition])).toBe(true);
      
      // Consume boost sessions
      statSystem.decrementBoostSessions();
      statSystem.decrementBoostSessions();
      statSystem.decrementBoostSessions();
      
      // Should fail after boosts expire
      expect(dialogueManager.checkConditions([condition])).toBe(false);
    });
  });

  describe('GardenBreedingSystem Integration', () => {
    it('should produce valid seeds that integrate with inventory', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.2,
        growthTime: 9,
        visualVariant: 2,
        rgbTint: { r: 200, g: 50, b: 50 },
        generation: 1,
      };
      
      // Generate harvested seeds
      const seeds = generateHarvestedSeeds(parentSeed, statSystem.getStat('luck'));
      
      // Verify seeds are valid
      expect(seeds.length).toBeGreaterThanOrEqual(1);
      expect(seeds.length).toBeLessThanOrEqual(3);
      
      seeds.forEach(seed => {
        expect(seed.variety).toBe('Tomato');
        expect(seed.yieldMultiplier).toBeGreaterThanOrEqual(0.8);
        expect(seed.yieldMultiplier).toBeLessThanOrEqual(1.5);
        expect(seed.growthTime).toBeGreaterThanOrEqual(8);
        expect(seed.growthTime).toBeLessThanOrEqual(12);
        expect(seed.generation).toBe(2);
      });
    });

    it('should calculate crop yields using strength stat', () => {
      const baseSeed: SeedAttributes = {
        variety: 'Carrot',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };
      
      const bredSeed: SeedAttributes = {
        variety: 'Carrot',
        yieldMultiplier: 1.4,
        growthTime: 9,
        visualVariant: 3,
        rgbTint: { r: 150, g: 100, b: 50 },
        generation: 5,
      };
      
      // Test with low strength
      statSystem.setStat('strength', 20);
      const baseyieldLow = calculateCropYield(baseSeed, 10, 20);
      const bredYieldLow = calculateCropYield(bredSeed, 10, 20);
      
      // Test with high strength
      statSystem.setStat('strength', 100);
      const baseYieldHigh = calculateCropYield(baseSeed, 10, 100);
      const bredYieldHigh = calculateCropYield(bredSeed, 10, 100);
      
      // Bred seed should always yield more
      expect(bredYieldLow).toBeGreaterThan(baseyieldLow);
      expect(bredYieldHigh).toBeGreaterThan(baseYieldHigh);
      
      // High strength should yield more
      expect(baseYieldHigh).toBeGreaterThan(baseyieldLow);
      expect(bredYieldHigh).toBeGreaterThan(bredYieldLow);
    });

    it('should integrate luck stat with seed generation', () => {
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.0,
        growthTime: 10,
        visualVariant: 0,
        rgbTint: { r: 128, g: 128, b: 128 },
        generation: 0,
      };
      
      // Generate with low luck
      statSystem.setStat('luck', 0);
      const lowLuckAverageYield: number[] = [];
      for (let i = 0; i < 20; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 0);
        const avgYield = seeds.reduce((sum, s) => sum + s.yieldMultiplier, 0) / seeds.length;
        lowLuckAverageYield.push(avgYield);
      }
      
      // Generate with high luck
      statSystem.setStat('luck', 100);
      const highLuckAverageYield: number[] = [];
      for (let i = 0; i < 20; i++) {
        const seeds = generateHarvestedSeeds(parentSeed, 100);
        const avgYield = seeds.reduce((sum, s) => sum + s.yieldMultiplier, 0) / seeds.length;
        highLuckAverageYield.push(avgYield);
      }
      
      // Calculate averages
      const lowLuckAvg = lowLuckAverageYield.reduce((a, b) => a + b, 0) / lowLuckAverageYield.length;
      const highLuckAvg = highLuckAverageYield.reduce((a, b) => a + b, 0) / highLuckAverageYield.length;
      
      // High luck should produce better seeds on average
      expect(highLuckAvg).toBeGreaterThan(lowLuckAvg);
    });

    it('should allow store-bought seeds as baseline for breeding', () => {
      // Create store-bought seed
      const storeSeed = createStoreBoughtSeed('Lettuce', 'resource_lettuce');
      
      expect(storeSeed.attributes.yieldMultiplier).toBe(1.0);
      expect(storeSeed.attributes.growthTime).toBe(10);
      expect(storeSeed.attributes.generation).toBe(0);
      
      // Breed from store seed
      const generation1 = generateHarvestedSeeds(storeSeed.attributes, 50);
      
      generation1.forEach(seed => {
        expect(seed.generation).toBe(1);
        expect(seed.variety).toBe('Lettuce');
      });
    });
  });

  describe('Cross-System Integration Scenarios', () => {
    it('should simulate a full mining session with all systems', () => {
      const location = 'mine';
      const mentorNpc = 'bjorn';
      const relationshipLevel = 2; // Friend
      
      // Set up initial state
      relationshipProvider.setRelationshipLevel(mentorNpc, relationshipLevel);
      statSystem.setStat('strength', 40);
      statSystem.setStat('luck', 30);
      
      // Record play
      diminishingReturnsTracker.recordPlay(location);
      const playCount = diminishingReturnsTracker.getPlayCount(location);
      
      // Check drop rate modifier
      const dropRateModifier = diminishingReturnsTracker.getDropRateModifier(location, relationshipLevel);
      expect(dropRateModifier).toBe(100); // First play, should be full rate
      
      // Simulate mini-game performance
      const rawScore = 3000; // Good performance
      const normalized = performanceCalculator.normalizeScore(rawScore, location);
      const tier = performanceCalculator.calculateRewardTier(normalized, location, statSystem.getStats());
      const rewards = performanceCalculator.generateRewards(tier, location, statSystem.getStat('luck'));
      
      // Add rewards to inventory
      rewards.forEach(reward => {
        inventoryManager.addItem(reward.resourceId, reward.quantity);
      });
      
      // Verify inventory has items
      const hasOre = inventoryManager.getItemCount('copper_ore') > 0 || 
                     inventoryManager.getItemCount('iron_ore') > 0;
      expect(hasOre).toBe(true);
      
      // Check if dialogue condition for having ore is met
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'copper_ore',
        operator: '>=',
        value: 1,
      };
      
      const hasEnoughOre = dialogueManager.checkConditions([condition]);
      // Should be true or false depending on what was generated
      expect(typeof hasEnoughOre).toBe('boolean');
    });

    it('should simulate garden planting and harvesting with breeding', () => {
      const location = 'garden';
      
      // Set up player stats
      statSystem.setStat('strength', 50);
      statSystem.setStat('luck', 60);
      
      // Buy store seeds
      const storeSeed = createStoreBoughtSeed('Tomato', 'resource_tomato');
      
      // Simulate planting and harvesting
      const baseYield = 5;
      const harvestYield = calculateCropYield(storeSeed.attributes, baseYield, statSystem.getStat('strength'));
      
      // Add harvested resources to inventory
      inventoryManager.addItem('resource_tomato', harvestYield);
      expect(inventoryManager.getItemCount('resource_tomato')).toBe(harvestYield);
      
      // Generate harvested seeds for breeding
      const harvestedSeeds = generateHarvestedSeeds(storeSeed.attributes, statSystem.getStat('luck'));
      
      // Find best seed for replanting
      let bestSeed = harvestedSeeds[0];
      harvestedSeeds.forEach(seed => {
        if (seed.yieldMultiplier > bestSeed.yieldMultiplier) {
          bestSeed = seed;
        }
      });
      
      // Replant best seed (next generation)
      expect(bestSeed.generation).toBe(1);
      
      // Simulate second harvest
      const gen2Yield = calculateCropYield(bestSeed, baseYield, statSystem.getStat('strength'));
      
      // Gen 2 should potentially yield more (depending on yieldMultiplier)
      if (bestSeed.yieldMultiplier > 1.0) {
        expect(gen2Yield).toBeGreaterThanOrEqual(harvestYield);
      }
    });

    it('should handle daily reset affecting all systems', () => {
      const location = 'mine';
      
      // Play multiple times
      for (let i = 0; i < 10; i++) {
        diminishingReturnsTracker.recordPlay(location);
      }
      
      // Should be at reduced rate
      expect(diminishingReturnsTracker.getDropRateModifier(location, 0)).toBe(50);
      
      // Daily reset
      diminishingReturnsTracker.dailyReset();
      
      // Should be back to full rate
      expect(diminishingReturnsTracker.getDropRateModifier(location, 0)).toBe(100);
      expect(diminishingReturnsTracker.getPlayCount(location)).toBe(0);
      
      // Inventory and stats should persist through reset
      inventoryManager.addItem('copper_ore', 10);
      statSystem.setStat('strength', 50);
      
      // Verify persistence
      expect(inventoryManager.getItemCount('copper_ore')).toBe(10);
      expect(statSystem.getStat('strength')).toBe(50);
    });

    it('should verify data serialization for all systems', () => {
      // Set up complex state
      relationshipProvider.setRelationshipLevel('bjorn', 4);
      questProvider.setQuestFlag('tutorial_complete', true);
      inventoryManager.addItem('copper_ore', 20);
      inventoryManager.addItem('iron_ore', 15);
      statSystem.setStat('strength', 60);
      statSystem.setStat('luck', 40);
      statSystem.applyTempBoost('speed', 15, 2);
      
      for (let i = 0; i < 7; i++) {
        diminishingReturnsTracker.recordPlay('mine');
      }
      
      // Export all data
      const drData = diminishingReturnsTracker.exportData();
      const statBoosts = statSystem.getActiveBoosts();
      const statBase = statSystem.getBaseStats();
      const invData = inventoryManager.toJSON();
      
      // Create new instances and import
      const newDR = new DiminishingReturnsTracker();
      const newStats = new StatSystem();
      const newInv = new InventoryManager();
      
      newDR.importData(drData);
      
      // Restore stat system state
      Object.entries(statBase).forEach(([stat, value]) => {
        newStats.setStat(stat as keyof PlayerStats, value);
      });
      newStats.loadBoosts(statBoosts);
      
      newInv.loadFromData(invData);
      
      // Verify all data preserved
      expect(newDR.getPlayCount('mine')).toBe(7);
      expect(newDR.getDropRateModifier('mine', 0)).toBe(50);
      expect(newStats.getStat('strength')).toBe(60);
      expect(newStats.getStat('luck')).toBe(40);
      expect(newStats.getStat('speed')).toBeGreaterThan(20); // Has temp boost
      expect(newInv.getItemCount('copper_ore')).toBe(20);
      expect(newInv.getItemCount('iron_ore')).toBe(15);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle missing providers gracefully', () => {
      const newDialogue = new DialogueManager(statSystem, inventoryManager);
      // No providers set
      
      const condition: DialogueCondition = {
        type: 'relationship',
        target: 'bjorn',
        operator: '>=',
        value: 3,
      };
      
      // Should return false and not crash
      expect(newDialogue.checkConditions([condition])).toBe(false);
    });

    it('should handle extreme stat values', () => {
      statSystem.setStat('strength', 100);
      statSystem.setStat('luck', 100);
      
      const parentSeed: SeedAttributes = {
        variety: 'Tomato',
        yieldMultiplier: 1.5, // Max
        growthTime: 8, // Min
        visualVariant: 7,
        rgbTint: { r: 255, g: 255, b: 255 },
        generation: 10,
      };
      
      // Should handle max values without errors
      const seeds = generateHarvestedSeeds(parentSeed, 100);
      expect(seeds.length).toBeGreaterThanOrEqual(1);
      
      seeds.forEach(seed => {
        expect(seed.yieldMultiplier).toBeLessThanOrEqual(1.5);
        expect(seed.growthTime).toBeGreaterThanOrEqual(8);
      });
    });

    it('should handle very long play sessions', () => {
      const location = 'mine';
      
      // Play 100 times
      for (let i = 0; i < 100; i++) {
        diminishingReturnsTracker.recordPlay(location);
      }
      
      // Should still return valid modifier
      const modifier = diminishingReturnsTracker.getDropRateModifier(location, 0);
      expect(modifier).toBe(25); // Minimum modifier
      expect(diminishingReturnsTracker.getPlayCount(location)).toBe(100);
    });

    it('should handle empty inventories in dialogue conditions', () => {
      // Empty inventory
      const condition: DialogueCondition = {
        type: 'inventory',
        target: 'nonexistent_item',
        operator: '==',
        value: 0,
      };
      
      expect(dialogueManager.checkConditions([condition])).toBe(true);
    });
  });
});
