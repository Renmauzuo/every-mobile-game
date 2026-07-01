/**
 * Tests for DiminishingReturnsTracker
 * 
 * Task 8.1: Implement DiminishingReturnsTracker
 * 
 * Validates:
 * - Recording play sessions
 * - Calculating drop rate modifiers based on play count and relationship level
 * - Daily reset functionality
 * - Save/load functionality
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DiminishingReturnsTracker } from './DiminishingReturnsTracker';

describe('DiminishingReturnsTracker', () => {
  let tracker: DiminishingReturnsTracker;

  beforeEach(() => {
    tracker = new DiminishingReturnsTracker();
  });

  describe('recordPlay and getPlayCount', () => {
    it('should start with zero play count for all locations', () => {
      expect(tracker.getPlayCount('mine')).toBe(0);
      expect(tracker.getPlayCount('garden')).toBe(0);
      expect(tracker.getPlayCount('library')).toBe(0);
    });

    it('should increment play count when recording plays', () => {
      tracker.recordPlay('mine');
      expect(tracker.getPlayCount('mine')).toBe(1);
      
      tracker.recordPlay('mine');
      expect(tracker.getPlayCount('mine')).toBe(2);
      
      tracker.recordPlay('mine');
      expect(tracker.getPlayCount('mine')).toBe(3);
    });

    it('should track play counts independently per location', () => {
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('garden');
      tracker.recordPlay('library');
      tracker.recordPlay('library');
      tracker.recordPlay('library');
      
      expect(tracker.getPlayCount('mine')).toBe(2);
      expect(tracker.getPlayCount('garden')).toBe(1);
      expect(tracker.getPlayCount('library')).toBe(3);
    });
  });

  describe('getDropRateModifier - Stranger level (level 0)', () => {
    const level0 = 0;
    const normalPlayLimit = 5; // Requirement 8.6

    it('should return 100% within normal play limit (≤5 plays)', () => {
      // Requirement 8.2: 100% Drop_Rate within Normal_Play limit
      expect(tracker.getDropRateModifier('mine', level0)).toBe(100); // 0 plays
      
      tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', level0)).toBe(100); // 1 play
      
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', level0)).toBe(100); // 5 plays (at limit)
    });

    it('should return 50% when exceeds normal play limit but ≤ 2×limit (6-10 plays)', () => {
      // Requirement 8.3: 50% Drop_Rate when exceeds Normal_Play limit
      for (let i = 0; i < 6; i++) {
        tracker.recordPlay('mine');
      }
      expect(tracker.getDropRateModifier('mine', level0)).toBe(50); // 6 plays (just over limit)
      
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', level0)).toBe(50); // 10 plays (at 2× limit)
    });

    it('should return 25% when significantly exceeds normal play limit (>10 plays)', () => {
      // Requirement 8.4: 25% Drop_Rate when significantly exceeds Normal_Play limit
      for (let i = 0; i < 11; i++) {
        tracker.recordPlay('mine');
      }
      expect(tracker.getDropRateModifier('mine', level0)).toBe(25); // 11 plays (over 2× limit)
      
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', level0)).toBe(25); // 15 plays (well over limit)
    });
  });

  describe('getDropRateModifier - Various relationship levels', () => {
    it('should use correct normal play limits for each level', () => {
      // Test all relationship levels have correct thresholds
      
      // Level 1: normal limit = 7
      for (let i = 0; i < 7; i++) tracker.recordPlay('level1');
      expect(tracker.getDropRateModifier('level1', 1)).toBe(100); // At limit
      tracker.recordPlay('level1');
      expect(tracker.getDropRateModifier('level1', 1)).toBe(50); // Over limit
      
      // Level 2 (Friend): normal limit = 7
      for (let i = 0; i < 7; i++) tracker.recordPlay('level2');
      expect(tracker.getDropRateModifier('level2', 2)).toBe(100);
      tracker.recordPlay('level2');
      expect(tracker.getDropRateModifier('level2', 2)).toBe(50);
      
      // Level 3: normal limit = 9
      for (let i = 0; i < 9; i++) tracker.recordPlay('level3');
      expect(tracker.getDropRateModifier('level3', 3)).toBe(100);
      tracker.recordPlay('level3');
      expect(tracker.getDropRateModifier('level3', 3)).toBe(50);
      
      // Level 4 (Close Friend): normal limit = 9
      for (let i = 0; i < 9; i++) tracker.recordPlay('level4');
      expect(tracker.getDropRateModifier('level4', 4)).toBe(100);
      tracker.recordPlay('level4');
      expect(tracker.getDropRateModifier('level4', 4)).toBe(50);
      
      // Level 5: normal limit = 12
      for (let i = 0; i < 12; i++) tracker.recordPlay('level5');
      expect(tracker.getDropRateModifier('level5', 5)).toBe(100);
      tracker.recordPlay('level5');
      expect(tracker.getDropRateModifier('level5', 5)).toBe(50);
      
      // Level 6 (Respected Elder): normal limit = 15
      for (let i = 0; i < 15; i++) tracker.recordPlay('level6');
      expect(tracker.getDropRateModifier('level6', 6)).toBe(100);
      tracker.recordPlay('level6');
      expect(tracker.getDropRateModifier('level6', 6)).toBe(50);
    });

    it('should apply correct modifiers at level 6 boundaries', () => {
      const level6 = 6;
      const normalLimit = 15;
      
      // Within limit: 100%
      for (let i = 0; i < 15; i++) tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', level6)).toBe(100);
      
      // Over limit but ≤ 2×limit (16-30): 50%
      tracker.recordPlay('mine'); // 16 plays
      expect(tracker.getDropRateModifier('mine', level6)).toBe(50);
      
      for (let i = 0; i < 14; i++) tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', level6)).toBe(50); // 30 plays (at 2× limit)
      
      // Over 2×limit (>30): 25%
      tracker.recordPlay('mine'); // 31 plays
      expect(tracker.getDropRateModifier('mine', level6)).toBe(25);
    });
  });

  describe('dailyReset', () => {
    it('should clear all play counts', () => {
      // Requirement 8.5: Daily reset restores full Normal_Play count for all Locations
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('garden');
      tracker.recordPlay('garden');
      tracker.recordPlay('library');
      
      expect(tracker.getPlayCount('mine')).toBe(3);
      expect(tracker.getPlayCount('garden')).toBe(2);
      expect(tracker.getPlayCount('library')).toBe(1);
      
      tracker.dailyReset();
      
      expect(tracker.getPlayCount('mine')).toBe(0);
      expect(tracker.getPlayCount('garden')).toBe(0);
      expect(tracker.getPlayCount('library')).toBe(0);
    });

    it('should update last reset timestamp', () => {
      const beforeReset = tracker.getLastResetTimestamp();
      
      // Wait a tiny bit to ensure timestamp changes
      const startTime = Date.now();
      while (Date.now() === startTime) {
        // Busy wait for 1ms
      }
      
      tracker.dailyReset();
      const afterReset = tracker.getLastResetTimestamp();
      
      expect(afterReset).toBeGreaterThan(beforeReset);
    });

    it('should restore full 100% drop rate after reset', () => {
      // Record many plays to hit 25% drop rate
      for (let i = 0; i < 20; i++) {
        tracker.recordPlay('mine');
      }
      expect(tracker.getDropRateModifier('mine', 0)).toBe(25);
      
      // Reset and verify back to 100%
      tracker.dailyReset();
      expect(tracker.getDropRateModifier('mine', 0)).toBe(100);
    });
  });

  describe('exportData and importData', () => {
    it('should export and import play counts correctly', () => {
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('garden');
      tracker.recordPlay('library');
      tracker.recordPlay('library');
      
      const exported = tracker.exportData();
      
      const newTracker = new DiminishingReturnsTracker();
      newTracker.importData(exported);
      
      expect(newTracker.getPlayCount('mine')).toBe(3);
      expect(newTracker.getPlayCount('garden')).toBe(1);
      expect(newTracker.getPlayCount('library')).toBe(2);
    });

    it('should export and import last reset timestamp', () => {
      const originalTimestamp = tracker.getLastResetTimestamp();
      const exported = tracker.exportData();
      
      const newTracker = new DiminishingReturnsTracker();
      newTracker.importData(exported);
      
      expect(newTracker.getLastResetTimestamp()).toBe(originalTimestamp);
    });

    it('should preserve drop rate modifiers after import', () => {
      for (let i = 0; i < 8; i++) {
        tracker.recordPlay('mine');
      }
      
      const modifierBefore = tracker.getDropRateModifier('mine', 0);
      const exported = tracker.exportData();
      
      const newTracker = new DiminishingReturnsTracker();
      newTracker.importData(exported);
      
      const modifierAfter = newTracker.getDropRateModifier('mine', 0);
      expect(modifierAfter).toBe(modifierBefore);
    });
  });

  describe('reset', () => {
    it('should clear all state', () => {
      tracker.recordPlay('mine');
      tracker.recordPlay('mine');
      tracker.recordPlay('garden');
      
      tracker.reset();
      
      expect(tracker.getPlayCount('mine')).toBe(0);
      expect(tracker.getPlayCount('garden')).toBe(0);
      expect(tracker.getDropRateModifier('mine', 0)).toBe(100);
    });
  });

  describe('Edge cases', () => {
    it('should handle unknown relationship levels by defaulting to 5 play limit', () => {
      // If an invalid level is passed, should default to Stranger (5 plays)
      for (let i = 0; i < 5; i++) tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', 999)).toBe(100); // At limit
      
      tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', 999)).toBe(50); // Over limit
    });

    it('should handle negative relationship levels by defaulting to 5 play limit', () => {
      for (let i = 0; i < 5; i++) tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', -1)).toBe(100);
      
      tracker.recordPlay('mine');
      expect(tracker.getDropRateModifier('mine', -1)).toBe(50);
    });

    it('should handle empty string location ids', () => {
      tracker.recordPlay('');
      expect(tracker.getPlayCount('')).toBe(1);
      expect(tracker.getDropRateModifier('', 0)).toBe(100);
    });

    it('should handle very large play counts', () => {
      for (let i = 0; i < 1000; i++) {
        tracker.recordPlay('mine');
      }
      expect(tracker.getPlayCount('mine')).toBe(1000);
      expect(tracker.getDropRateModifier('mine', 0)).toBe(25); // Well over 2× limit
    });
  });

  describe('Tier boundary precision', () => {
    it('should apply exact thresholds at tier boundaries for level 0', () => {
      const level = 0;
      const normalLimit = 5;
      
      // Test exact boundary: plays 0-5 should be 100%
      for (let plays = 0; plays <= normalLimit; plays++) {
        const testTracker = new DiminishingReturnsTracker();
        for (let i = 0; i < plays; i++) {
          testTracker.recordPlay('test');
        }
        expect(testTracker.getDropRateModifier('test', level)).toBe(100);
      }
      
      // Test exact boundary: plays 6-10 should be 50%
      for (let plays = normalLimit + 1; plays <= normalLimit * 2; plays++) {
        const testTracker = new DiminishingReturnsTracker();
        for (let i = 0; i < plays; i++) {
          testTracker.recordPlay('test');
        }
        expect(testTracker.getDropRateModifier('test', level)).toBe(50);
      }
      
      // Test exact boundary: plays >10 should be 25%
      for (let plays = normalLimit * 2 + 1; plays <= normalLimit * 2 + 5; plays++) {
        const testTracker = new DiminishingReturnsTracker();
        for (let i = 0; i < plays; i++) {
          testTracker.recordPlay('test');
        }
        expect(testTracker.getDropRateModifier('test', level)).toBe(25);
      }
    });

    it('should apply exact thresholds at tier boundaries for level 6', () => {
      const level = 6;
      const normalLimit = 15;
      
      // Test exact boundary: plays 0-15 should be 100%
      const testTracker1 = new DiminishingReturnsTracker();
      for (let i = 0; i < 15; i++) {
        testTracker1.recordPlay('test');
      }
      expect(testTracker1.getDropRateModifier('test', level)).toBe(100);
      
      // Test exact boundary: plays 16-30 should be 50%
      testTracker1.recordPlay('test'); // 16 plays
      expect(testTracker1.getDropRateModifier('test', level)).toBe(50);
      
      for (let i = 0; i < 14; i++) {
        testTracker1.recordPlay('test');
      }
      expect(testTracker1.getDropRateModifier('test', level)).toBe(50); // 30 plays
      
      // Test exact boundary: plays >30 should be 25%
      testTracker1.recordPlay('test'); // 31 plays
      expect(testTracker1.getDropRateModifier('test', level)).toBe(25);
    });
  });
});
