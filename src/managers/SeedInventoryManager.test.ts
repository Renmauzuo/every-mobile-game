import { describe, it, expect, beforeEach } from 'vitest';
import { SeedInventoryManager, StoredSeed, SeedFilter } from './SeedInventoryManager';
import { SeedAttributes } from '../types';

function makeSeed(overrides: Partial<SeedAttributes> = {}): SeedAttributes {
  return {
    variety: 'Tomato',
    yieldMultiplier: 1.0,
    growthTime: 10,
    visualVariant: 0,
    rgbTint: { r: 128, g: 128, b: 128 },
    generation: 0,
    parentIds: undefined,
    ...overrides,
  };
}

describe('SeedInventoryManager', () => {
  let manager: SeedInventoryManager;

  beforeEach(() => {
    manager = new SeedInventoryManager();
  });

  describe('addSeed / getSeed / getCount', () => {
    it('should add a seed and return a unique ID', () => {
      const id = manager.addSeed(makeSeed());
      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
      expect(manager.getCount()).toBe(1);
    });

    it('should store full SeedAttributes', () => {
      const attrs = makeSeed({ variety: 'Carrot', yieldMultiplier: 1.3, generation: 5 });
      const id = manager.addSeed(attrs);
      const stored = manager.getSeed(id);

      expect(stored).toBeDefined();
      expect(stored!.attributes.variety).toBe('Carrot');
      expect(stored!.attributes.yieldMultiplier).toBe(1.3);
      expect(stored!.attributes.generation).toBe(5);
    });

    it('should assign unique IDs to each seed', () => {
      const id1 = manager.addSeed(makeSeed());
      const id2 = manager.addSeed(makeSeed());
      expect(id1).not.toBe(id2);
    });

    it('should return a copy from getSeed to prevent mutation', () => {
      const id = manager.addSeed(makeSeed({ yieldMultiplier: 1.0 }));
      const copy = manager.getSeed(id)!;
      copy.attributes.yieldMultiplier = 9.9;

      const original = manager.getSeed(id)!;
      expect(original.attributes.yieldMultiplier).toBe(1.0);
    });

    it('should return undefined for non-existent seed ID', () => {
      expect(manager.getSeed('nonexistent')).toBeUndefined();
    });
  });

  describe('removeSeed', () => {
    it('should remove an existing seed', () => {
      const id = manager.addSeed(makeSeed());
      expect(manager.removeSeed(id)).toBe(true);
      expect(manager.getCount()).toBe(0);
      expect(manager.getSeed(id)).toBeUndefined();
    });

    it('should return false for non-existent seed', () => {
      expect(manager.removeSeed('nonexistent')).toBe(false);
    });
  });

  describe('favorites', () => {
    let seedId: string;

    beforeEach(() => {
      seedId = manager.addSeed(makeSeed());
    });

    it('should not be favorite by default', () => {
      expect(manager.isFavorite(seedId)).toBe(false);
    });

    it('should mark a seed as favorite', () => {
      expect(manager.markFavorite(seedId)).toBe(true);
      expect(manager.isFavorite(seedId)).toBe(true);
    });

    it('should unmark a favorite seed', () => {
      manager.markFavorite(seedId);
      expect(manager.unmarkFavorite(seedId)).toBe(true);
      expect(manager.isFavorite(seedId)).toBe(false);
    });

    it('should toggle favorite status', () => {
      expect(manager.toggleFavorite(seedId)).toBe(true);
      expect(manager.toggleFavorite(seedId)).toBe(false);
      expect(manager.toggleFavorite(seedId)).toBe(true);
    });

    it('should return false/undefined for non-existent seed', () => {
      expect(manager.markFavorite('bad')).toBe(false);
      expect(manager.unmarkFavorite('bad')).toBe(false);
      expect(manager.toggleFavorite('bad')).toBeUndefined();
      expect(manager.isFavorite('bad')).toBe(false);
    });
  });

  describe('filterSeeds', () => {
    beforeEach(() => {
      manager.addSeed(makeSeed({ variety: 'Tomato', yieldMultiplier: 1.0, generation: 0 }));
      manager.addSeed(makeSeed({ variety: 'Tomato', yieldMultiplier: 1.3, generation: 3 }));
      manager.addSeed(makeSeed({ variety: 'Carrot', yieldMultiplier: 0.9, generation: 1 }));
      manager.addSeed(makeSeed({ variety: 'Lettuce', yieldMultiplier: 1.5, generation: 7, rgbTint: { r: 200, g: 50, b: 100 } }));
    });

    it('should filter by variety', () => {
      const results = manager.filterSeeds({ variety: 'Tomato' });
      expect(results.length).toBe(2);
      expect(results.every(s => s.attributes.variety === 'Tomato')).toBe(true);
    });

    it('should filter by minimum yield', () => {
      const results = manager.filterSeeds({ minYield: 1.2 });
      expect(results.length).toBe(2);
      expect(results.every(s => s.attributes.yieldMultiplier >= 1.2)).toBe(true);
    });

    it('should filter by maximum yield', () => {
      const results = manager.filterSeeds({ maxYield: 1.0 });
      expect(results.length).toBe(2);
    });

    it('should filter by generation range', () => {
      const results = manager.filterSeeds({ minGeneration: 1, maxGeneration: 5 });
      expect(results.length).toBe(2);
    });

    it('should filter by color channel', () => {
      const results = manager.filterSeeds({ colorChannel: 'r', minColorValue: 150 });
      expect(results.length).toBe(1);
      expect(results[0].attributes.variety).toBe('Lettuce');
    });

    it('should filter favorites only', () => {
      const seeds = manager.getAllSeeds();
      manager.markFavorite(seeds[0].id);
      manager.markFavorite(seeds[2].id);

      const results = manager.filterSeeds({ favoritesOnly: true });
      expect(results.length).toBe(2);
      expect(results.every(s => s.isFavorite)).toBe(true);
    });

    it('should combine multiple filters', () => {
      const results = manager.filterSeeds({ variety: 'Tomato', minYield: 1.2 });
      expect(results.length).toBe(1);
      expect(results[0].attributes.yieldMultiplier).toBe(1.3);
    });

    it('should return all seeds when no filter specified', () => {
      const results = manager.filterSeeds({});
      expect(results.length).toBe(4);
    });
  });

  describe('sortSeeds', () => {
    let seeds: StoredSeed[];

    beforeEach(() => {
      manager.addSeed(makeSeed({ variety: 'Tomato', yieldMultiplier: 1.0, generation: 3 }));
      manager.addSeed(makeSeed({ variety: 'Carrot', yieldMultiplier: 1.4, generation: 1 }));
      manager.addSeed(makeSeed({ variety: 'Lettuce', yieldMultiplier: 0.9, generation: 5 }));
      seeds = manager.getAllSeeds();
    });

    it('should sort by variety ascending', () => {
      const sorted = manager.sortSeeds(seeds, 'variety', 'asc');
      expect(sorted[0].attributes.variety).toBe('Carrot');
      expect(sorted[1].attributes.variety).toBe('Lettuce');
      expect(sorted[2].attributes.variety).toBe('Tomato');
    });

    it('should sort by yield descending', () => {
      const sorted = manager.sortSeeds(seeds, 'yield', 'desc');
      expect(sorted[0].attributes.yieldMultiplier).toBe(1.4);
      expect(sorted[1].attributes.yieldMultiplier).toBe(1.0);
      expect(sorted[2].attributes.yieldMultiplier).toBe(0.9);
    });

    it('should sort by generation ascending', () => {
      const sorted = manager.sortSeeds(seeds, 'generation', 'asc');
      expect(sorted[0].attributes.generation).toBe(1);
      expect(sorted[1].attributes.generation).toBe(3);
      expect(sorted[2].attributes.generation).toBe(5);
    });

    it('should sort by color (brightness)', () => {
      // Clear and add seeds with specific colors
      manager.clear();
      manager.addSeed(makeSeed({ rgbTint: { r: 255, g: 255, b: 255 } })); // brightest
      manager.addSeed(makeSeed({ rgbTint: { r: 0, g: 0, b: 0 } }));       // darkest
      manager.addSeed(makeSeed({ rgbTint: { r: 128, g: 128, b: 128 } })); // mid
      const colorSeeds = manager.getAllSeeds();

      const sorted = manager.sortSeeds(colorSeeds, 'color', 'asc');
      const brightness = sorted.map(s => s.attributes.rgbTint.r + s.attributes.rgbTint.g + s.attributes.rgbTint.b);
      expect(brightness[0]).toBeLessThanOrEqual(brightness[1]);
      expect(brightness[1]).toBeLessThanOrEqual(brightness[2]);
    });

    it('should not mutate the original array', () => {
      const original = [...seeds];
      manager.sortSeeds(seeds, 'yield', 'desc');
      expect(seeds.map(s => s.id)).toEqual(original.map(s => s.id));
    });
  });

  describe('batchSell', () => {
    beforeEach(() => {
      manager.addSeed(makeSeed({ variety: 'Tomato', generation: 1 }));
      manager.addSeed(makeSeed({ variety: 'Tomato', generation: 2 }));
      manager.addSeed(makeSeed({ variety: 'Carrot', generation: 1 }));
      manager.addSeed(makeSeed({ variety: 'Carrot', generation: 3 }));
    });

    it('should sell all non-favorite seeds when no filter provided', () => {
      const result = manager.batchSell();
      expect(result.soldCount).toBe(4);
      expect(result.skippedFavorites).toBe(0);
      expect(manager.getCount()).toBe(0);
    });

    it('should skip favorites during batch sell', () => {
      const seeds = manager.getAllSeeds();
      manager.markFavorite(seeds[0].id);
      manager.markFavorite(seeds[2].id);

      const result = manager.batchSell();
      expect(result.soldCount).toBe(2);
      expect(result.skippedFavorites).toBe(2);
      expect(manager.getCount()).toBe(2);
    });

    it('should sell only seeds matching filter', () => {
      const result = manager.batchSell({ variety: 'Tomato' });
      expect(result.soldCount).toBe(2);
      expect(manager.getCount()).toBe(2);
      // Remaining should be Carrots
      const remaining = manager.getAllSeeds();
      expect(remaining.every(s => s.attributes.variety === 'Carrot')).toBe(true);
    });

    it('should combine filter with favorite protection', () => {
      const tomatoes = manager.filterSeeds({ variety: 'Tomato' });
      manager.markFavorite(tomatoes[0].id);

      const result = manager.batchSell({ variety: 'Tomato' });
      expect(result.soldCount).toBe(1);
      expect(result.skippedFavorites).toBe(1);
      expect(manager.getCount()).toBe(3);
    });

    it('should return sold seed IDs', () => {
      const allBefore = manager.getAllSeeds();
      const result = manager.batchSell({ variety: 'Carrot' });
      expect(result.seedIds.length).toBe(2);
      // Verify those IDs were carrot seeds
      for (const id of result.seedIds) {
        const seed = allBefore.find(s => s.id === id);
        expect(seed?.attributes.variety).toBe('Carrot');
      }
    });
  });

  describe('getSeedsByVariety', () => {
    it('should group seeds by variety', () => {
      manager.addSeed(makeSeed({ variety: 'Tomato' }));
      manager.addSeed(makeSeed({ variety: 'Tomato' }));
      manager.addSeed(makeSeed({ variety: 'Carrot' }));

      const grouped = manager.getSeedsByVariety();
      expect(grouped.get('Tomato')?.length).toBe(2);
      expect(grouped.get('Carrot')?.length).toBe(1);
    });
  });

  describe('getVarieties', () => {
    it('should return sorted unique variety names', () => {
      manager.addSeed(makeSeed({ variety: 'Tomato' }));
      manager.addSeed(makeSeed({ variety: 'Carrot' }));
      manager.addSeed(makeSeed({ variety: 'Tomato' }));
      manager.addSeed(makeSeed({ variety: 'Lettuce' }));

      const varieties = manager.getVarieties();
      expect(varieties).toEqual(['Carrot', 'Lettuce', 'Tomato']);
    });
  });

  describe('serialization', () => {
    it('should serialize and deserialize correctly (round-trip)', () => {
      const id1 = manager.addSeed(makeSeed({ variety: 'Tomato', yieldMultiplier: 1.2, generation: 3 }));
      const id2 = manager.addSeed(makeSeed({ variety: 'Carrot', rgbTint: { r: 200, g: 100, b: 50 } }));
      manager.markFavorite(id1);

      const json = manager.toJSON();

      const newManager = new SeedInventoryManager();
      newManager.loadFromData(json);

      expect(newManager.getCount()).toBe(2);
      expect(newManager.getSeed(id1)!.attributes.variety).toBe('Tomato');
      expect(newManager.getSeed(id1)!.attributes.yieldMultiplier).toBe(1.2);
      expect(newManager.getSeed(id1)!.isFavorite).toBe(true);
      expect(newManager.getSeed(id2)!.attributes.rgbTint).toEqual({ r: 200, g: 100, b: 50 });
    });

    it('should preserve nextId to avoid ID collisions after load', () => {
      manager.addSeed(makeSeed());
      manager.addSeed(makeSeed());
      const json = manager.toJSON();

      const newManager = new SeedInventoryManager();
      newManager.loadFromData(json);
      const newId = newManager.addSeed(makeSeed());
      // Should not collide with existing IDs
      expect(newId).toBe('seed_3');
    });
  });

  describe('clear', () => {
    it('should remove all seeds and reset ID counter', () => {
      manager.addSeed(makeSeed());
      manager.addSeed(makeSeed());
      manager.clear();

      expect(manager.getCount()).toBe(0);
      expect(manager.getAllSeeds()).toEqual([]);
      // After clear, IDs start from 1 again
      const newId = manager.addSeed(makeSeed());
      expect(newId).toBe('seed_1');
    });
  });

  describe('unlimited capacity (Requirement 9.6)', () => {
    it('should handle many seeds without limits', () => {
      for (let i = 0; i < 200; i++) {
        manager.addSeed(makeSeed({ variety: `Variety_${i}`, generation: i }));
      }
      expect(manager.getCount()).toBe(200);
    });
  });
});
