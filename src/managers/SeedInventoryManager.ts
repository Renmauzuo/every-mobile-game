/**
 * SeedInventoryManager - Manages seed-specific inventory with full SeedAttributes
 * 
 * Seeds are tracked separately from generic resources because they have complex
 * attributes (yield, growth time, visual variant, RGB tint, generation, parentIds)
 * that need specialized storage, sorting, filtering, and management.
 * 
 * Requirements validated:
 * - 2.8: Support cosmetic variations in crop appearance that players can selectively breed
 * - 9.6: No inventory slot limits, weight limits, or capacity restrictions (unlimited seed storage)
 */

import { SeedAttributes } from '../types';

/**
 * A stored seed entry with a unique ID, attributes, and metadata
 */
export interface StoredSeed {
  id: string;
  attributes: SeedAttributes;
  isFavorite: boolean;
  acquiredAt: number; // timestamp
}

/**
 * Sort criteria for seed inventory
 */
export type SeedSortField = 'variety' | 'yield' | 'generation' | 'color' | 'growthTime' | 'acquiredAt';

/**
 * Sort direction
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Filter criteria for seed inventory
 */
export interface SeedFilter {
  variety?: string;
  minYield?: number;
  maxYield?: number;
  minGeneration?: number;
  maxGeneration?: number;
  colorChannel?: 'r' | 'g' | 'b';
  minColorValue?: number;
  maxColorValue?: number;
  favoritesOnly?: boolean;
}

/**
 * Result of a batch sell operation
 */
export interface BatchSellResult {
  soldCount: number;
  skippedFavorites: number;
  seedIds: string[];
}

export class SeedInventoryManager {
  private seeds: Map<string, StoredSeed>;
  private nextId: number;

  constructor() {
    this.seeds = new Map<string, StoredSeed>();
    this.nextId = 1;
  }

  /**
   * Generate a unique seed ID
   */
  private generateId(): string {
    return `seed_${this.nextId++}`;
  }

  /**
   * Add a seed to the inventory
   * @param attributes - The seed's full attributes
   * @returns The unique ID assigned to the stored seed
   */
  addSeed(attributes: SeedAttributes): string {
    const id = this.generateId();
    const storedSeed: StoredSeed = {
      id,
      attributes: { ...attributes, rgbTint: { ...attributes.rgbTint } },
      isFavorite: false,
      acquiredAt: Date.now(),
    };
    this.seeds.set(id, storedSeed);
    return id;
  }

  /**
   * Remove a seed from the inventory
   * @param seedId - The unique ID of the seed to remove
   * @returns true if the seed was removed, false if not found
   */
  removeSeed(seedId: string): boolean {
    return this.seeds.delete(seedId);
  }

  /**
   * Get a specific seed by ID
   * @param seedId - The unique ID of the seed
   * @returns The stored seed or undefined if not found
   */
  getSeed(seedId: string): StoredSeed | undefined {
    const seed = this.seeds.get(seedId);
    if (!seed) return undefined;
    // Return a copy to prevent external modification
    return {
      ...seed,
      attributes: { ...seed.attributes, rgbTint: { ...seed.attributes.rgbTint } },
    };
  }

  /**
   * Get total number of seeds in inventory
   */
  getCount(): number {
    return this.seeds.size;
  }

  /**
   * Get all seeds as an array
   * @returns Array of all stored seeds (copies)
   */
  getAllSeeds(): StoredSeed[] {
    return Array.from(this.seeds.values()).map(seed => ({
      ...seed,
      attributes: { ...seed.attributes, rgbTint: { ...seed.attributes.rgbTint } },
    }));
  }

  /**
   * Mark a seed as favorite to prevent accidental selling
   * @param seedId - The unique ID of the seed
   * @returns true if the seed was found and marked, false otherwise
   */
  markFavorite(seedId: string): boolean {
    const seed = this.seeds.get(seedId);
    if (!seed) return false;
    seed.isFavorite = true;
    return true;
  }

  /**
   * Unmark a seed as favorite
   * @param seedId - The unique ID of the seed
   * @returns true if the seed was found and unmarked, false otherwise
   */
  unmarkFavorite(seedId: string): boolean {
    const seed = this.seeds.get(seedId);
    if (!seed) return false;
    seed.isFavorite = false;
    return true;
  }

  /**
   * Toggle favorite status of a seed
   * @param seedId - The unique ID of the seed
   * @returns The new favorite status, or undefined if seed not found
   */
  toggleFavorite(seedId: string): boolean | undefined {
    const seed = this.seeds.get(seedId);
    if (!seed) return undefined;
    seed.isFavorite = !seed.isFavorite;
    return seed.isFavorite;
  }

  /**
   * Check if a seed is marked as favorite
   * @param seedId - The unique ID of the seed
   * @returns true if favorite, false if not favorite or not found
   */
  isFavorite(seedId: string): boolean {
    const seed = this.seeds.get(seedId);
    return seed?.isFavorite ?? false;
  }

