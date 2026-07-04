import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import {
  RelationshipSystem,
  GIFT_BASE_VALUES,
  getFatigueMultiplier,
  GiftPreference,
} from './RelationshipSystem';
import { MENTOR_LEVELS } from '../types';

describe('RelationshipSystem - Property-Based Tests', () => {
  let system: RelationshipSystem;

  beforeEach(() => {
    system = new RelationshipSystem();
  });

  /**
   * Arbitrary for gift preference categories
   */
  const preferenceArb = fc.constantFrom<GiftPreference>('loved', 'liked', 'neutral', 'disliked');

  /**
   * Arbitrary for daily gift count (0 = first gift, 1 = second, 2+ = third or more)
   */
  const dailyGiftCountArb = fc.integer({ min: 0, max: 10 });

  describe('Property 4: Gift Relationship Point Calculation', () => {
    /**
     * **Validates: Requirements 3.5, 28.2, 28.8**
     * Formula: points = baseValue × fatigueMultiplier
     * All preference/fatigue combinations produce correct points.
     */
    it('gift points equal baseValue × fatigueMultiplier for all combinations', () => {
      fc.assert(
        fc.property(
          preferenceArb,
          dailyGiftCountArb,
          (preference, dailyCount) => {
            system.reset();
            const npcId = 'test_npc';
            const itemId = `item_${preference}`;

            // Register gift preferences so the NPC recognizes this item
            system.registerGiftPreferences(npcId, {
              loved: preference === 'loved' ? [itemId] : [],
              liked: preference === 'liked' ? [itemId] : [],
              neutral: [], // neutral is default for unregistered items
              disliked: preference === 'disliked' ? [itemId] : [],
            });

            // Simulate prior gifts to set up the fatigue count
            for (let i = 0; i < dailyCount; i++) {
              system.recordGift(npcId, itemId);
            }

            // Calculate expected points
            const baseValue = GIFT_BASE_VALUES[preference];
            const fatigueMultiplier = getFatigueMultiplier(dailyCount);
            const expectedPoints = Math.floor(baseValue * fatigueMultiplier);

            // Give the gift
            const result = system.giveGift(npcId, itemId);

            expect(result.pointsAwarded).toBe(expectedPoints);
            expect(result.preference).toBe(preference);
            expect(result.fatigueMultiplier).toBe(fatigueMultiplier);
          }
        )
      );
    });

    it('fatigue multiplier follows defined schedule: 1st=1.0, 2nd=0.5, 3rd+=0.1', () => {
      fc.assert(
        fc.property(
          dailyGiftCountArb,
          (dailyCount) => {
            const multiplier = getFatigueMultiplier(dailyCount);

            if (dailyCount === 0) {
              expect(multiplier).toBe(1.0);
            } else if (dailyCount === 1) {
              expect(multiplier).toBe(0.5);
            } else {
              expect(multiplier).toBe(0.1);
            }
          }
        )
      );
    });

    it('base values match specification: loved=20, liked=10, neutral=5, disliked=0', () => {
      fc.assert(
        fc.property(
          preferenceArb,
          (preference) => {
            const baseValue = GIFT_BASE_VALUES[preference];

            switch (preference) {
              case 'loved':
                expect(baseValue).toBe(20);
                break;
              case 'liked':
                expect(baseValue).toBe(10);
                break;
              case 'neutral':
                expect(baseValue).toBe(5);
                break;
              case 'disliked':
                expect(baseValue).toBe(0);
                break;
            }
          }
        )
      );
    });

    it('gift points are always non-negative regardless of preference and fatigue', () => {
      fc.assert(
        fc.property(
          preferenceArb,
          dailyGiftCountArb,
          (preference, dailyCount) => {
            const baseValue = GIFT_BASE_VALUES[preference];
            const fatigueMultiplier = getFatigueMultiplier(dailyCount);
            const points = Math.floor(baseValue * fatigueMultiplier);

            expect(points).toBeGreaterThanOrEqual(0);
          }
        )
      );
    });
  });

  describe('Property 6: Relationship Level Benefits Monotonicity', () => {
    /**
     * **Validates: Requirements 5.1, 5.2, 5.3**
     * Higher relationship levels provide equal or better benefits.
     * Normal_Play count, drop rate, and resources never decrease.
     */
    it('Normal_Play count never decreases as mentor level increases', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 5 }),
          fc.integer({ min: 1, max: 6 }),
          (lowerLevel, levelDiff) => {
            const higherLevel = Math.min(6, lowerLevel + levelDiff);
            if (higherLevel <= lowerLevel) return; // Skip if no actual increase

            const npcId = 'test_mentor';
            system.reset();

            // Set points to reach lowerLevel
            const lowerPoints = MENTOR_LEVELS[lowerLevel]?.totalPointsFromStart ?? 0;
            system.addPoints(npcId, lowerPoints);
            const lowerPlayCount = system.getNormalPlayCount(npcId);

            // Reset and set points to reach higherLevel
            system.reset();
            const higherPoints = MENTOR_LEVELS[higherLevel]?.totalPointsFromStart ?? 0;
            system.addPoints(npcId, higherPoints);
            const higherPlayCount = system.getNormalPlayCount(npcId);

            expect(higherPlayCount).toBeGreaterThanOrEqual(lowerPlayCount);
          }
        )
      );
    });

    it('drop rate bonus never decreases as mentor level increases', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 5 }),
          fc.integer({ min: 1, max: 6 }),
          (lowerLevel, levelDiff) => {
            const higherLevel = Math.min(6, lowerLevel + levelDiff);
            if (higherLevel <= lowerLevel) return;

            const npcId = 'test_mentor';
            system.reset();

            // Set points to reach lowerLevel
            const lowerPoints = MENTOR_LEVELS[lowerLevel]?.totalPointsFromStart ?? 0;
            system.addPoints(npcId, lowerPoints);
            const lowerDropRate = system.getDropRateBonus(npcId);

            // Reset and set points to reach higherLevel
            system.reset();
            const higherPoints = MENTOR_LEVELS[higherLevel]?.totalPointsFromStart ?? 0;
            system.addPoints(npcId, higherPoints);
            const higherDropRate = system.getDropRateBonus(npcId);

            expect(higherDropRate).toBeGreaterThanOrEqual(lowerDropRate);
          }
        )
      );
    });

    it('unlocked resources never decrease (are superset) as mentor level increases', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 5 }),
          fc.integer({ min: 1, max: 6 }),
          (lowerLevel, levelDiff) => {
            const higherLevel = Math.min(6, lowerLevel + levelDiff);
            if (higherLevel <= lowerLevel) return;

            const npcId = 'test_mentor';
            system.reset();

            // Set points to reach lowerLevel
            const lowerPoints = MENTOR_LEVELS[lowerLevel]?.totalPointsFromStart ?? 0;
            system.addPoints(npcId, lowerPoints);
            const lowerResources = system.getUnlockedResources(npcId);

            // Reset and set points to reach higherLevel
            system.reset();
            const higherPoints = MENTOR_LEVELS[higherLevel]?.totalPointsFromStart ?? 0;
            system.addPoints(npcId, higherPoints);
            const higherResources = system.getUnlockedResources(npcId);

            // Higher level should have at least all resources from lower level
            expect(higherResources.length).toBeGreaterThanOrEqual(lowerResources.length);
            // Every resource available at lowerLevel should still be available at higherLevel
            for (const resource of lowerResources) {
              expect(higherResources).toContain(resource);
            }
          }
        )
      );
    });

    it('all mentor level benefits are monotonically non-decreasing across full level range', () => {
      // Test every consecutive level pair 0→1, 1→2, ..., 5→6
      for (let level = 0; level < 6; level++) {
        const npcId = 'test_mentor';

        system.reset();
        const lowerPoints = MENTOR_LEVELS[level]?.totalPointsFromStart ?? 0;
        system.addPoints(npcId, lowerPoints);
        const lowerPlayCount = system.getNormalPlayCount(npcId);
        const lowerDropRate = system.getDropRateBonus(npcId);
        const lowerResources = system.getUnlockedResources(npcId);

        system.reset();
        const higherPoints = MENTOR_LEVELS[level + 1]?.totalPointsFromStart ?? 0;
        system.addPoints(npcId, higherPoints);
        const higherPlayCount = system.getNormalPlayCount(npcId);
        const higherDropRate = system.getDropRateBonus(npcId);
        const higherResources = system.getUnlockedResources(npcId);

        expect(higherPlayCount).toBeGreaterThanOrEqual(lowerPlayCount);
        expect(higherDropRate).toBeGreaterThanOrEqual(lowerDropRate);
        expect(higherResources.length).toBeGreaterThanOrEqual(lowerResources.length);
      }
    });
  });
});
