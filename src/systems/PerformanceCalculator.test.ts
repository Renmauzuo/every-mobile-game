/**
 * Tests for PerformanceCalculator - Performance-Based Reward Tier System
 * 
 * Tests coverage:
 * - Score normalization for all locations
 * - Reward tier calculation
 * - Reward generation with chance rolls
 * - Luck stat affecting very_rare drops
 * - Accessibility floor guarantee
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { 
  PerformanceCalculator, 
  REWARD_TIERS, 
  SCORE_NORMALIZATION,
  LOCATION_RESOURCES,
  GeneratedReward
} from './PerformanceCalculator';
import { PlayerStats, DEFAULT_STATS } from '../types/index';

describe('PerformanceCalculator', () => {
  let calculator: PerformanceCalculator;
  let playerStats: PlayerStats;

  beforeEach(() => {
    calculator = new PerformanceCalculator();
    playerStats = { ...DEFAULT_STATS };
  });

  describe('normalizeScore', () => {
    it('should normalize score to 0 for minimum mine score', () => {
      const normalized = calculator.normalizeScore(0, 'mine');
      expect(normalized).toBe(0);
    });

    it('should normalize score to 1 for maximum mine score', () => {
      const normalized = calculator.normalizeScore(5000, 'mine');
      expect(normalized).toBe(1);
    });

    it('should normalize score to 0.5 for mid-range mine score', () => {
      const normalized = calculator.normalizeScore(2500, 'mine');
      expect(normalized).toBeCloseTo(0.5, 2);
    });

    it('should clamp scores above maximum to 1', () => {
      const normalized = calculator.normalizeScore(10000, 'mine');
      expect(normalized).toBe(1);
    });

    it('should clamp scores below minimum to 0', () => {
      const normalized = calculator.normalizeScore(-100, 'mine');
      expect(normalized).toBe(0);
    });

    it('should normalize scores for all locations', () => {
      const locations = ['mine', 'garden', 'library', 'fishing_dock', 'forest', 'studio'];
      
      locations.forEach(location => {
        const range = SCORE_NORMALIZATION[location];
        const normalized = calculator.normalizeScore(range.max / 2, location);
        expect(normalized).toBeCloseTo(0.5, 2);
      });
    });

    it('should handle unknown location with default range', () => {
      const normalized = calculator.normalizeScore(500, 'unknown_location');
      expect(normalized).toBeCloseTo(0.5, 2);
    });
  });

  describe('calculateRewardTier', () => {
    it('should return Accessibility Floor tier for 0-30% performance', () => {
      const tier = calculator.calculateRewardTier(0.15, 'mine', playerStats);
      expect(tier.name).toBe('Accessibility Floor');
      expect(tier.threshold.min).toBe(0);
      expect(tier.threshold.max).toBe(30);
    });

    it('should return Adequate Performance tier for 31-60% performance', () => {
      const tier = calculator.calculateRewardTier(0.45, 'mine', playerStats);
      expect(tier.name).toBe('Adequate Performance');
      expect(tier.threshold.min).toBe(31);
      expect(tier.threshold.max).toBe(60);
    });

    it('should return Good Performance tier for 61-85% performance', () => {
      const tier = calculator.calculateRewardTier(0.73, 'mine', playerStats);
      expect(tier.name).toBe('Good Performance');
      expect(tier.threshold.min).toBe(61);
      expect(tier.threshold.max).toBe(85);
    });

    it('should return Excellent Performance tier for 86-100% performance', () => {
      const tier = calculator.calculateRewardTier(0.93, 'mine', playerStats);
      expect(tier.name).toBe('Excellent Performance');
      expect(tier.threshold.min).toBe(86);
      expect(tier.threshold.max).toBe(100);
    });

    it('should handle edge case at 30% (upper bound of Accessibility Floor)', () => {
      const tier = calculator.calculateRewardTier(0.30, 'mine', playerStats);
      expect(tier.name).toBe('Accessibility Floor');
    });

    it('should handle edge case at 31% (lower bound of Adequate)', () => {
      const tier = calculator.calculateRewardTier(0.31, 'mine', playerStats);
      expect(tier.name).toBe('Adequate Performance');
    });

    it('should handle edge case at 60% (upper bound of Adequate)', () => {
      const tier = calculator.calculateRewardTier(0.60, 'mine', playerStats);
      expect(tier.name).toBe('Adequate Performance');
    });

    it('should handle edge case at 61% (lower bound of Good)', () => {
      const tier = calculator.calculateRewardTier(0.61, 'mine', playerStats);
      expect(tier.name).toBe('Good Performance');
    });

    it('should handle edge case at 85% (upper bound of Good)', () => {
      const tier = calculator.calculateRewardTier(0.85, 'mine', playerStats);
      expect(tier.name).toBe('Good Performance');
    });

    it('should handle edge case at 86% (lower bound of Excellent)', () => {
      const tier = calculator.calculateRewardTier(0.86, 'mine', playerStats);
      expect(tier.name).toBe('Excellent Performance');
    });
  });

  describe('generateRewards', () => {
    it('should generate rewards for Accessibility Floor tier', () => {
      const tier = REWARD_TIERS[0]; // Accessibility Floor
      const rewards = calculator.generateRewards(tier, 'mine', 20);
      
      expect(rewards.length).toBeGreaterThan(0);
      
      // Check that we have at least the guaranteed common resources
      const totalCommon = rewards
        .filter(r => r.rarity === 'common')
        .reduce((sum, r) => sum + r.quantity, 0);
      
      expect(totalCommon).toBeGreaterThanOrEqual(tier.guaranteedCommon);
    });

    it('should guarantee at least 2 common resources for Accessibility Floor', () => {
      const tier = REWARD_TIERS[0]; // Accessibility Floor
      
      // Run multiple times to ensure guarantee works consistently
      for (let i = 0; i < 10; i++) {
        const rewards = calculator.generateRewards(tier, 'mine', 20);
        const totalCommon = rewards
          .filter(r => r.rarity === 'common')
          .reduce((sum, r) => sum + r.quantity, 0);
        
        expect(totalCommon).toBeGreaterThanOrEqual(2);
      }
    });

    it('should generate rewards from correct location resource pool', () => {
      const tier = REWARD_TIERS[3]; // Excellent Performance (has all rarities)
      const rewards = calculator.generateRewards(tier, 'mine', 20);
      
      // All rewards should be from mine's resource pool
      rewards.forEach(reward => {
        const mineResources = Object.values(LOCATION_RESOURCES['mine']).flat();
        expect(mineResources).toContain(reward.resourceId);
      });
    });

    it('should respect chance rolls for uncommon drops', () => {
      const tier = REWARD_TIERS[1]; // Adequate Performance (has 50% chance uncommon)
      
      // Run many times and check that not ALL attempts get uncommon
      let gotUncommon = 0;
      let trials = 100;
      
      for (let i = 0; i < trials; i++) {
        const rewards = calculator.generateRewards(tier, 'mine', 20);
        if (rewards.some(r => r.rarity === 'uncommon')) {
          gotUncommon++;
        }
      }
      
      // With 50% chance, we expect roughly 40-60 successes out of 100 trials
      expect(gotUncommon).toBeGreaterThan(30);
      expect(gotUncommon).toBeLessThan(70);
    });

    it('should factor in luck stat for very_rare items', () => {
      const tier = REWARD_TIERS[3]; // Excellent Performance (has very_rare with base 0.2 chance)
      
      // Test with low luck (20)
      let lowLuckVeryRare = 0;
      const trials = 100;
      
      for (let i = 0; i < trials; i++) {
        const rewards = calculator.generateRewards(tier, 'mine', 20);
        if (rewards.some(r => r.rarity === 'very_rare')) {
          lowLuckVeryRare++;
        }
      }
      
      // Test with high luck (100)
      let highLuckVeryRare = 0;
      
      for (let i = 0; i < trials; i++) {
        const rewards = calculator.generateRewards(tier, 'mine', 100);
        if (rewards.some(r => r.rarity === 'very_rare')) {
          highLuckVeryRare++;
        }
      }
      
      // High luck should result in more very_rare drops
      // Base chance: 0.2 (20%)
      // Low luck (20): 0.2 + 20/500 = 0.24 (24%)
      // High luck (100): 0.2 + 100/500 = 0.4 (40%)
      expect(highLuckVeryRare).toBeGreaterThan(lowLuckVeryRare);
    });

    it('should generate rewards with quantities within defined ranges', () => {
      const tier = REWARD_TIERS[2]; // Good Performance
      const rewards = calculator.generateRewards(tier, 'mine', 20);
      
      rewards.forEach(reward => {
        // Find the resource drop definition for this rarity
        const dropDef = tier.resources.find(r => r.type === reward.rarity);
        
        if (dropDef) {
          expect(reward.quantity).toBeGreaterThanOrEqual(dropDef.count.min);
          expect(reward.quantity).toBeLessThanOrEqual(dropDef.count.max);
        }
      });
    });

    it('should handle all locations correctly', () => {
      const tier = REWARD_TIERS[2]; // Good Performance
      const locations = ['mine', 'garden', 'library', 'fishing_dock', 'forest', 'studio'];
      
      locations.forEach(location => {
        const rewards = calculator.generateRewards(tier, location, 20);
        
        expect(rewards.length).toBeGreaterThan(0);
        
        // Verify rewards are from correct location
        rewards.forEach(reward => {
          const locationResources = Object.values(LOCATION_RESOURCES[location]).flat();
          expect(locationResources).toContain(reward.resourceId);
        });
      });
    });

    it('should return empty array for unknown location', () => {
      const tier = REWARD_TIERS[0];
      const rewards = calculator.generateRewards(tier, 'unknown_location', 20);
      
      expect(rewards).toEqual([]);
    });

    it('should generate different resources on repeated calls', () => {
      const tier = REWARD_TIERS[3]; // Excellent Performance (multiple resource types)
      
      const allResourceIds = new Set<string>();
      
      // Generate rewards multiple times
      for (let i = 0; i < 50; i++) {
        const rewards = calculator.generateRewards(tier, 'mine', 50);
        rewards.forEach(r => allResourceIds.add(r.resourceId));
      }
      
      // Should have gotten variety across multiple runs
      expect(allResourceIds.size).toBeGreaterThan(1);
    });

    it('should never exceed 100% chance for very_rare even with max luck', () => {
      const tier = REWARD_TIERS[3]; // Excellent Performance
      
      // Max luck (100) should not guarantee very_rare drops
      let gotVeryRare = 0;
      const trials = 100;
      
      for (let i = 0; i < trials; i++) {
        const rewards = calculator.generateRewards(tier, 'mine', 100);
        if (rewards.some(r => r.rarity === 'very_rare')) {
          gotVeryRare++;
        }
      }
      
      // With base 0.2 + luck 100/500 = 0.4 (40% chance)
      // Should be less than 100% success rate
      expect(gotVeryRare).toBeLessThan(trials);
      expect(gotVeryRare).toBeGreaterThan(20); // But should be reasonably high
    });
  });

  describe('Integration tests', () => {
    it('should complete full workflow: normalize -> tier -> rewards', () => {
      // Simulate a good mine performance
      const rawScore = 3750; // 75% of max 5000
      const normalized = calculator.normalizeScore(rawScore, 'mine');
      
      expect(normalized).toBeCloseTo(0.75, 2);
      
      const tier = calculator.calculateRewardTier(normalized, 'mine', playerStats);
      expect(tier.name).toBe('Good Performance');
      
      const rewards = calculator.generateRewards(tier, 'mine', playerStats.luck);
      expect(rewards.length).toBeGreaterThan(0);
      
      // Verify at least common rewards
      const hasCommon = rewards.some(r => r.rarity === 'common');
      expect(hasCommon).toBe(true);
    });

    it('should handle poor performance with accessibility guarantee', () => {
      // Simulate poor performance
      const rawScore = 500; // 10% of max 5000
      const normalized = calculator.normalizeScore(rawScore, 'mine');
      
      const tier = calculator.calculateRewardTier(normalized, 'mine', playerStats);
      expect(tier.name).toBe('Accessibility Floor');
      
      const rewards = calculator.generateRewards(tier, 'mine', playerStats.luck);
      
      // Must have at least 2 common resources
      const totalCommon = rewards
        .filter(r => r.rarity === 'common')
        .reduce((sum, r) => sum + r.quantity, 0);
      
      expect(totalCommon).toBeGreaterThanOrEqual(2);
    });

    it('should handle excellent performance with all reward types', () => {
      // Simulate excellent performance
      const rawScore = 4500; // 90% of max 5000
      const normalized = calculator.normalizeScore(rawScore, 'mine');
      
      const tier = calculator.calculateRewardTier(normalized, 'mine', playerStats);
      expect(tier.name).toBe('Excellent Performance');
      
      // Run multiple times to verify we can get various rarities
      const allRarities = new Set<string>();
      
      for (let i = 0; i < 50; i++) {
        const rewards = calculator.generateRewards(tier, 'mine', 50);
        rewards.forEach(r => allRarities.add(r.rarity));
      }
      
      // Should have gotten multiple rarity types
      expect(allRarities.size).toBeGreaterThan(1);
    });
  });
});