  /**
   * Filter seeds based on criteria
   * @param filter - Filter criteria to apply
   * @returns Array of seeds matching all filter criteria
   */
  filterSeeds(filter: SeedFilter): StoredSeed[] {
    let results = this.getAllSeeds();

    if (filter.variety !== undefined) {
      results = results.filter(s => s.attributes.variety === filter.variety);
    }

    if (filter.minYield !== undefined) {
      results = results.filter(s => s.attributes.yieldMultiplier >= filter.minYield!);
    }

    if (filter.maxYield !== undefined) {
      results = results.filter(s => s.attributes.yieldMultiplier <= filter.maxYield!);
    }

    if (filter.minGeneration !== undefined) {
      results = results.filter(s => s.attributes.generation >= filter.minGeneration!);
    }

    if (filter.maxGeneration !== undefined) {
      results = results.filter(s => s.attributes.generation <= filter.maxGeneration!);
    }

    if (filter.colorChannel !== undefined) {
      const channel = filter.colorChannel;
      if (filter.minColorValue !== undefined) {
        results = results.filter(s => s.attributes.rgbTint[channel] >= filter.minColorValue!);
      }
      if (filter.maxColorValue !== undefined) {
        results = results.filter(s => s.attributes.rgbTint[channel] <= filter.maxColorValue!);
      }
    }

    if (filter.favoritesOnly) {
      results = results.filter(s => s.isFavorite);
    }

    return results;
  }

  /**
   * Sort seeds by a specific field
   * @param seeds - Array of seeds to sort (not mutated)
   * @param field - Field to sort by
   * @param direction - Sort direction (asc or desc)
   * @returns New sorted array
   */
  sortSeeds(seeds: StoredSeed[], field: SeedSortField, direction: SortDirection = 'desc'): StoredSeed[] {
    const sorted = [...seeds];
    const multiplier = direction === 'asc' ? 1 : -1;

    sorted.sort((a, b) => {
      switch (field) {
        case 'variety':
          return multiplier * a.attributes.variety.localeCompare(b.attributes.variety);
        case 'yield':
          return multiplier * (a.attributes.yieldMultiplier - b.attributes.yieldMultiplier);
        case 'generation':
          return multiplier * (a.attributes.generation - b.attributes.generation);
        case 'growthTime':
          return multiplier * (a.attributes.growthTime - b.attributes.growthTime);
        case 'color': {
          // Sort by color brightness (sum of RGB channels)
          const brightnessA = a.attributes.rgbTint.r + a.attributes.rgbTint.g + a.attributes.rgbTint.b;
          const brightnessB = b.attributes.rgbTint.r + b.attributes.rgbTint.g + b.attributes.rgbTint.b;
          return multiplier * (brightnessA - brightnessB);
        }
        case 'acquiredAt':
          return multiplier * (a.acquiredAt - b.acquiredAt);
        default:
          return 0;
      }
    });

    return sorted;
  }

  /**
   * Batch sell seeds that match criteria, skipping favorites
   * Favorites are never sold in batch operations to prevent accidental loss.
   * 
   * @param filter - Optional filter to narrow which seeds to sell. If omitted, all non-favorite seeds are sold.
   * @returns Result with sold count, skipped favorites count, and sold seed IDs
   */
  batchSell(filter?: SeedFilter): BatchSellResult {
    let candidates: StoredSeed[];

    if (filter) {
      // Apply filter but ignore favoritesOnly since we handle favorites separately
      const filterWithoutFavorites = { ...filter, favoritesOnly: undefined };
      candidates = this.filterSeeds(filterWithoutFavorites);
    } else {
      candidates = this.getAllSeeds();
    }

    const result: BatchSellResult = {
      soldCount: 0,
      skippedFavorites: 0,
      seedIds: [],
    };

    for (const seed of candidates) {
      if (seed.isFavorite) {
        result.skippedFavorites++;
      } else {
        this.seeds.delete(seed.id);
        result.soldCount++;
        result.seedIds.push(seed.id);
      }
    }

    return result;
  }

  /**
   * Get seeds grouped by variety
   * @returns Map of variety name to array of seeds
   */
  getSeedsByVariety(): Map<string, StoredSeed[]> {
    const grouped = new Map<string, StoredSeed[]>();
    for (const seed of this.getAllSeeds()) {
      const variety = seed.attributes.variety;
      if (!grouped.has(variety)) {
        grouped.set(variety, []);
      }
      grouped.get(variety)!.push(seed);
    }
    return grouped;
  }

  /**
   * Get all unique varieties in inventory
   * @returns Array of variety names
   */
  getVarieties(): string[] {
    const varieties = new Set<string>();
    for (const seed of this.seeds.values()) {
      varieties.add(seed.attributes.variety);
    }
    return Array.from(varieties).sort();
  }

  /**
   * Clear all seeds from inventory
   */
  clear(): void {
    this.seeds.clear();
    this.nextId = 1;
  }

  /**
   * Serialize seed inventory for saving
   * @returns Serializable representation of the seed inventory
   */
  toJSON(): { seeds: StoredSeed[]; nextId: number } {
    return {
      seeds: this.getAllSeeds(),
      nextId: this.nextId,
    };
  }

  /**
   * Load seed inventory from saved data
   * @param data - Serialized seed inventory data
   */
  loadFromData(data: { seeds: StoredSeed[]; nextId: number }): void {
    this.seeds.clear();
    this.nextId = data.nextId;
    for (const seed of data.seeds) {
      this.seeds.set(seed.id, {
        ...seed,
        attributes: { ...seed.attributes, rgbTint: { ...seed.attributes.rgbTint } },
      });
    }
  }
}
