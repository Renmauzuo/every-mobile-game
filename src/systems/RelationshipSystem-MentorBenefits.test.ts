/**
 * RelationshipSystem-MentorBenefits.test.ts
 * 
 * Unit tests for Task 3.4: Mentor NPC Relationship Benefits
 * 
 * Tests the four key methods:
 * - getNormalPlayCount(npcId)
 * - getDropRateBonus(npcId)
 * - getUnlockedResources(npcId)
 * - getDiminishingReturnsModifier(npcId)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RelationshipSystem } from './RelationshipSystem';
import { MENTOR_LEVELS } from '../types/index';

describe('RelationshipSystem - Task 3.4: Mentor NPC Benefits', () => {
  let system: RelationshipSystem;

  beforeEach(() => {
    system = new RelationshipSystem();
  });

  describe('getNormalPlayCount', () => {
    it('should return 5 Normal Play count at level 0 (Stranger)', () => {
      // Level 0: 0 points
      const npcId = 'bjorn';
      system.addPoints(npcId, 0);
      
      expect(system.getNormalPlayCount(npcId)).toBe(5);
    });

    it('should return 7 Normal Play count at level 1', () => {
      // Level 1: 100 points
      const npcId = 'bjorn';
      system.addPoints(npcId, 100);
      
      expect(system.getNormalPlayCount(npcId)).toBe(7);
    });

    it('should return 7 Normal Play count at level 2 (Friend)', () => {
      // Level 2: 250 points
      const npcId = 'bjorn';
      system.addPoints(npcId, 250);
      
      expect(system.getNormalPlayCount(npcId)).toBe(7);
    });

    it('should return 9 Normal Play count at level 3', () => {
      // Level 3: 450 points
      const npcId = 'bjorn';
      system.addPoints(npcId, 450);
      
      expect(system.getNormalPlayCount(npcId)).toBe(9);
    });

    it('should return 9 Normal Play count at level 4 (Close Friend)', () => {
      // Level 4: 700 points
      const npcId = 'bjorn';
      system.addPoints(npcId, 700);
      
      expect(system.getNormalPlayCount(npcId)).toBe(9);
    });

    it('should return 12 Normal Play count at level 5', () => {
      // Level 5: 1000 points
      const npcId = 'bjorn';
      system.addPoints(npcId, 1000);
      
      expect(system.getNormalPlayCount(npcId)).toBe(12);
    });

    it('should return 15 Normal Play count at level 6 (Respected Elder)', () => {
      // Level 6: 1350 points
      const npcId = 'bjorn';
      system.addPoints(npcId, 1350);
      
      expect(system.getNormalPlayCount(npcId)).toBe(15);
    });

    it('should never decrease Normal Play count as level increases', () => {
      const npcId = 'bjorn';
      let previousCount = 0;
      
      for (const levelData of MENTOR_LEVELS) {
        // Reset and set to new level
        system.reset();
        system.addPoints(npcId, levelData.totalPointsFromStart);
        const currentCount = system.getNormalPlayCount(npcId);
        
        expect(currentCount).toBeGreaterThanOrEqual(previousCount);
        previousCount = currentCount;
      }
    });
  });

  describe('getDropRateBonus', () => {
    it('should return 0% drop rate bonus at level 0 (Stranger)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 0);
      
      expect(system.getDropRateBonus(npcId)).toBe(0);
    });

    it('should return 0% drop rate bonus at level 1', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 100);
      
      expect(system.getDropRateBonus(npcId)).toBe(0);
    });

    it('should return 10% drop rate bonus at level 2 (Friend)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 250);
      
      expect(system.getDropRateBonus(npcId)).toBe(10);
    });

    it('should return 15% drop rate bonus at level 3', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 450);
      
      expect(system.getDropRateBonus(npcId)).toBe(15);
    });

    it('should return 15% drop rate bonus at level 4 (Close Friend)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 700);
      
      expect(system.getDropRateBonus(npcId)).toBe(15);
    });

    it('should return 20% drop rate bonus at level 5', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 1000);
      
      expect(system.getDropRateBonus(npcId)).toBe(20);
    });

    it('should return 25% drop rate bonus at level 6 (Respected Elder)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 1350);
      
      expect(system.getDropRateBonus(npcId)).toBe(25);
    });

    it('should never decrease drop rate bonus as level increases', () => {
      const npcId = 'bjorn';
      let previousBonus = 0;
      
      for (const levelData of MENTOR_LEVELS) {
        // Reset and set to new level
        system.reset();
        system.addPoints(npcId, levelData.totalPointsFromStart);
        const currentBonus = system.getDropRateBonus(npcId);
        
        expect(currentBonus).toBeGreaterThanOrEqual(previousBonus);
        previousBonus = currentBonus;
      }
    });
  });

  describe('getUnlockedResources', () => {
    it('should unlock only common resources at level 0 (Stranger)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 0);
      
      const unlocked = system.getUnlockedResources(npcId);
      expect(unlocked).toContain('common');
      expect(unlocked).toHaveLength(1);
    });

    it('should unlock common resources at level 1', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 100);
      
      const unlocked = system.getUnlockedResources(npcId);
      expect(unlocked).toContain('common');
      expect(unlocked).toHaveLength(1);
    });

    it('should unlock common, uncommon, and rare at level 2 (Friend)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 250);
      
      const unlocked = system.getUnlockedResources(npcId);
      expect(unlocked).toContain('common');
      expect(unlocked).toContain('uncommon');
      expect(unlocked).toContain('rare');
      expect(unlocked).toHaveLength(3);
    });

    it('should unlock very_rare resources at level 4 (Close Friend)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 700);
      
      const unlocked = system.getUnlockedResources(npcId);
      expect(unlocked).toContain('common');
      expect(unlocked).toContain('uncommon');
      expect(unlocked).toContain('rare');
      expect(unlocked).toContain('very_rare');
      expect(unlocked).toHaveLength(4);
    });

    it('should maintain all unlocks at level 6 (Respected Elder)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 1350);
      
      const unlocked = system.getUnlockedResources(npcId);
      expect(unlocked).toContain('common');
      expect(unlocked).toContain('uncommon');
      expect(unlocked).toContain('rare');
      expect(unlocked).toContain('very_rare');
      expect(unlocked).toHaveLength(4);
    });

    it('should never decrease unlocked resources as level increases', () => {
      const npcId = 'bjorn';
      let previousUnlocks = new Set<string>();
      
      for (const levelData of MENTOR_LEVELS) {
        // Reset and set to new level
        system.reset();
        system.addPoints(npcId, levelData.totalPointsFromStart);
        const currentUnlocks = new Set(system.getUnlockedResources(npcId));
        
        // All previous unlocks should still be present
        for (const resource of previousUnlocks) {
          expect(currentUnlocks.has(resource)).toBe(true);
        }
        
        // Current unlocks should be equal or greater than previous
        expect(currentUnlocks.size).toBeGreaterThanOrEqual(previousUnlocks.size);
        
        previousUnlocks = currentUnlocks;
      }
    });
  });

  describe('getDiminishingReturnsModifier', () => {
    it('should return 0.5 (50%) at level 0 (Stranger)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 0);
      
      expect(system.getDiminishingReturnsModifier(npcId)).toBe(0.5);
    });

    it('should return 0.5 (50%) at level 1', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 100);
      
      expect(system.getDiminishingReturnsModifier(npcId)).toBe(0.5);
    });

    it('should return 0.5 (50%) at level 2 (Friend)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 250);
      
      expect(system.getDiminishingReturnsModifier(npcId)).toBe(0.5);
    });

    it('should return 0.5 (50%) at level 3', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 450);
      
      expect(system.getDiminishingReturnsModifier(npcId)).toBe(0.5);
    });

    it('should return 0.6 (60%) at level 4 (Close Friend)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 700);
      
      expect(system.getDiminishingReturnsModifier(npcId)).toBe(0.6);
    });

    it('should return 0.6 (60%) at level 5', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 1000);
      
      expect(system.getDiminishingReturnsModifier(npcId)).toBe(0.6);
    });

    it('should return 0.6 (60%) at level 6 (Respected Elder)', () => {
      const npcId = 'bjorn';
      system.addPoints(npcId, 1350);
      
      expect(system.getDiminishingReturnsModifier(npcId)).toBe(0.6);
    });
  });

  describe('Integration - Multiple NPCs', () => {
    it('should track benefits independently for different NPCs', () => {
      const bjorn = 'bjorn';
      const rosemary = 'rosemary';
      
      // Bjorn at level 0
      system.addPoints(bjorn, 0);
      
      // Rosemary at level 4
      system.addPoints(rosemary, 700);
      
      // Verify independent tracking
      expect(system.getNormalPlayCount(bjorn)).toBe(5);
      expect(system.getNormalPlayCount(rosemary)).toBe(9);
      
      expect(system.getDropRateBonus(bjorn)).toBe(0);
      expect(system.getDropRateBonus(rosemary)).toBe(15);
      
      expect(system.getDiminishingReturnsModifier(bjorn)).toBe(0.5);
      expect(system.getDiminishingReturnsModifier(rosemary)).toBe(0.6);
    });
  });

  describe('Save and Load', () => {
    it('should preserve relationship data through save/load cycle', () => {
      const bjorn = 'bjorn';
      system.addPoints(bjorn, 700); // Level 4
      
      const savedData = system.getSaveData();
      
      const newSystem = new RelationshipSystem();
      newSystem.loadSaveData(savedData);
      
      expect(newSystem.getLevel(bjorn)).toBe(4);
      expect(newSystem.getNormalPlayCount(bjorn)).toBe(9);
      expect(newSystem.getDropRateBonus(bjorn)).toBe(15);
      expect(newSystem.getDiminishingReturnsModifier(bjorn)).toBe(0.6);
    });
  });
});
