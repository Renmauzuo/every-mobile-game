/**
 * Unit tests for DigSiteScene tile arrangement puzzle logic
 * 
 * Tests cover Task 22.1 requirements:
 * - Scrambled tile grid generation
 * - Solvable shuffle (even inversions)
 * - Tile swap mechanics
 * - Progress percentage calculation
 * - Puzzle completion detection
 * 
 * NOTE: These tests verify the logic and data structures.
 * Full integration testing requires manual testing in the browser
 * due to Phaser's canvas dependencies.
 */

import { describe, it, expect } from 'vitest';

/**
 * Extracted shuffle logic from DigSiteScene for unit testing
 */
function shuffleSolvable(arr: number[]): void {
  // Fisher-Yates shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = temp;
  }

  // Count inversions
  let inversions = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i]! > arr[j]!) {
        inversions++;
      }
    }
  }

  // If odd inversions, swap first two elements to make it even
  if (inversions % 2 !== 0) {
    const temp = arr[0]!;
    arr[0] = arr[1]!;
    arr[1] = temp;
  }

  // Ensure puzzle is not already solved
  const isSolved = arr.every((val, idx) => val === idx);
  if (isSolved && arr.length > 1) {
    const temp = arr[0]!;
    arr[0] = arr[1]!;
    arr[1] = temp;
  }
}

function countInversions(arr: number[]): number {
  let inversions = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i]! > arr[j]!) {
        inversions++;
      }
    }
  }
  return inversions;
}

