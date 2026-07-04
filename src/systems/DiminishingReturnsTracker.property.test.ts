import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { DiminishingReturnsTracker } from './DiminishingReturnsTracker';

/**
 * Property 7: Diminishing Returns Tier Application
 * **Validates: Requirements 8.2, 8.3, 8.4**
 * 
 * Test exact drop rate modifiers at threshold boundaries.
 * Verify 100% / 50% / 25% tiers apply correctly.
 */
describe('DiminishingReturnsTracker - Property-Based Tests', () => {
  let tracker: DiminishingReturnsTracker;

  beforeEach(() => {
    tracker = new DiminishingReturnsTracker();
  });

  // Arbitrary for location IDs
  const locationArb = fc.constantFrom('mine', 'garden', 'library', 'fishing_dock', 'forest', 'studio');

  // Arbitrary for NPC relationship levels (0-6)
  const relationshipLevelArb = fc.integer({ min: 0, max: 6 });

  // Known normal play limits by level
  const normalPlayByLevel: Record<number, number> = {
    0: 5,
    1: 7,
    2: 7,
    3: 9,
    4: 9,
    5: 12,
    6: 15,
  };

  describe('Property 7: Diminishing Returns Tier Application', () => {
    /**
     * **Validates: Requirements 8.2, 8.3, 8.4**
     */

    it('100% drop rate when play count is within normal play limit', () => {
      fc.assert(
        fc.property(
          locationArb,
          relationshipLevelArb,
          (location, level) => {
            tracker.reset();
            const limit = normalPlayByLevel[level]!;

            // Play exactly up to the limit
            for (let i = 0; i < limit; i++) {
              tracker.recordPlay(location);
            }

            // At exactly the limit, should still be 100%
            const modifier = tracker.getDropRateModifier(location, level);
            expect(modifier).toBe(100);
          }
        )
      );
    });

    it('100% drop rate for any play count at or below the normal play limit', () => {
      fc.assert(
        fc.property(
          locationArb,
          relationshipLevelArb,
          fc.integer({ min: 0, max: 15 }),
          (location, level, playCount) => {
            tracker.reset();
            const limit = normalPlayByLevel[level]!;

            // Only test play counts within the limit
            const actualPlayCount = Math.min(playCount, limit);

            for (let i = 0; i < actualPlayCount; i++) {
              tracker.recordPlay(location);
            }

            const modifier = tracker.getDropRateModifier(location, level);
            expect(modifier).toBe(100);
          }
        )
      );
    });

    it('50% drop rate when play count exceeds normal limit but is within 2x limit', () => {
      fc.assert(
        fc.property(
          locationArb,
          relationshipLevelArb,
          fc.integer({ min: 1, max: 15 }), // extra plays beyond limit
          (location, level, extraPlays) => {
            tracker.reset();
            const limit = normalPlayByLevel[level]!;

            // Play exactly limit + extraPlays, where extraPlays stays within another limit
            const totalPlays = limit + Math.min(extraPlays, limit);

            for (let i = 0; i < totalPlays; i++) {
              tracker.recordPlay(location);
            }

            // Play count > limit but <= 2*limit should give 50%
            const currentPlayCount = tracker.getPlayCount(location);
            if (currentPlayCount > limit && currentPlayCount <= limit * 2) {
              const modifier = tracker.getDropRateModifier(location, level);
              expect(modifier).toBe(50);
            }
          }
        )
      );
    });

    it('25% drop rate when play count significantly exceeds normal limit (> 2x)', () => {
      fc.assert(
        fc.property(
          locationArb,
          relationshipLevelArb,
          fc.integer({ min: 1, max: 20 }), // extra plays beyond 2x limit
          (location, level, extraPlays) => {
            tracker.reset();
            const limit = normalPlayByLevel[level]!;

            // Play more than 2x the limit
            const totalPlays = limit * 2 + extraPlays;

            for (let i = 0; i < totalPlays; i++) {
              tracker.recordPlay(location);
            }

            const modifier = tracker.getDropRateModifier(location, level);
            expect(modifier).toBe(25);
          }
        )
      );
    });

    it('drop rate modifier is always one of exactly 100, 50, or 25', () => {
      fc.assert(
        fc.property(
          locationArb,
          relationshipLevelArb,
          fc.integer({ min: 0, max: 50 }), // arbitrary play count
          (location, level, playCount) => {
            tracker.reset();

            for (let i = 0; i < playCount; i++) {
              tracker.recordPlay(location);
            }

            const modifier = tracker.getDropRateModifier(location, level);
            expect([100, 50, 25]).toContain(modifier);
          }
        )
      );
    });

    it('exact boundary: play count == limit gives 100%, play count == limit+1 gives 50%', () => {
      fc.assert(
        fc.property(
          locationArb,
          relationshipLevelArb,
          (location, level) => {
            const limit = normalPlayByLevel[level]!;

            // At exactly the limit -> 100%
            tracker.reset();
            for (let i = 0; i < limit; i++) {
              tracker.recordPlay(location);
            }
            expect(tracker.getDropRateModifier(location, level)).toBe(100);

            // At limit + 1 -> 50%
            tracker.recordPlay(location);
            expect(tracker.getDropRateModifier(location, level)).toBe(50);
          }
        )
      );
    });

    it('exact boundary: play count == 2*limit gives 50%, play count == 2*limit+1 gives 25%', () => {
      fc.assert(
        fc.property(
          locationArb,
          relationshipLevelArb,
          (location, level) => {
            const limit = normalPlayByLevel[level]!;

            // At exactly 2x limit -> 50%
            tracker.reset();
            for (let i = 0; i < limit * 2; i++) {
              tracker.recordPlay(location);
            }
            expect(tracker.getDropRateModifier(location, level)).toBe(50);

            // At 2x limit + 1 -> 25%
            tracker.recordPlay(location);
            expect(tracker.getDropRateModifier(location, level)).toBe(25);
          }
        )
      );
    });
  });
});
