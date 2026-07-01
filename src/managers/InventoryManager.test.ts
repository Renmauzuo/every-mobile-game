import { describe, it, expect, beforeEach } from 'vitest';
import { InventoryManager } from './InventoryManager';

describe('InventoryManager', () => {
  let inventory: InventoryManager;

  beforeEach(() => {
    inventory = new InventoryManager();
  });

  describe('addItem', () => {
    it('should add items to empty inventory', () => {
      inventory.addItem('copper_ore', 5);
      expect(inventory.getItemCount('copper_ore')).toBe(5);
    });

    it('should accumulate quantities when adding same item multiple times', () => {
      inventory.addItem('iron_ore', 3);
      inventory.addItem('iron_ore', 7);
      expect(inventory.getItemCount('iron_ore')).toBe(10);
    });

    it('should handle multiple different items', () => {
      inventory.addItem('gold_ore', 2);
      inventory.addItem('silver_ore', 5);
      inventory.addItem('gems', 1);
      
      expect(inventory.getItemCount('gold_ore')).toBe(2);
      expect(inventory.getItemCount('silver_ore')).toBe(5);
      expect(inventory.getItemCount('gems')).toBe(1);
    });

    it('should throw error for non-positive quantities', () => {
      expect(() => inventory.addItem('ore', 0)).toThrow('Cannot add non-positive quantity');
      expect(() => inventory.addItem('ore', -5)).toThrow('Cannot add non-positive quantity');
    });
  });

  describe('removeItem', () => {
    beforeEach(() => {
      inventory.addItem('copper_ore', 10);
      inventory.addItem('iron_ore', 5);
    });

    it('should remove items successfully when sufficient quantity exists', () => {
      const result = inventory.removeItem('copper_ore', 3);
      expect(result).toBe(true);
      expect(inventory.getItemCount('copper_ore')).toBe(7);
    });

    it('should remove entire quantity and clean up when removing all', () => {
      const result = inventory.removeItem('iron_ore', 5);
      expect(result).toBe(true);
      expect(inventory.getItemCount('iron_ore')).toBe(0);
      
      // Verify item is removed from internal map
      const all = inventory.getAll();
      expect(all.has('iron_ore')).toBe(false);
    });

    it('should prevent negative quantities (Requirement 9.5)', () => {
      const result = inventory.removeItem('copper_ore', 15);
      expect(result).toBe(false);
      expect(inventory.getItemCount('copper_ore')).toBe(10); // Unchanged
    });

    it('should return false when removing item not in inventory', () => {
      const result = inventory.removeItem('nonexistent_item', 1);
      expect(result).toBe(false);
    });

    it('should throw error for non-positive quantities', () => {
      expect(() => inventory.removeItem('copper_ore', 0)).toThrow('Cannot remove non-positive quantity');
      expect(() => inventory.removeItem('copper_ore', -3)).toThrow('Cannot remove non-positive quantity');
    });
  });

  describe('getItemCount', () => {
    it('should return 0 for items not in inventory', () => {
      expect(inventory.getItemCount('nonexistent_item')).toBe(0);
    });

    it('should return correct count for items in inventory', () => {
      inventory.addItem('mushrooms', 12);
      expect(inventory.getItemCount('mushrooms')).toBe(12);
    });
  });

  describe('getAll', () => {
    it('should return empty map for empty inventory', () => {
      const all = inventory.getAll();
      expect(all.size).toBe(0);
    });

    it('should return all inventory contents', () => {
      inventory.addItem('item1', 5);
      inventory.addItem('item2', 10);
      inventory.addItem('item3', 3);

      const all = inventory.getAll();
      expect(all.size).toBe(3);
      expect(all.get('item1')).toBe(5);
      expect(all.get('item2')).toBe(10);
      expect(all.get('item3')).toBe(3);
    });

    it('should return a copy to prevent external modification', () => {
      inventory.addItem('protected_item', 5);
      const all = inventory.getAll();
      
      // Modify the returned map
      all.set('protected_item', 999);
      all.set('new_item', 100);
      
      // Original inventory should be unchanged
      expect(inventory.getItemCount('protected_item')).toBe(5);
      expect(inventory.getItemCount('new_item')).toBe(0);
    });
  });

  describe('hasItem', () => {
    beforeEach(() => {
      inventory.addItem('berries', 10);
    });

    it('should return true when item exists with sufficient quantity', () => {
      expect(inventory.hasItem('berries', 5)).toBe(true);
      expect(inventory.hasItem('berries', 10)).toBe(true);
    });

    it('should return false when item exists but insufficient quantity', () => {
      expect(inventory.hasItem('berries', 15)).toBe(false);
    });

    it('should return false when item does not exist', () => {
      expect(inventory.hasItem('nonexistent', 1)).toBe(false);
    });

    it('should default to quantity of 1 when not specified', () => {
      expect(inventory.hasItem('berries')).toBe(true);
      expect(inventory.hasItem('nonexistent')).toBe(false);
    });
  });

  describe('clear', () => {
    it('should remove all items from inventory', () => {
      inventory.addItem('item1', 5);
      inventory.addItem('item2', 10);
      
      inventory.clear();
      
      expect(inventory.getAll().size).toBe(0);
      expect(inventory.getItemCount('item1')).toBe(0);
      expect(inventory.getItemCount('item2')).toBe(0);
    });
  });

  describe('loadFromData', () => {
    it('should load inventory from saved data', () => {
      const savedData = {
        copper_ore: 15,
        iron_ore: 8,
        gems: 3
      };

      inventory.loadFromData(savedData);

      expect(inventory.getItemCount('copper_ore')).toBe(15);
      expect(inventory.getItemCount('iron_ore')).toBe(8);
      expect(inventory.getItemCount('gems')).toBe(3);
    });

    it('should clear existing inventory when loading', () => {
      inventory.addItem('old_item', 100);
      
      inventory.loadFromData({ new_item: 50 });

      expect(inventory.getItemCount('old_item')).toBe(0);
      expect(inventory.getItemCount('new_item')).toBe(50);
    });

    it('should skip items with non-positive quantities', () => {
      const savedData = {
        valid_item: 10,
        zero_item: 0,
        negative_item: -5
      };

      inventory.loadFromData(savedData);

      expect(inventory.getItemCount('valid_item')).toBe(10);
      expect(inventory.getItemCount('zero_item')).toBe(0);
      expect(inventory.getItemCount('negative_item')).toBe(0);
    });
  });

  describe('toJSON', () => {
    it('should serialize empty inventory', () => {
      const json = inventory.toJSON();
      expect(json).toEqual({});
    });

    it('should serialize inventory contents', () => {
      inventory.addItem('copper_ore', 10);
      inventory.addItem('iron_ore', 5);
      inventory.addItem('gems', 2);

      const json = inventory.toJSON();

      expect(json).toEqual({
        copper_ore: 10,
        iron_ore: 5,
        gems: 2
      });
    });

    it('should support round-trip serialization', () => {
      inventory.addItem('item1', 15);
      inventory.addItem('item2', 30);

      const json = inventory.toJSON();
      const newInventory = new InventoryManager();
      newInventory.loadFromData(json);

      expect(newInventory.getItemCount('item1')).toBe(15);
      expect(newInventory.getItemCount('item2')).toBe(30);
    });
  });

  describe('unlimited capacity (Requirement 9.6)', () => {
    it('should handle very large quantities without limits', () => {
      const largeQuantity = 999999;
      inventory.addItem('unlimited_item', largeQuantity);
      expect(inventory.getItemCount('unlimited_item')).toBe(largeQuantity);
    });

    it('should handle many different item types without slot limits', () => {
      // Add 100 different items to verify no slot limit
      for (let i = 0; i < 100; i++) {
        inventory.addItem(`item_${i}`, i + 1);
      }

      expect(inventory.getAll().size).toBe(100);
      expect(inventory.getItemCount('item_0')).toBe(1);
      expect(inventory.getItemCount('item_99')).toBe(100);
    });
  });

  describe('integration scenarios', () => {
    it('should handle mini-game reward addition (Requirement 9.2)', () => {
      // Simulate mini-game completion rewards
      const rewards = [
        { itemId: 'copper_ore', quantity: 5 },
        { itemId: 'iron_ore', quantity: 3 },
        { itemId: 'coal', quantity: 2 }
      ];

      rewards.forEach(reward => {
        inventory.addItem(reward.itemId, reward.quantity);
      });

      expect(inventory.getItemCount('copper_ore')).toBe(5);
      expect(inventory.getItemCount('iron_ore')).toBe(3);
      expect(inventory.getItemCount('coal')).toBe(2);
    });

    it('should handle crafting resource deduction (Requirement 9.4)', () => {
      // Setup initial resources
      inventory.addItem('copper_ore', 10);
      inventory.addItem('coal', 5);

      // Simulate crafting that requires 5 copper and 2 coal
      const hasCopperOre = inventory.hasItem('copper_ore', 5);
      const hasCoal = inventory.hasItem('coal', 2);

      expect(hasCopperOre).toBe(true);
      expect(hasCoal).toBe(true);

      if (hasCopperOre && hasCoal) {
        inventory.removeItem('copper_ore', 5);
        inventory.removeItem('coal', 2);
      }

      expect(inventory.getItemCount('copper_ore')).toBe(5);
      expect(inventory.getItemCount('coal')).toBe(3);
    });

    it('should prevent invalid crafting when resources insufficient (Requirement 9.5)', () => {
      inventory.addItem('iron_ore', 3);

      // Try to craft something requiring 5 iron ore
      const canCraft = inventory.hasItem('iron_ore', 5);
      expect(canCraft).toBe(false);

      // Attempt removal should fail
      const removed = inventory.removeItem('iron_ore', 5);
      expect(removed).toBe(false);

      // Inventory should remain unchanged
      expect(inventory.getItemCount('iron_ore')).toBe(3);
    });
  });
});