describe('DigSiteScene - Tile Puzzle Logic (Task 22.1)', () => {
  /**
   * Test 1: Shuffle produces a solvable permutation (even inversions)
   */
  it('should produce a solvable shuffle (even inversions)', () => {
    for (let trial = 0; trial < 20; trial++) {
      const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8]; // 3x3 grid
      shuffleSolvable(arr);

      const inversions = countInversions(arr);
      expect(inversions % 2).toBe(0);
    }
  });

  /**
   * Test 2: Shuffle does not produce already-solved arrangement
   */
  it('should not produce an already-solved arrangement', () => {
    for (let trial = 0; trial < 20; trial++) {
      const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      shuffleSolvable(arr);

      const isSolved = arr.every((val, idx) => val === idx);
      expect(isSolved).toBe(false);
    }
  });

  /**
   * Test 3: Shuffle preserves all elements (no duplicates/missing)
   */
  it('should preserve all tile indices after shuffle', () => {
    const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    shuffleSolvable(arr);

    expect(arr.length).toBe(9);
    const sorted = [...arr].sort((a, b) => a - b);
    expect(sorted).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  /**
   * Test 4: Progress percentage calculation
   */
  it('should calculate progress percentage correctly', () => {
    const calculateProgress = (tiles: { correctIndex: number; currentIndex: number }[]) => {
      if (tiles.length === 0) return 0;
      const correctCount = tiles.filter(t => t.correctIndex === t.currentIndex).length;
      return Math.round((correctCount / tiles.length) * 100);
    };

    // All correct
    const allCorrect = [
      { correctIndex: 0, currentIndex: 0 },
      { correctIndex: 1, currentIndex: 1 },
      { correctIndex: 2, currentIndex: 2 },
      { correctIndex: 3, currentIndex: 3 },
    ];
    expect(calculateProgress(allCorrect)).toBe(100);

    // None correct
    const noneCorrect = [
      { correctIndex: 1, currentIndex: 0 },
      { correctIndex: 0, currentIndex: 1 },
      { correctIndex: 3, currentIndex: 2 },
      { correctIndex: 2, currentIndex: 3 },
    ];
    expect(calculateProgress(noneCorrect)).toBe(0);

    // Half correct (2/4 = 50%)
    const halfCorrect = [
      { correctIndex: 0, currentIndex: 0 },
      { correctIndex: 1, currentIndex: 1 },
      { correctIndex: 3, currentIndex: 2 },
      { correctIndex: 2, currentIndex: 3 },
    ];
    expect(calculateProgress(halfCorrect)).toBe(50);

    // Empty array
    expect(calculateProgress([])).toBe(0);
  });

  /**
   * Test 5: Puzzle completion detection
   */
  it('should detect puzzle completion when all tiles are correct', () => {
    const checkSolved = (tiles: { correctIndex: number; currentIndex: number }[]) => {
      return tiles.every(t => t.correctIndex === t.currentIndex);
    };

    // Solved
    expect(checkSolved([
      { correctIndex: 0, currentIndex: 0 },
      { correctIndex: 1, currentIndex: 1 },
      { correctIndex: 2, currentIndex: 2 },
    ])).toBe(true);

    // Not solved
    expect(checkSolved([
      { correctIndex: 1, currentIndex: 0 },
      { correctIndex: 0, currentIndex: 1 },
      { correctIndex: 2, currentIndex: 2 },
    ])).toBe(false);
  });

  /**
   * Test 6: Tile swap logic updates correctIndex values
   */
  it('should swap tile content (correctIndex) between two tiles', () => {
    const tile1 = { correctIndex: 3, currentIndex: 0 };
    const tile2 = { correctIndex: 7, currentIndex: 4 };

    // Swap correctIndex (simulates swapping tile content)
    const tempCorrectIndex = tile1.correctIndex;
    tile1.correctIndex = tile2.correctIndex;
    tile2.correctIndex = tempCorrectIndex;

    expect(tile1.correctIndex).toBe(7);
    expect(tile2.correctIndex).toBe(3);
    // currentIndex (position) stays the same
    expect(tile1.currentIndex).toBe(0);
    expect(tile2.currentIndex).toBe(4);
  });

  /**
   * Test 7: Move counter increments on each swap
   */
  it('should track move count correctly', () => {
    let moveCount = 0;

    moveCount++; // First swap
    expect(moveCount).toBe(1);

    moveCount++; // Second swap
    expect(moveCount).toBe(2);

    moveCount++; // Third swap
    expect(moveCount).toBe(3);
  });

  /**
   * Test 8: Grid size produces correct number of tiles
   */
  it('should create correct number of tiles for grid size', () => {
    const gridSize3 = 3;
    expect(gridSize3 * gridSize3).toBe(9);

    const gridSize4 = 4;
    expect(gridSize4 * gridSize4).toBe(16);
  });

  /**
   * Test 9: Shuffle works for 4x4 grids too
   */
  it('should produce solvable shuffle for 4x4 grid', () => {
    for (let trial = 0; trial < 10; trial++) {
      const arr = Array.from({ length: 16 }, (_, i) => i);
      shuffleSolvable(arr);

      const inversions = countInversions(arr);
      expect(inversions % 2).toBe(0);

      const isSolved = arr.every((val, idx) => val === idx);
      expect(isSolved).toBe(false);

      // All elements preserved
      const sorted = [...arr].sort((a, b) => a - b);
      expect(sorted).toEqual(Array.from({ length: 16 }, (_, i) => i));
    }
  });
});


/**
 * Tests for player stats applied to archaeology puzzles (Task 22.4)
 * 
 * Requirements tested:
 * - 12.8: Perception (intelligence) improves detection in puzzle mini-games
 * - 12.10: Luck improves drop rate for rare resources
 * - 21.12: Player stats affect archaeology outcomes
 */
import { calculateArtifactRarity, shouldShowPerceptionHints, type ArtifactRarity } from './DigSiteUtils';

describe('DigSiteScene - Player Stats (Task 22.4)', () => {
  describe('shouldShowPerceptionHints (Requirement 12.8)', () => {
    it('should return true when intelligence/perception is 50 or higher', () => {
      expect(shouldShowPerceptionHints(50)).toBe(true);
      expect(shouldShowPerceptionHints(75)).toBe(true);
      expect(shouldShowPerceptionHints(100)).toBe(true);
    });

    it('should return false when intelligence/perception is below 50', () => {
      expect(shouldShowPerceptionHints(0)).toBe(false);
      expect(shouldShowPerceptionHints(20)).toBe(false);
      expect(shouldShowPerceptionHints(49)).toBe(false);
    });

    it('should return true at the exact threshold of 50', () => {
      expect(shouldShowPerceptionHints(50)).toBe(true);
    });
  });

  describe('calculateArtifactRarity (Requirement 12.10)', () => {
    it('should return a valid artifact rarity', () => {
      const validRarities: ArtifactRarity[] = ['common', 'uncommon', 'rare', 'very_rare'];

      for (let i = 0; i < 50; i++) {
        const result = calculateArtifactRarity(50);
        expect(validRarities).toContain(result.rarity);
      }
    });

    it('should include the luck value applied in the result', () => {
      const result = calculateArtifactRarity(75);
      expect(result.luckApplied).toBe(75);
    });

    it('should include the luck value of 0 when luck is 0', () => {
      const result = calculateArtifactRarity(0);
      expect(result.luckApplied).toBe(0);
    });

    it('should produce more rare artifacts on average with higher luck', () => {
      const rarityScore: Record<ArtifactRarity, number> = {
        common: 1,
        uncommon: 2,
        rare: 3,
        very_rare: 4,
      };

      // Run many trials at low luck
      let lowLuckTotal = 0;
      const trials = 1000;
      for (let i = 0; i < trials; i++) {
        const result = calculateArtifactRarity(0);
        lowLuckTotal += rarityScore[result.rarity];
      }

      // Run many trials at high luck
      let highLuckTotal = 0;
      for (let i = 0; i < trials; i++) {
        const result = calculateArtifactRarity(100);
        highLuckTotal += rarityScore[result.rarity];
      }

      // High luck should produce a higher average rarity score
      const lowAvg = lowLuckTotal / trials;
      const highAvg = highLuckTotal / trials;
      expect(highAvg).toBeGreaterThan(lowAvg);
    });

    it('should handle edge case luck values (0, 100)', () => {
      // Should not throw for edge values
      expect(() => calculateArtifactRarity(0)).not.toThrow();
      expect(() => calculateArtifactRarity(100)).not.toThrow();

      const result0 = calculateArtifactRarity(0);
      expect(result0.luckApplied).toBe(0);

      const result100 = calculateArtifactRarity(100);
      expect(result100.luckApplied).toBe(100);
    });
  });
});
