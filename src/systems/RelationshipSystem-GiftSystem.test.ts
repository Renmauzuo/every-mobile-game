/**
 * Unit tests for RelationshipSystem - Gift System (Task 3.2)
 * 
 * Tests covered:
 * - Gift preference and fatigue calculation
 * - Relationship point progression through gifts
 * - Inventory integration
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RelationshipSystem, GIFT_BASE_VALUES, getFatigueMultiplier } from './RelationshipSystem';
import { InventoryManager } from '../managers/InventoryManager';
import type { NPCGiftPreferences } from './RelationshipSystem';

describe('RelationshipSystem - Gift System (Task 3.2)', () => {
  let system: RelationshipSystem;
  let inventory: InventoryManager;
  
  const testGiftPreferences: NPCGiftPreferences = {
    loved: ['diamond', 'ruby', 'emerald'],
    liked: ['gold_ore', 'silver_ore'],
    neutral: [],
    disliked: ['trash', 'weeds'],
  };

  beforeEach(() => {
    system = new RelationshipSystem();
    inventory = new InventoryManager();
  });

  describe('Gift Base Values (Requirement 28.2)', () => {
    it('should have correct base values for each preference', () => {
      expect(GIFT_BASE_VALUES.loved).toBe(20);
      expect(GIFT_BASE_VALUES.liked).toBe(10);
      expect(GIFT_BASE_VALUES.neutral).toBe(5);
      expect(GIFT_BASE_VALUES.disliked).toBe(0);
    });
  });

  describe('Fatigue Multiplier (Requirement 28.8)', () => {
    it('should return 1.0 for first gift (count=0)', () => {
      expect(getFatigueMultiplier(0)).toBe(1.0);
    });

    it('should return 0.5 for second gift (count=1)', () => {
      expect(getFatigueMultiplier(1)).toBe(0.5);
    });

    it('should return 0.1 for third+ gifts (count>=2)', () => {
      expect(getFatigueMultiplier(2)).toBe(0.1);
      expect(getFatigueMultiplier(3)).toBe(0.1);
      expect(getFatigueMultiplier(10)).toBe(0.1);
    });
  });

  describe('Gift Preference Detection', () => {
    beforeEach(() => {
      system.initializeNPC('bjorn', 0);
      system.registerGiftPreferences('bjorn', testGiftPreferences);
    });

    it('should detect loved items', () => {
      expect(system.getGiftPreference('bjorn', 'diamond')).toBe('loved');
      expect(system.getGiftPreference('bjorn', 'ruby')).toBe('loved');
    });

    it('should detect liked items', () => {
      expect(system.getGiftPreference('bjorn', 'gold_ore')).toBe('liked');
      expect(system.getGiftPreference('bjorn', 'silver_ore')).toBe('liked');
    });

    it('should detect disliked items', () => {
      expect(system.getGiftPreference('bjorn', 'trash')).toBe('disliked');
      expect(system.getGiftPreference('bjorn', 'weeds')).toBe('disliked');
    });

    it('should default to neutral for unlisted items', () => {
      expect(system.getGiftPreference('bjorn', 'copper_ore')).toBe('neutral');
      expect(system.getGiftPreference('bjorn', 'carrot')).toBe('neutral');
    });
  });

  describe('Gift Point Calculation (Requirements 3.5, 28.2, 28.8)', () => {
    beforeEach(() => {
      system.initializeNPC('bjorn', 0);
      system.registerGiftPreferences('bjorn', testGiftPreferences);
    });

    it('should award 20 points for first loved gift', () => {
      const result = system.giveGift('bjorn', 'diamond');
      
      expect(result.success).toBe(true);
      expect(result.preference).toBe('loved');
      expect(result.fatigueMultiplier).toBe(1.0);
      expect(result.pointsAwarded).toBe(20);
      expect(result.newPoints).toBe(20);
    });

    it('should award 10 points for first liked gift', () => {
      const result = system.giveGift('bjorn', 'gold_ore');
      
      expect(result.preference).toBe('liked');
      expect(result.fatigueMultiplier).toBe(1.0);
      expect(result.pointsAwarded).toBe(10);
    });

    it('should award 5 points for first neutral gift', () => {
      const result = system.giveGift('bjorn', 'copper_ore');
      
      expect(result.preference).toBe('neutral');
      expect(result.fatigueMultiplier).toBe(1.0);
      expect(result.pointsAwarded).toBe(5);
    });

    it('should award 0 points for disliked gift', () => {
      const result = system.giveGift('bjorn', 'trash');
      
      expect(result.preference).toBe('disliked');
      expect(result.pointsAwarded).toBe(0);
    });
  });

  describe('Gift Fatigue System', () => {
    beforeEach(() => {
      system.initializeNPC('bjorn', 0);
      system.registerGiftPreferences('bjorn', testGiftPreferences);
    });

    it('should apply 1.0x multiplier to first gift', () => {
      const result = system.giveGift('bjorn', 'diamond');
      expect(result.fatigueMultiplier).toBe(1.0);
      expect(result.pointsAwarded).toBe(20);
    });

    it('should apply 0.5x multiplier to second gift', () => {
      system.giveGift('bjorn', 'diamond'); // First gift: 20 points
      const result = system.giveGift('bjorn', 'diamond'); // Second gift
      
      expect(result.fatigueMultiplier).toBe(0.5);
      expect(result.pointsAwarded).toBe(10); // 20 * 0.5
    });

    it('should apply 0.1x multiplier to third+ gifts', () => {
      system.giveGift('bjorn', 'diamond'); // First: 20 points
      system.giveGift('bjorn', 'diamond'); // Second: 10 points
      const result3 = system.giveGift('bjorn', 'diamond'); // Third
      
      expect(result3.fatigueMultiplier).toBe(0.1);
      expect(result3.pointsAwarded).toBe(2); // 20 * 0.1
      
      const result4 = system.giveGift('bjorn', 'diamond'); // Fourth
      expect(result4.fatigueMultiplier).toBe(0.1);
      expect(result4.pointsAwarded).toBe(2); // Still 20 * 0.1
    });

    it('should track fatigue independently per NPC', () => {
      system.initializeNPC('rosemary', 0);
      system.registerGiftPreferences('rosemary', testGiftPreferences);
      
      system.giveGift('bjorn', 'diamond'); // Bjorn first gift
      system.giveGift('bjorn', 'diamond'); // Bjorn second gift
      
      const result = system.giveGift('rosemary', 'diamond'); // Rosemary first gift
      expect(result.fatigueMultiplier).toBe(1.0); // Not fatigued
      expect(result.pointsAwarded).toBe(20);
    });

    it('should reset daily gift counters', () => {
      // Give multiple gifts
      system.giveGift('bjorn', 'diamond');
      system.giveGift('bjorn', 'diamond');
      system.giveGift('bjorn', 'diamond');
      
      // Third gift should have 0.1x fatigue
      let result = system.giveGift('bjorn', 'diamond');
      expect(result.fatigueMultiplier).toBe(0.1);
      
      // Reset
      system.resetDailyGifts();
      
      // Next gift should be back to 1.0x
      result = system.giveGift('bjorn', 'diamond');
      expect(result.fatigueMultiplier).toBe(1.0);
      expect(result.pointsAwarded).toBe(20);
    });
  });

  describe('Relationship Progression from Gifts', () => {
    beforeEach(() => {
      system.initializeNPC('bjorn', 0);
      system.registerGiftPreferences('bjorn', testGiftPreferences);
    });

    it('should increase relationship level through gifts', () => {
      expect(system.getMentorLevel('bjorn')).toBe(0);
      expect(system.getPoints('bjorn')).toBe(0);
      
      // Need 100 points for level 1
      // Due to fatigue, need to reset daily or give different items
      // Let's give 5 gifts with daily resets to get 100 points
      system.giveGift('bjorn', 'diamond'); // 20
      system.resetDailyGifts();
      system.giveGift('bjorn', 'diamond'); // 20 (40 total)
      system.resetDailyGifts();
      system.giveGift('bjorn', 'diamond'); // 20 (60 total)
      system.resetDailyGifts();
      system.giveGift('bjorn', 'diamond'); // 20 (80 total)
      system.resetDailyGifts();
      const result = system.giveGift('bjorn', 'diamond'); // 20 (100 total)
      
      expect(result.pointsAwarded).toBe(20);
      expect(result.leveledUp).toBe(true);
      expect(result.newLevel).toBe(1);
      expect(system.getMentorLevel('bjorn')).toBe(1);
      expect(system.getPoints('bjorn')).toBe(100);
    });

    it('should accumulate points correctly with fatigue', () => {
      // First gift: 20 points
      // Second gift: 10 points (0.5x)
      // Third gift: 2 points (0.1x)
      // Fourth gift: 2 points (0.1x)
      // Fifth gift: 2 points (0.1x)
      // Total: 36 points
      
      system.giveGift('bjorn', 'diamond');
      system.giveGift('bjorn', 'diamond');
      system.giveGift('bjorn', 'diamond');
      system.giveGift('bjorn', 'diamond');
      system.giveGift('bjorn', 'diamond');
      
      expect(system.getPoints('bjorn')).toBe(36);
      expect(system.getMentorLevel('bjorn')).toBe(0); // Still level 0, needs 100 for level 1
    });
  });

  describe('Integration with Inventory (Requirement 3.5)', () => {
    beforeEach(() => {
      system.initializeNPC('bjorn', 0);
      system.registerGiftPreferences('bjorn', testGiftPreferences);
      inventory.addItem('diamond', 5);
    });

    it('should deduct item from inventory after gift', () => {
      expect(inventory.getItemCount('diamond')).toBe(5);
      
      // Give gift - should manually call inventory.removeItem
      const result = system.giveGift('bjorn', 'diamond');
      expect(result.success).toBe(true);
      
      // Simulate deducting from inventory (this would be done by calling code)
      const removed = inventory.removeItem('diamond', 1);
      expect(removed).toBe(true);
      expect(inventory.getItemCount('diamond')).toBe(4);
    });

    it('should handle insufficient inventory gracefully', () => {
      inventory.clear();
      expect(inventory.getItemCount('diamond')).toBe(0);
      
      // System can give gift (points awarded)
      const result = system.giveGift('bjorn', 'diamond');
      expect(result.success).toBe(true);
      
      // But inventory removal would fail (this check happens in calling code)
      const removed = inventory.removeItem('diamond', 1);
      expect(removed).toBe(false);
    });
  });

  describe('Romance NPC Gift System', () => {
    beforeEach(() => {
      system.initializeNPC('alex', 0);
      system.registerGiftPreferences('alex', testGiftPreferences);
    });

    it('should work the same for romance NPCs', () => {
      const result = system.giveGift('alex', 'diamond');
      
      expect(result.success).toBe(true);
      expect(result.pointsAwarded).toBe(20);
      expect(system.getMentorLevel('alex')).toBe(0);
      expect(system.getPoints('alex')).toBe(20);
    });

    it('should reach level 1 with enough points', () => {
      // Need 100 points for level 1
      // Strategy: give multiple different items to avoid fatigue
      // Or reset after every few gifts
      
      // Give 5 loved gifts to different items or reset daily
      // 20 + 10 + 2 + 2 + 2 = 36 points with one item
      // We need to give more or reset daily
      
      system.giveGift('alex', 'diamond'); // 20
      system.resetDailyGifts();
      system.giveGift('alex', 'diamond'); // 20 (40 total)
      system.resetDailyGifts();
      system.giveGift('alex', 'diamond'); // 20 (60 total)
      system.resetDailyGifts();
      system.giveGift('alex', 'diamond'); // 20 (80 total)
      system.resetDailyGifts();
      system.giveGift('alex', 'diamond'); // 20 (100 total)
      
      expect(system.getPoints('alex')).toBe(100);
      expect(system.getMentorLevel('alex')).toBe(1);
    });
  });
});
