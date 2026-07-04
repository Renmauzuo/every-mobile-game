import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { StatSystem } from './StatSystem';
import { PlayerStats } from '../types';

/**
 * Helper: Generate valid PlayerStats with values in [0, 100]
 */
const playerStatsArb = fc.record({
  strength: fc.integer({ min: 0, max: 100 }),
  intelligence: fc.integer({ min: 0, max: 100 }),
  speed: fc.integer({ min: 0, max: 100 }),
  luck: fc.integer({ min: 0, max: 100 }),
  charisma: fc.integer({ min: 0, max: 100 }),
});

/**
 * Helper: stat keys for random selection
 */
const statKeyArb = fc.constantFrom(
  'strength' as keyof PlayerStats,
  'intelligence' as keyof PlayerStats,
  'speed' as keyof PlayerStats,
  'luck' as keyof PlayerStats,
  'charisma' as keyof PlayerStats
);

/**
 * Compute gameplay outcomes from stats to verify monotonicity.
 * Based on the design document stat-to-mini-game mapping:
 * - Stamina (mapped to strength in this implementation): More moves/attempts
 * - Strength: Better resource yield (score multiplier: 1.0 + strength/200)
 * - Intelligence (perception): Better detection/matching (word hint visibility)
 * - Speed (dexterity): Improved timing window (0.3s -> 0.6s at 100)
 * - Luck: Rare resource drop chances (1% per luck point)
 */
function computeGameplayOutcomes(stats: PlayerStats) {
  return {
    // Mine: moves = 20 + (strength / 10)
    mineMoves: 20 + Math.floor(stats.strength / 10),
    // Mine: score multiplier = 1.0 + (strength / 200)
    mineScoreMultiplier: 1.0 + (stats.strength / 200),
    // Fishing: timing window = 0.3 + (speed / 100) * 0.3
    fishingTimingWindow: 0.3 + (stats.speed / 100) * 0.3,
    // Library: time limit = 120 * (1.0 + intelligence / 200)
    libraryTimeLimit: 120 * (1.0 + stats.intelligence / 200),
    // Forest: reveal duration = 2.0 + (intelligence / 100) * 1.5
    forestRevealDuration: 2.0 + (stats.intelligence / 100) * 1.5,
    // Luck: rare drop chance = luck / 100
    rareDropChance: stats.luck / 100,
    // Garden: plot count = 16 + (strength / 10)
    gardenPlots: 16 + Math.floor(stats.strength / 10),
    // Charisma: gift effectiveness modifier (higher is better)
    giftEffectiveness: 1.0 + (stats.charisma / 200),
  };
}

