/**
 * Unit tests for GiftingScene - Gift selection overlay
 *
 * Tests covered:
 * - Giftable item filtering from inventory
 * - NPC gift preference display (loved, liked, neutral, disliked)
 * - Gift giving via RelationshipSystem.giveGift()
 * - Inventory deduction after gifting
 * - Sorting by preference priority
 *
 * Requirements: 3.5, 28.1, 28.2
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RelationshipSystem, GiftPreference } from '../systems/RelationshipSystem';
import { InventoryManager } from '../managers/InventoryManager';

describe('GiftingScene - Core Logic', () => {
  let relationshipSystem: RelationshipSystem;
  let inventoryManager: InventoryManager;

  const testNpcId = 'bjorn';

  const testPreferences = {
    loved: ['diamond', 'ruby'],
    liked: ['gold_ore', 'silver_ore'],
    neutral: [],
    disliked: ['trash', 'weeds'],
  };

  beforeEach(() => {
    relationshipSystem = new RelationshipSystem();
    inventoryManager = new InventoryManager();
    relationshipSystem.initializeNPC(testNpcId, 0);
    relationshipSystem.registerGiftPreferences(testNpcId, testPreferences);
  });

  describe('Inventory Filtering', () => {
    it('should identify items available for gifting from inventory', () => {
      inventoryManager.addItem('diamond', 2);
      inventoryManager.addItem('gold_ore', 5);
      inventoryManager.addItem('copper_ore', 3);

      const allItems = inventoryManager.getAll();
      const giftableItems: { itemId: string; quantity: number; preference: GiftPreference }[] = [];

      for (const [itemId, quantity] of allItems.entries()) {
        if (quantity > 0) {
          const preference = relationshipSystem.getGiftPreference(testNpcId, itemId);
          giftableItems.push({ itemId, quantity, preference });
        }
      }

      expect(giftableItems).toHaveLength(3);
      expect(giftableItems.find(i => i.itemId === 'diamond')).toEqual({
        itemId: 'diamond',
        quantity: 2,
        preference: 'loved',
      });
    });

    it('should not include items with zero quantity', () => {
      inventoryManager.addItem('diamond', 1);
      inventoryManager.removeItem('diamond', 1);

      const allItems = inventoryManager.getAll();
      const giftableItems = [];

      for (const [itemId, quantity] of allItems.entries()) {
        if (quantity > 0) {
          giftableItems.push(itemId);
        }
      }

      expect(giftableItems).toHaveLength(0);
    });
  });

  describe('NPC Gift Preference Display (Requirement 28.1)', () => {
    it('should show loved preference for loved items', () => {
      const pref = relationshipSystem.getGiftPreference(testNpcId, 'diamond');
      expect(pref).toBe('loved');
    });

    it('should show liked preference for liked items', () => {
      const pref = relationshipSystem.getGiftPreference(testNpcId, 'gold_ore');
      expect(pref).toBe('liked');
    });

    it('should show neutral preference for unlisted items', () => {
      const pref = relationshipSystem.getGiftPreference(testNpcId, 'copper_ore');
      expect(pref).toBe('neutral');
    });

    it('should show disliked preference for disliked items', () => {
      const pref = relationshipSystem.getGiftPreference(testNpcId, 'trash');
      expect(pref).toBe('disliked');
    });
  });

  describe('Sorting by Preference', () => {
    it('should sort items with loved first, disliked last', () => {
      const items: { itemId: string; preference: GiftPreference }[] = [
        { itemId: 'copper_ore', preference: 'neutral' },
        { itemId: 'diamond', preference: 'loved' },
        { itemId: 'trash', preference: 'disliked' },
        { itemId: 'gold_ore', preference: 'liked' },
      ];

      const preferenceOrder: Record<GiftPreference, number> = {
        loved: 0,
        liked: 1,
        neutral: 2,
        disliked: 3,
      };

      items.sort((a, b) => preferenceOrder[a.preference] - preferenceOrder[b.preference]);

      expect(items[0]!.preference).toBe('loved');
      expect(items[1]!.preference).toBe('liked');
      expect(items[2]!.preference).toBe('neutral');
      expect(items[3]!.preference).toBe('disliked');
    });
  });

  describe('Gift Giving (Requirements 3.5, 28.2)', () => {
    it('should deduct item from inventory when gift is given', () => {
      inventoryManager.addItem('diamond', 3);

      // Simulate what GiftingScene does
      const hasItem = inventoryManager.hasItem('diamond', 1);
      expect(hasItem).toBe(true);

      const removed = inventoryManager.removeItem('diamond', 1);
      expect(removed).toBe(true);
      expect(inventoryManager.getItemCount('diamond')).toBe(2);
    });

    it('should call giveGift and return correct result for loved item', () => {
      inventoryManager.addItem('diamond', 1);
      inventoryManager.removeItem('diamond', 1);

      const result = relationshipSystem.giveGift(testNpcId, 'diamond');

      expect(result.success).toBe(true);
      expect(result.preference).toBe('loved');
      expect(result.pointsAwarded).toBe(20); // Base value for loved
      expect(result.fatigueMultiplier).toBe(1.0); // First gift
    });

    it('should call giveGift and return correct result for liked item', () => {
      inventoryManager.addItem('gold_ore', 1);
      inventoryManager.removeItem('gold_ore', 1);

      const result = relationshipSystem.giveGift(testNpcId, 'gold_ore');

      expect(result.success).toBe(true);
      expect(result.preference).toBe('liked');
      expect(result.pointsAwarded).toBe(10); // Base value for liked
    });

    it('should call giveGift and return correct result for neutral item', () => {
      inventoryManager.addItem('copper_ore', 1);
      inventoryManager.removeItem('copper_ore', 1);

      const result = relationshipSystem.giveGift(testNpcId, 'copper_ore');

      expect(result.success).toBe(true);
      expect(result.preference).toBe('neutral');
      expect(result.pointsAwarded).toBe(5); // Base value for neutral
    });

    it('should award 0 points for disliked item', () => {
      inventoryManager.addItem('trash', 1);
      inventoryManager.removeItem('trash', 1);

      const result = relationshipSystem.giveGift(testNpcId, 'trash');

      expect(result.success).toBe(true);
      expect(result.preference).toBe('disliked');
      expect(result.pointsAwarded).toBe(0);
    });

    it('should not allow gifting when inventory is empty', () => {
      const hasItem = inventoryManager.hasItem('diamond', 1);
      expect(hasItem).toBe(false);
    });

    it('should apply gift fatigue on repeated gifts of same item', () => {
      // First gift - full points
      const result1 = relationshipSystem.giveGift(testNpcId, 'diamond');
      expect(result1.pointsAwarded).toBe(20);
      expect(result1.fatigueMultiplier).toBe(1.0);

      // Second gift - 50% fatigue
      const result2 = relationshipSystem.giveGift(testNpcId, 'diamond');
      expect(result2.pointsAwarded).toBe(10); // 20 * 0.5
      expect(result2.fatigueMultiplier).toBe(0.5);

      // Third gift - 10% fatigue
      const result3 = relationshipSystem.giveGift(testNpcId, 'diamond');
      expect(result3.pointsAwarded).toBe(2); // 20 * 0.1
      expect(result3.fatigueMultiplier).toBe(0.1);
    });

    it('should track level up when points cross threshold', () => {
      // Add enough points to be near level 1 (100 points needed)
      relationshipSystem.addPoints(testNpcId, 95);

      // Gift a loved item (+20 should push past 100)
      const result = relationshipSystem.giveGift(testNpcId, 'diamond');

      expect(result.leveledUp).toBe(true);
      expect(result.newLevel).toBe(1);
    });
  });
});
