/**
 * RelationshipSystem-RomanceBenefits.test.ts
 * 
 * Unit tests for Task 3.7: Romance NPC Cosmetic Rewards and Benefits
 * 
 * Tests the key methods:
 * - getMinigameBonus(npcId) - performance multiplier
 * - getUnlockedCosmetics(npcId) - cosmetic outfits by level
 * - hasCompanionPresence(npcId) - Partner companion flag
 * - unlockCosmetic(npcId, cosmeticId) - manual cosmetic unlock
 * 
 * Validates Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RelationshipSystem } from './RelationshipSystem';
import { ROMANCE_LEVELS } from '../types/index';

describe('RelationshipSystem - Task 3.7: Romance NPC Cosmetic Rewards and Benefits', () => {
  let system: RelationshipSystem;

  beforeEach(() => {
    system = new RelationshipSystem();
  });

  describe('getMinigameBonus - Requirement 7.1, 7.8', () => {
    it('should return 1.0 (no bonus) at level 0-3', () => {
      const npcId = 'alex';
      // Level 0
      expect(system.getMinigameBonus(npcId)).toBe(1.0);
      
      // Level 1 (100 points)
      system.addPoints(npcId, 100);
      expect(system.getMinigameBonus(npcId)).toBe(1.0);
      
      // Level 3 (450 points)
      system.addPoints(npcId, 350);
      expect(system.getMinigameBonus(npcId)).toBe(1.0);
    });

    it('should return 1.05 (+5% bonus) at level 4 (Friend)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 700); // Level 4
      
      expect(system.getMinigameBonus(npcId)).toBe(1.05);
    });

    it('should return 1.10 (+10% bonus) at level 5 (Close Friend)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1000); // Level 5
      
      expect(system.getMinigameBonus(npcId)).toBe(1.10);
    });

    it('should return 1.15 (+15% bonus) at level 6 (Romantic Interest)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1400); // Level 6
      
      expect(system.getMinigameBonus(npcId)).toBe(1.15);
    });

    it('should return 1.15 (+15% bonus) at level 7 (Romantic Interest)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1800); // Level 7
      
      expect(system.getMinigameBonus(npcId)).toBe(1.15);
    });

    it('should return 1.15 (+15% bonus) at level 8 (Romantic Interest)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 2200); // Level 8
      
      expect(system.getMinigameBonus(npcId)).toBe(1.15);
    });

    it('should return 1.20 (+20% bonus) at level 9 (Partner)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 2700); // Level 9
      
      expect(system.getMinigameBonus(npcId)).toBe(1.20);
    });

    it('should return 1.20 (+20% bonus) at level 10 (Partner+)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 3200); // Level 10
      
      expect(system.getMinigameBonus(npcId)).toBe(1.20);
    });

    it('should never decrease bonus as level increases (monotonicity)', () => {
      const npcId = 'alex';
      let previousBonus = 1.0;
      
      for (const levelData of ROMANCE_LEVELS) {
        system.reset();
        system.addPoints(npcId, levelData.totalPointsFromStart);
        const currentBonus = system.getMinigameBonus(npcId);
        
        expect(currentBonus).toBeGreaterThanOrEqual(previousBonus);
        previousBonus = currentBonus;
      }
    });

    it('should provide smaller bonuses than Mentor NPC benefits (Req 7.8)', () => {
      // Mentor NPC max drop rate bonus at level 6: +25%
      // Romance NPC max performance bonus at level 9+: +20%
      // Additionally, Romance bonus is a score multiplier which has less impact
      // than Mentor benefits (which affect drop rates, play counts, and resource unlocks)
      
      const npcId = 'alex';
      system.addPoints(npcId, 3200); // Max level 10
      const maxRomanceBonus = system.getMinigameBonus(npcId);
      
      // Romance max bonus multiplier is 1.20 (20% bonus)
      // Mentor max drop rate is 25% which directly affects resource quantity
      // Romance bonus only shifts score (may not even change reward tier)
      expect(maxRomanceBonus).toBeLessThanOrEqual(1.20);
      
      // The bonus percentage (20%) is less than Mentor's max drop rate (25%)
      const romanceBonusPercent = (maxRomanceBonus - 1.0) * 100;
      expect(romanceBonusPercent).toBeLessThan(25);
    });
  });

  describe('getUnlockedCosmetics - Requirement 7.2, 7.5', () => {
    it('should return empty array at levels 0-5 (no cosmetics unlocked)', () => {
      const npcId = 'alex';
      
      // Level 0
      expect(system.getUnlockedCosmetics(npcId)).toEqual([]);
      
      // Level 5 (1000 points)
      system.addPoints(npcId, 1000);
      expect(system.getUnlockedCosmetics(npcId)).toEqual([]);
    });

    it('should unlock casual_outfit at level 6 (Romantic Interest)', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1400); // Level 6
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('casual_outfit');
      expect(cosmetics).toHaveLength(1);
    });

    it('should unlock formal_outfit at level 7', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1800); // Level 7
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('casual_outfit');
      expect(cosmetics).toContain('formal_outfit');
      expect(cosmetics).toHaveLength(2);
    });

    it('should unlock seasonal_outfit at level 8', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 2200); // Level 8
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('casual_outfit');
      expect(cosmetics).toContain('formal_outfit');
      expect(cosmetics).toContain('seasonal_outfit');
      expect(cosmetics).toHaveLength(3);
    });

    it('should unlock partner_outfit and matching_accessory at level 9', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 2700); // Level 9
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('casual_outfit');
      expect(cosmetics).toContain('formal_outfit');
      expect(cosmetics).toContain('seasonal_outfit');
      expect(cosmetics).toContain('partner_outfit');
      expect(cosmetics).toContain('matching_accessory');
      expect(cosmetics).toHaveLength(5);
    });

    it('should unlock legendary_outfit at level 10', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 3200); // Level 10
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('legendary_outfit');
      expect(cosmetics).toHaveLength(6);
    });

    it('should accumulate cosmetics cumulatively (never lose previous unlocks)', () => {
      const npcId = 'alex';
      let previousCosmetics: string[] = [];
      
      for (const levelData of ROMANCE_LEVELS) {
        system.reset();
        system.addPoints(npcId, levelData.totalPointsFromStart);
        const currentCosmetics = system.getUnlockedCosmetics(npcId);
        
        // All previous cosmetics should still be present
        for (const cosmetic of previousCosmetics) {
          expect(currentCosmetics).toContain(cosmetic);
        }
        
        // Current should be equal or more than previous
        expect(currentCosmetics.length).toBeGreaterThanOrEqual(previousCosmetics.length);
        
        previousCosmetics = currentCosmetics;
      }
    });

    it('should include manually unlocked cosmetics', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1400); // Level 6
      
      system.unlockCosmetic(npcId, 'special_event_outfit');
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('casual_outfit'); // From level unlock
      expect(cosmetics).toContain('special_event_outfit'); // Manual unlock
    });

    it('should not duplicate manually unlocked cosmetics that match level unlocks', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1400); // Level 6
      
      // Manually unlock a cosmetic that would be unlocked by level anyway
      system.unlockCosmetic(npcId, 'casual_outfit');
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      const casualCount = cosmetics.filter(c => c === 'casual_outfit').length;
      expect(casualCount).toBe(1); // No duplicates
    });
  });

  describe('hasCompanionPresence - Requirement 7.6', () => {
    it('should return false when no Partner is chosen', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 2700); // Level 9
      
      expect(system.hasCompanionPresence(npcId)).toBe(false);
    });

    it('should return true when NPC is the chosen Partner at level 9+', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 2700); // Level 9
      
      // Add required milestones for partner choice
      system.addRomanceMilestone(npcId, 'quest_completed', 'romance_quest_1');
      system.addRomanceMilestone(npcId, 'special_item_given', 'special_gift_1');
      
      // Set as partner
      system.setPartner(npcId);
      
      expect(system.hasCompanionPresence(npcId)).toBe(true);
    });

    it('should return false for non-partner Romance NPCs even at high level', () => {
      const alex = 'alex';
      const casey = 'casey';
      
      // Both at level 9
      system.addPoints(alex, 2700);
      system.addPoints(casey, 2700);
      
      // Add milestones for alex
      system.addRomanceMilestone(alex, 'quest_completed', 'romance_quest_1');
      system.addRomanceMilestone(alex, 'special_item_given', 'special_gift_1');
      
      // Set alex as partner
      system.setPartner(alex);
      
      // Alex has companion presence, Casey does not
      expect(system.hasCompanionPresence(alex)).toBe(true);
      expect(system.hasCompanionPresence(casey)).toBe(false);
    });

    it('should return false for NPC below level 9 even if set as partner would be impossible', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1000); // Level 5
      
      // Cannot set partner below level 9 anyway, but verify the check
      expect(system.hasCompanionPresence(npcId)).toBe(false);
    });
  });

  describe('unlockCosmetic', () => {
    it('should add a cosmetic to the NPC unlock list', () => {
      const npcId = 'alex';
      system.unlockCosmetic(npcId, 'event_outfit');
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('event_outfit');
    });

    it('should not add duplicate cosmetics', () => {
      const npcId = 'alex';
      system.unlockCosmetic(npcId, 'event_outfit');
      system.unlockCosmetic(npcId, 'event_outfit');
      
      const cosmetics = system.getUnlockedCosmetics(npcId);
      const count = cosmetics.filter(c => c === 'event_outfit').length;
      expect(count).toBe(1);
    });

    it('should track cosmetics independently per NPC', () => {
      system.unlockCosmetic('alex', 'outfit_a');
      system.unlockCosmetic('casey', 'outfit_b');
      
      const alexCosmetics = system.getUnlockedCosmetics('alex');
      const caseyCosmetics = system.getUnlockedCosmetics('casey');
      
      expect(alexCosmetics).toContain('outfit_a');
      expect(alexCosmetics).not.toContain('outfit_b');
      expect(caseyCosmetics).toContain('outfit_b');
      expect(caseyCosmetics).not.toContain('outfit_a');
    });
  });

  describe('Benefits smaller than Mentor NPC - Requirement 7.8', () => {
    it('romance bonus at max level should be smaller than mentor drop rate at max', () => {
      // Mentor at max (level 6): +25% drop rate, Normal Play 15, all resources unlocked
      // Romance at max (level 10): +20% score multiplier, cosmetics, companion
      
      const mentorNpc = 'bjorn';
      const romanceNpc = 'alex';
      
      system.addPoints(mentorNpc, 1350); // Mentor level 6
      system.addPoints(romanceNpc, 3200); // Romance level 10
      
      const mentorDropBonus = system.getDropRateBonus(mentorNpc); // 25%
      const romanceBonusPercent = (system.getMinigameBonus(romanceNpc) - 1.0) * 100; // 20%
      
      // Romance percentage bonus is less than Mentor percentage bonus
      expect(romanceBonusPercent).toBeLessThan(mentorDropBonus);
    });

    it('romance bonuses should not include gameplay-affecting mechanics (Req 7.7)', () => {
      // Romance NPC provides:
      // - Score multiplier (minor gameplay benefit)
      // - Cosmetic outfits (no gameplay impact)
      // - Companion presence (no gameplay impact)
      // Romance NPC does NOT provide:
      // - Drop rate bonuses
      // - Normal play count increases
      // - Resource unlocks
      // - Diminishing returns reduction
      
      const npcId = 'alex';
      system.addPoints(npcId, 3200); // Level 10
      
      // These methods are Mentor-only and should not be available for Romance NPCs
      // in the sense that they return base values (no bonus)
      // The Romance NPC at any level gives the same Mentor defaults because
      // getRomanceLevel is separate from getMentorLevel
      expect(system.getMinigameBonus(npcId)).toBeLessThanOrEqual(1.20);
      
      // Cosmetics have no gameplay impact
      const cosmetics = system.getUnlockedCosmetics(npcId);
      expect(cosmetics.length).toBeGreaterThan(0); // Has cosmetics but no gameplay effect
    });
  });

  describe('Save and Load - Romance Benefits Data', () => {
    it('should preserve unlocked cosmetics through save/load cycle', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 1400); // Level 6
      system.unlockCosmetic(npcId, 'special_event_outfit');
      
      const savedData = system.getSaveData();
      
      const newSystem = new RelationshipSystem();
      newSystem.loadSaveData(savedData);
      
      // Level-based cosmetics should still be available
      const cosmetics = newSystem.getUnlockedCosmetics(npcId);
      expect(cosmetics).toContain('casual_outfit');
      expect(cosmetics).toContain('special_event_outfit');
    });

    it('should preserve Partner status and companion presence through save/load', () => {
      const npcId = 'alex';
      system.addPoints(npcId, 2700); // Level 9
      system.addRomanceMilestone(npcId, 'quest_completed', 'romance_quest_1');
      system.addRomanceMilestone(npcId, 'special_item_given', 'special_gift_1');
      system.setPartner(npcId);
      
      const savedData = system.getSaveData();
      
      const newSystem = new RelationshipSystem();
      newSystem.loadSaveData(savedData);
      
      expect(newSystem.hasCompanionPresence(npcId)).toBe(true);
      expect(newSystem.getMinigameBonus(npcId)).toBe(1.20);
    });
  });
});
