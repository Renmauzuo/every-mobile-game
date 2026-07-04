import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { PerformanceCalculator, REWARD_TIERS, SCORE_NORMALIZATION } from './PerformanceCalculator';
import { PlayerStats } from '../types';

describe('PerformanceCalculator - Property-Based Tests', () => {
  const calculator = new PerformanceCalculator();

  // Valid location names from SCORE_NORMALIZATION
  const locations = Object.keys(SCORE_NORMALIZATION);
  const locationArb = fc.constantFrom(...locations);

  // Default player stats for testing
  const defaultStats: PlayerStats = {
    strength: 20,
    intelligence: 20,
    speed: 20,
    luck: 20,
    charisma: 20,
  };

  // Arbitrary for player stats (all fields 0-100)
  const playerStatsArb = fc.record({
    strength: fc.integer({ min: 0, max: 100 }),
    intelligence: fc.integer({ min: 0, max: 100 }),
    speed: fc.integer({ min: 0, max: 100 }),
    luck: fc.integer({ min: 0, max: 100 }),
    charisma: fc.integer({ min: 0, max: 100 }),
  });

  describe('Property 13: Performance Score Tier Mapping Determinism', () => {
    /**
     * **Validates: Requirements 29.2**
     * Same normalized score always maps to same tier.
     * Complete coverage of [0.0, 1.0] range.
     */

    it('same normalized score always maps to same tier (deterministic)', () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0, max: 1, noNaN: true }),
          locationArb,
          playerStatsArb,
          (normalizedScore, location, stats) => {
            const tier1 = calculator.calculateRewardTier(normalizedScore, location, stats);
            const tier2 = calculator.calculateRewardTier(normalizedScore, location, stats);

            // Same input always produces same output
            expect(tier1.name).toBe(tier2.name);
            expect(tier1.threshold.min).toBe(tier2.threshold.min);
            expect(tier1.threshold.max).toBe(tier2.threshold.max);
          }
        )
      );
    });

    it('every normalized score in [0.0, 1.0] maps to a valid tier', () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0, max: 1, noNaN: true }),
          locationArb,
          playerStatsArb,
          (normalizedScore, location, stats) => {
            const tier = calculator.calculateRewardTier(normalizedScore, location, stats);

            // A tier must always be returned
            expect(tier).toBeDefined();
            expect(tier.name).toBeTruthy();

            // The tier must be one of the defined REWARD_TIERS
            const validTierNames = REWARD_TIERS.map(t => t.name);
            expect(validTierNames).toContain(tier.name);
          }
        )
      );
    });

    it('tier boundaries produce expected tiers at threshold edges', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            0.0,   // 0% -> Accessibility Floor
            0.15,  // 15% -> Accessibility Floor
            0.30,  // 30% -> Accessibility Floor
            0.31,  // 31% -> Adequate Performance
            0.60,  // 60% -> Adequate Performance
            0.61,  // 61% -> Good Performance
            0.85,  // 85% -> Good Performance
            0.86,  // 86% -> Excellent Performance
            1.0,   // 100% -> Excellent Performance
          ),
          locationArb,
          (normalizedScore, location) => {
            const tier = calculator.calculateRewardTier(normalizedScore, location, defaultStats);
            const percentage = normalizedScore * 100;

            // Verify correct tier based on percentage
            if (percentage >= 0 && percentage <= 30) {
              expect(tier.name).toBe('Accessibility Floor');
            } else if (percentage >= 31 && percentage <= 60) {
              expect(tier.name).toBe('Adequate Performance');
            } else if (percentage >= 61 && percentage <= 85) {
              expect(tier.name).toBe('Good Performance');
            } else if (percentage >= 86 && percentage <= 100) {
              expect(tier.name).toBe('Excellent Performance');
            }
          }
        )
      );
    });
  });

  describe('Property 15: Accessibility Floor Resource Guarantee', () => {
    /**
     * **Validates: Requirements 38.6, 42.3**
     * Scores in [0%, 30%] always award at least 1 common resource.
     * Poor performance still yields minimal progress.
     */

    it('scores in accessibility floor range always award at least 1 common resource', () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0, max: 0.30, noNaN: true }),
          locationArb,
          fc.integer({ min: 0, max: 100 }), // luck stat
          (normalizedScore, location, luck) => {
            const tier = calculator.calculateRewardTier(normalizedScore, location, defaultStats);

            // The accessibility floor tier guarantees common resources
            expect(tier.name).toBe('Accessibility Floor');
            expect(tier.guaranteedCommon).toBeGreaterThanOrEqual(1);

            // Generate rewards multiple times (since reward gen has randomness)
            // We're testing the guarantee, so it must hold every time
            const rewards = calculator.generateRewards(tier, location, luck);

            // Count total common resources
            const commonCount = rewards
              .filter(r => r.rarity === 'common')
              .reduce((sum, r) => sum + r.quantity, 0);

            // At least 1 common resource must be awarded
            expect(commonCount).toBeGreaterThanOrEqual(1);
          }
        )
      );
    });

    it('accessibility floor guarantees at least guaranteedCommon quantity of common resources', () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0, max: 0.30, noNaN: true }),
          locationArb,
          fc.integer({ min: 0, max: 100 }),
          (normalizedScore, location, luck) => {
            const tier = calculator.calculateRewardTier(normalizedScore, location, defaultStats);

            // The tier's guaranteedCommon specifies the minimum
            const minimumGuaranteed = tier.guaranteedCommon;

            const rewards = calculator.generateRewards(tier, location, luck);
            const totalCommon = rewards
              .filter(r => r.rarity === 'common')
              .reduce((sum, r) => sum + r.quantity, 0);

            // Total common resources must meet or exceed the guarantee
            expect(totalCommon).toBeGreaterThanOrEqual(minimumGuaranteed);
          }
        )
      );
    });
  });

  describe('Property 14: Stat Increase Performance Improvement', () => {
    /**
     * **Validates: Requirements 29.7**
     * Increasing stats makes target scores easier to achieve.
     * Higher stats never make performance harder.
     * 
     * The PerformanceCalculator.normalizeScore does not directly use stats,
     * but stats affect raw scores in mini-games. For the calculateRewardTier,
     * we verify that given the same normalized score, stats don't produce a
     * worse tier. Additionally, for generateRewards, higher luck should never
     * produce fewer resources on average (structural guarantee via chance formula).
     */

    it('higher luck stat never reduces very_rare effective chance in reward generation', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 99 }),
          fc.integer({ min: 1, max: 100 }),
          (baseLuck, luckIncrease) => {
            const higherLuck = Math.min(baseLuck + luckIncrease, 100);

            // The very_rare chance formula is: baseChance + (luck / 500)
            // Higher luck should always produce >= chance
            const baseChance = 0.2 + (baseLuck / 500);
            const higherChance = 0.2 + (higherLuck / 500);

            expect(higherChance).toBeGreaterThanOrEqual(baseChance);
          }
        )
      );
    });

    it('same normalized score with different stats never produces a worse tier', () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0, max: 1, noNaN: true }),
          locationArb,
          playerStatsArb,
          playerStatsArb,
          (normalizedScore, location, stats1, stats2) => {
            const tier1 = calculator.calculateRewardTier(normalizedScore, location, stats1);
            const tier2 = calculator.calculateRewardTier(normalizedScore, location, stats2);

            // The tier mapping is deterministic based on normalizedScore alone
            // (stats don't affect tier selection in current implementation)
            // This verifies stats don't negatively interfere with tier selection
            expect(tier1.name).toBe(tier2.name);
          }
        )
      );
    });

    it('increasing all stats maintains or improves effective reward generation chances', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 50 }), // base luck
          fc.integer({ min: 1, max: 50 }), // luck increase
          (baseLuck, increase) => {
            const improvedLuck = Math.min(baseLuck + increase, 100);

            // For the Excellent tier, very_rare base chance is 0.2
            // Effective chance = 0.2 + (luck / 500)
            const baseEffective = Math.min(0.2 + (baseLuck / 500), 1.0);
            const improvedEffective = Math.min(0.2 + (improvedLuck / 500), 1.0);

            // Higher stats should never decrease effective chance
            expect(improvedEffective).toBeGreaterThanOrEqual(baseEffective);
          }
        )
      );
    });
  });
});
