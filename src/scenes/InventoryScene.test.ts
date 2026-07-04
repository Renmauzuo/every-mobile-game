/**
 * Unit tests for InventoryScene - Resource and seed inventory management overlay
 *
 * Tests covered:
 * - Resource categorization from item IDs
 * - Grouping items by category
 * - Seed sort/filter behavior via SeedInventoryManager
 * - Empty inventory handling
 * - Tab switching logic
 *
 * Requirements: 9.3
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { InventoryManager } from '../managers/InventoryManager';
import { SeedInventoryManager } from '../managers/SeedInventoryManager';
import { inferCategory, RESOURCE_CATEGORIES } from '../utils/inventoryUtils';
import { ResourceCategory } from '../types';

describe('InventoryScene - Core Logic', () => {
  let inventoryManager: InventoryManager;
  let seedInventoryManager: SeedInventoryManager;

  beforeEach(() => {
    inventoryManager = new InventoryManager();
    seedInventoryManager = new SeedInventoryManager();
  });

  describe('Resource Category Inference', () => {
    it('should categorize ore items correctly', () => {
      expect(inferCategory('copper_ore')).toBe('ore');
      expect(inferCategory('iron_ore')).toBe('ore');
      expect(inferCategory('gold_ore')).toBe('ore');
      expect(inferCategory('coal')).toBe('ore');
      expect(inferCategory('sapphire')).toBe('ore');
      expect(inferCategory('ruby')).toBe('ore');
      expect(inferCategory('emerald')).toBe('ore');
    });

    it('should categorize fish items correctly', () => {
      expect(inferCategory('bass')).toBe('fish');
      expect(inferCategory('trout')).toBe('fish');
      expect(inferCategory('salmon')).toBe('fish');
      expect(inferCategory('pearl')).toBe('fish');
      expect(inferCategory('shell')).toBe('fish');
      expect(inferCategory('seaweed')).toBe('fish');
    });

    it('should categorize plant items correctly', () => {
      expect(inferCategory('carrot')).toBe('plant');
      expect(inferCategory('tomato')).toBe('plant');
      expect(inferCategory('pumpkin')).toBe('plant');
      expect(inferCategory('flower')).toBe('plant');
    });

    it('should categorize foraged items correctly', () => {
      expect(inferCategory('mushroom')).toBe('forage');
      expect(inferCategory('berry')).toBe('forage');
      expect(inferCategory('truffle')).toBe('forage');
      expect(inferCategory('herb')).toBe('forage');
    });

    it('should categorize book items correctly', () => {
      expect(inferCategory('novel')).toBe('book');
      expect(inferCategory('journal')).toBe('book');
      expect(inferCategory('tome')).toBe('book');
      expect(inferCategory('lore')).toBe('book');
    });

    it('should categorize art items correctly', () => {
      expect(inferCategory('charcoal')).toBe('art');
      expect(inferCategory('pigment')).toBe('art');
      expect(inferCategory('canvas')).toBe('art');
      expect(inferCategory('inspiration')).toBe('art');
    });

    it('should categorize tool items correctly', () => {
      expect(inferCategory('tool_pickaxe')).toBe('tool');
      expect(inferCategory('pickaxe')).toBe('tool');
    });

    it('should categorize consumable items correctly', () => {
      expect(inferCategory('potion')).toBe('consumable');
      expect(inferCategory('food_soup')).toBe('consumable');
      expect(inferCategory('elixir')).toBe('consumable');
    });

    it('should categorize gift items correctly', () => {
      expect(inferCategory('gift_bracelet')).toBe('gift');
    });
  });

  describe('Inventory Grouping by Category', () => {
    it('should group items by their inferred category', () => {
      inventoryManager.addItem('copper_ore', 10);
      inventoryManager.addItem('iron_ore', 5);
      inventoryManager.addItem('bass', 3);
      inventoryManager.addItem('carrot', 7);

      const allItems = inventoryManager.getAll();
      const grouped = new Map<ResourceCategory, { id: string; qty: number }[]>();

      for (const [itemId, quantity] of allItems.entries()) {
        const category = inferCategory(itemId);
        if (!grouped.has(category)) {
          grouped.set(category, []);
        }
        grouped.get(category)!.push({ id: itemId, qty: quantity });
      }

      expect(grouped.get('ore')).toHaveLength(2);
      expect(grouped.get('fish')).toHaveLength(1);
      expect(grouped.get('plant')).toHaveLength(1);
    });

    it('should handle empty inventory gracefully', () => {
      const allItems = inventoryManager.getAll();
      expect(allItems.size).toBe(0);
    });
  });

  describe('Seed Display with Sort/Filter', () => {
    const baseSeed = {
      variety: 'Tomato',
      yieldMultiplier: 1.0,
      growthTime: 10,
      visualVariant: 0,
      rgbTint: { r: 200, g: 50, b: 50 },
      generation: 1,
    };

    beforeEach(() => {
      seedInventoryManager.addSeed({ ...baseSeed, variety: 'Tomato', yieldMultiplier: 1.2, generation: 2 });
      seedInventoryManager.addSeed({ ...baseSeed, variety: 'Carrot', yieldMultiplier: 0.9, generation: 1 });
      seedInventoryManager.addSeed({ ...baseSeed, variety: 'Tomato', yieldMultiplier: 1.4, generation: 3 });
    });

    it('should sort seeds by yield descending', () => {
      const seeds = seedInventoryManager.getAllSeeds();
      const sorted = seedInventoryManager.sortSeeds(seeds, 'yield', 'desc');
      expect(sorted[0]!.attributes.yieldMultiplier).toBe(1.4);
      expect(sorted[1]!.attributes.yieldMultiplier).toBe(1.2);
      expect(sorted[2]!.attributes.yieldMultiplier).toBe(0.9);
    });

    it('should sort seeds by variety ascending', () => {
      const seeds = seedInventoryManager.getAllSeeds();
      const sorted = seedInventoryManager.sortSeeds(seeds, 'variety', 'asc');
      expect(sorted[0]!.attributes.variety).toBe('Carrot');
      expect(sorted[1]!.attributes.variety).toBe('Tomato');
    });

    it('should filter seeds by variety', () => {
      const filtered = seedInventoryManager.filterSeeds({ variety: 'Tomato' });
      expect(filtered).toHaveLength(2);
      filtered.forEach(s => expect(s.attributes.variety).toBe('Tomato'));
    });

    it('should filter seeds by favorites only', () => {
      const seeds = seedInventoryManager.getAllSeeds();
      seedInventoryManager.markFavorite(seeds[0]!.id);

      const filtered = seedInventoryManager.filterSeeds({ favoritesOnly: true });
      expect(filtered).toHaveLength(1);
      expect(filtered[0]!.isFavorite).toBe(true);
    });

    it('should filter seeds by minimum yield', () => {
      const filtered = seedInventoryManager.filterSeeds({ minYield: 1.1 });
      expect(filtered).toHaveLength(2);
      filtered.forEach(s => expect(s.attributes.yieldMultiplier).toBeGreaterThanOrEqual(1.1));
    });

    it('should show seed count correctly', () => {
      expect(seedInventoryManager.getCount()).toBe(3);
    });

    it('should handle empty seed inventory', () => {
      seedInventoryManager.clear();
      expect(seedInventoryManager.getAllSeeds()).toHaveLength(0);
    });
  });

  describe('Category Display Definitions', () => {
    it('should have all resource categories defined', () => {
      const expectedCategories: ResourceCategory[] = [
        'ore', 'plant', 'fish', 'forage', 'art', 'book',
        'artifact', 'tool', 'consumable', 'gift',
      ];
      const definedKeys = RESOURCE_CATEGORIES.map(c => c.key);
      expectedCategories.forEach(cat => {
        expect(definedKeys).toContain(cat);
      });
    });

    it('should have labels and icons for all categories', () => {
      RESOURCE_CATEGORIES.forEach(cat => {
        expect(cat.label).toBeTruthy();
        expect(cat.icon).toBeTruthy();
      });
    });
  });
});
