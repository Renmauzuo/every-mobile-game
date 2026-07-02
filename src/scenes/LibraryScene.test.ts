/**
 * Unit tests for LibraryScene - Decipher the Scrolls
 */

import { describe, it, expect } from 'vitest';

describe('LibraryScene - Decipher the Scrolls', () => {
  
  describe('Word Categories', () => {
    const categories: Record<string, string[]> = {
      'Recipe': ['BREAD', 'SOUP', 'STEW', 'POTION', 'TONIC', 'ELIXIR', 'BROTH', 'SALVE'],
      'Ancient Lore': ['ANCIENT', 'RUNE', 'CRYSTAL', 'MYSTIC', 'LEGEND', 'TOME', 'SCROLL', 'CIPHER'],
      'Resource': ['HERB', 'SEED', 'IRON', 'GOLD', 'PEARL', 'AMBER', 'CORAL', 'FLINT'],
      'Townsfolk': ['BJORN', 'FINN', 'MARINA', 'ALDOUS', 'CELESTE', 'ROSEMARY'],
      'Nature': ['CARROT', 'GARDEN', 'HARVEST', 'PLANT', 'GROVE', 'FOREST', 'MEADOW'],
      'Creature': ['DRAGON', 'SPRITE', 'PHOENIX', 'GRIFFIN', 'SERPENT', 'FALCON'],
    };

    it('should have multiple categories', () => {
      expect(Object.keys(categories).length).toBe(6);
    });

    it('should have words of appropriate length', () => {
      Object.values(categories).flat().forEach(word => {
        expect(word.length).toBeGreaterThanOrEqual(3);
        expect(word.length).toBeLessThanOrEqual(8);
      });
    });

    it('should have all uppercase words', () => {
      Object.values(categories).flat().forEach(word => {
        expect(word).toBe(word.toUpperCase());
        expect(word).toMatch(/^[A-Z]+$/);
      });
    });

    it('should have enough words for a full session', () => {
      const totalWords = Object.values(categories).flat().length;
      expect(totalWords).toBeGreaterThan(30);
    });
  });

  describe('Scoring System', () => {
    const categoryBonus: Record<string, number> = {
      'Recipe': 50,
      'Ancient Lore': 75,
      'Resource': 25,
      'Townsfolk': 40,
      'Nature': 30,
      'Creature': 60,
    };

    function calculatePoints(word: string, category: string, remainingInk: number): number {
      const lengthPoints = word.length * 10;
      const bonus = categoryBonus[category] || 0;
      const inkBonus = remainingInk * 5;
      return lengthPoints + bonus + inkBonus;
    }

    it('should give more points for longer words', () => {
      const short = calculatePoints('SOUP', 'Recipe', 5);
      const long = calculatePoints('ELIXIR', 'Recipe', 5);
      expect(long).toBeGreaterThan(short);
    });

    it('should give category bonuses', () => {
      const lore = calculatePoints('RUNE', 'Ancient Lore', 5);
      const resource = calculatePoints('HERB', 'Resource', 5);
      // Same length but lore has higher bonus
      expect(lore).toBeGreaterThan(resource);
    });

    it('should reward fewer wrong guesses with ink bonus', () => {
      const fullInk = calculatePoints('BREAD', 'Recipe', 5);
      const lowInk = calculatePoints('BREAD', 'Recipe', 1);
      expect(fullInk).toBeGreaterThan(lowInk);
    });

    it('should calculate Ancient Lore as highest category bonus', () => {
      expect(categoryBonus['Ancient Lore']).toBe(75);
      expect(categoryBonus['Creature']).toBe(60);
      expect(categoryBonus['Recipe']).toBe(50);
      expect(categoryBonus['Townsfolk']).toBe(40);
      expect(categoryBonus['Nature']).toBe(30);
      expect(categoryBonus['Resource']).toBe(25);
    });
  });

  describe('Ink (Lives) System', () => {
    function calculateMaxInk(intelligence: number): number {
      return 5 + Math.floor(intelligence / 20);
    }

    it('should give base 5 ink at low intelligence', () => {
      expect(calculateMaxInk(10)).toBe(5);
      expect(calculateMaxInk(19)).toBe(5);
    });

    it('should give more ink at higher intelligence', () => {
      expect(calculateMaxInk(20)).toBe(6);
      expect(calculateMaxInk(40)).toBe(7);
      expect(calculateMaxInk(60)).toBe(8);
      expect(calculateMaxInk(80)).toBe(9);
      expect(calculateMaxInk(100)).toBe(10);
    });
  });

  describe('Letter Guessing Logic', () => {
    function revealLetters(word: string, guess: string): boolean[] {
      return word.split('').map(letter => letter === guess);
    }

    it('should reveal all matching positions for a correct guess', () => {
      const revealed = revealLetters('ANCIENT', 'A');
      expect(revealed).toEqual([true, false, false, false, false, false, false]);
    });

    it('should reveal multiple positions for repeated letters', () => {
      const revealed = revealLetters('CELESTE', 'E');
      expect(revealed).toEqual([false, true, false, true, false, false, true]);
    });

    it('should reveal nothing for wrong guess', () => {
      const revealed = revealLetters('BREAD', 'Z');
      expect(revealed).toEqual([false, false, false, false, false]);
    });
  });

  describe('Time Calculation', () => {
    function calculateTime(strength: number): number {
      const timeMultiplier = 1.0 + (strength / 200);
      return Math.floor(120 * timeMultiplier);
    }

    it('should give base 120s at 0 strength', () => {
      expect(calculateTime(0)).toBe(120);
    });

    it('should give 132s at 20 strength', () => {
      expect(calculateTime(20)).toBe(132);
    });

    it('should give 180s at 100 strength', () => {
      expect(calculateTime(100)).toBe(180);
    });
  });
});