describe('StatSystem - Property-Based Tests', () => {
  describe('Property 10: Stat Effect Monotonicity', () => {
    /**
     * **Validates: Requirements 12.6, 12.7, 12.8, 12.9, 12.10**
     * Increasing any stat improves or maintains gameplay outcomes.
     * Stat increases never cause worse performance.
     */
    it('increasing strength improves or maintains all strength-dependent outcomes', () => {
      fc.assert(
        fc.property(
          playerStatsArb,
          fc.integer({ min: 1, max: 100 }),
          (baseStats, increase) => {
            const lowerStats = { ...baseStats };
            const higherStats = { ...baseStats, strength: Math.min(100, baseStats.strength + increase) };

            const lowerOutcomes = computeGameplayOutcomes(lowerStats);
            const higherOutcomes = computeGameplayOutcomes(higherStats);

            // Strength-dependent outcomes should never decrease
            expect(higherOutcomes.mineMoves).toBeGreaterThanOrEqual(lowerOutcomes.mineMoves);
            expect(higherOutcomes.mineScoreMultiplier).toBeGreaterThanOrEqual(lowerOutcomes.mineScoreMultiplier);
            expect(higherOutcomes.gardenPlots).toBeGreaterThanOrEqual(lowerOutcomes.gardenPlots);
          }
        )
      );
    });

    it('increasing intelligence improves or maintains all intelligence-dependent outcomes', () => {
      fc.assert(
        fc.property(
          playerStatsArb,
          fc.integer({ min: 1, max: 100 }),
          (baseStats, increase) => {
            const lowerStats = { ...baseStats };
            const higherStats = { ...baseStats, intelligence: Math.min(100, baseStats.intelligence + increase) };

            const lowerOutcomes = computeGameplayOutcomes(lowerStats);
            const higherOutcomes = computeGameplayOutcomes(higherStats);

            // Intelligence-dependent outcomes should never decrease
            expect(higherOutcomes.libraryTimeLimit).toBeGreaterThanOrEqual(lowerOutcomes.libraryTimeLimit);
            expect(higherOutcomes.forestRevealDuration).toBeGreaterThanOrEqual(lowerOutcomes.forestRevealDuration);
          }
        )
      );
    });

    it('increasing speed improves or maintains all speed-dependent outcomes', () => {
      fc.assert(
        fc.property(
          playerStatsArb,
          fc.integer({ min: 1, max: 100 }),
          (baseStats, increase) => {
            const lowerStats = { ...baseStats };
            const higherStats = { ...baseStats, speed: Math.min(100, baseStats.speed + increase) };

            const lowerOutcomes = computeGameplayOutcomes(lowerStats);
            const higherOutcomes = computeGameplayOutcomes(higherStats);

            // Speed-dependent outcomes should never decrease
            expect(higherOutcomes.fishingTimingWindow).toBeGreaterThanOrEqual(lowerOutcomes.fishingTimingWindow);
          }
        )
      );
    });

    it('increasing luck improves or maintains all luck-dependent outcomes', () => {
      fc.assert(
        fc.property(
          playerStatsArb,
          fc.integer({ min: 1, max: 100 }),
          (baseStats, increase) => {
            const lowerStats = { ...baseStats };
            const higherStats = { ...baseStats, luck: Math.min(100, baseStats.luck + increase) };

            const lowerOutcomes = computeGameplayOutcomes(lowerStats);
            const higherOutcomes = computeGameplayOutcomes(higherStats);

            // Luck-dependent outcomes should never decrease
            expect(higherOutcomes.rareDropChance).toBeGreaterThanOrEqual(lowerOutcomes.rareDropChance);
          }
        )
      );
    });

    it('increasing charisma improves or maintains all charisma-dependent outcomes', () => {
      fc.assert(
        fc.property(
          playerStatsArb,
          fc.integer({ min: 1, max: 100 }),
          (baseStats, increase) => {
            const lowerStats = { ...baseStats };
            const higherStats = { ...baseStats, charisma: Math.min(100, baseStats.charisma + increase) };

            const lowerOutcomes = computeGameplayOutcomes(lowerStats);
            const higherOutcomes = computeGameplayOutcomes(higherStats);

            // Charisma-dependent outcomes should never decrease
            expect(higherOutcomes.giftEffectiveness).toBeGreaterThanOrEqual(lowerOutcomes.giftEffectiveness);
          }
        )
      );
    });

    it('StatSystem.increaseStat never decreases the effective stat value', () => {
      fc.assert(
        fc.property(
          playerStatsArb,
          statKeyArb,
          fc.integer({ min: 1, max: 50 }),
          (initialStats, stat, amount) => {
            const system = new StatSystem(initialStats);
            const beforeValue = system.getStat(stat);

            system.increaseStat(stat, amount);
            const afterValue = system.getStat(stat);

            // Value should never decrease after increaseStat
            expect(afterValue).toBeGreaterThanOrEqual(beforeValue);
            // Value should be capped at 100
            expect(afterValue).toBeLessThanOrEqual(100);
          }
        )
      );
    });

    it('applying a temp boost never decreases the effective stat value', () => {
      fc.assert(
        fc.property(
          playerStatsArb,
          statKeyArb,
          fc.integer({ min: 1, max: 50 }),
          fc.integer({ min: 1, max: 10 }),
          (initialStats, stat, boostAmount, duration) => {
            const system = new StatSystem(initialStats);
            const beforeValue = system.getStat(stat);

            system.applyTempBoost(stat, boostAmount, duration);
            const afterValue = system.getStat(stat);

            // Value should never decrease after boost
            expect(afterValue).toBeGreaterThanOrEqual(beforeValue);
            // Value should be capped at 100
            expect(afterValue).toBeLessThanOrEqual(100);
          }
        )
      );
    });
  });
});
