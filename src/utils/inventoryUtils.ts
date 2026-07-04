/**
 * Inventory utility functions for categorizing and displaying items.
 *
 * Extracted from InventoryScene so they can be tested independently
 * without requiring the Phaser game engine.
 *
 * Requirements covered:
 * - 9.3: Display current inventory contents organized by item category
 */

import { ResourceCategory } from '../types';

/**
 * Display-friendly category info
 */
export interface CategoryDisplay {
  key: ResourceCategory;
  label: string;
  icon: string;
}

/**
 * Resource categories with display labels and icons
 */
export const RESOURCE_CATEGORIES: CategoryDisplay[] = [
  { key: 'ore', label: 'Ores & Gems', icon: '⛏️' },
  { key: 'plant', label: 'Plants', icon: '🌱' },
  { key: 'fish', label: 'Fish & Sea', icon: '🐟' },
  { key: 'forage', label: 'Foraged', icon: '🍄' },
  { key: 'art', label: 'Art & Crafts', icon: '🎨' },
  { key: 'book', label: 'Books & Lore', icon: '📚' },
  { key: 'artifact', label: 'Artifacts', icon: '🏺' },
  { key: 'tool', label: 'Tools', icon: '🔧' },
  { key: 'consumable', label: 'Consumables', icon: '🧪' },
  { key: 'gift', label: 'Gifts', icon: '🎁' },
];

/**
 * Infer category from an item ID based on common naming patterns.
 * Items not matching a pattern default to 'ore'.
 */
export function inferCategory(itemId: string): ResourceCategory {
  const id = itemId.toLowerCase();
  // Books (checked before ore since 'lore' contains 'ore' substring)
  if (id.includes('book') || id.includes('novel') || id.includes('journal') ||
      id.includes('tome') || id.includes('recipe_book') || id.includes('manual') ||
      id.includes('text') || id.includes('lore')) return 'book';
  // Art (checked before ore since 'charcoal' contains 'coal' substring)
  if (id.includes('charcoal') || id.includes('pigment') ||
      id.includes('canvas') || id.includes('brush') || id.includes('frame') ||
      id.includes('inspiration') || id.includes('art_supplies')) return 'art';
  // Fish (checked before ore since 'bass' is a standalone fish item)
  if (id.includes('fish') || id.includes('bass') || id.includes('trout') ||
      id.includes('salmon') || id.includes('tuna') || id.includes('swordfish') ||
      id.includes('octopus') || id.includes('shell') || id.includes('pearl') ||
      id.includes('seaweed')) return 'fish';
  // Ore/Gems
  if (id.includes('ore') || id.includes('gem') || id.includes('coal') ||
      id.includes('sapphire') || id.includes('ruby') || id.includes('emerald') ||
      id.includes('diamond') || id.includes('copper') || id.includes('iron') ||
      id.includes('silver') || id.includes('gold')) return 'ore';
  // Forage
  if (id.includes('mushroom') || id.includes('berry') || id.includes('truffle') ||
      id.includes('herb')) return 'forage';
  // Plant
  if (id.includes('carrot') || id.includes('lettuce') || id.includes('tomato') ||
      id.includes('pumpkin') || id.includes('corn') || id.includes('potato') ||
      id.includes('strawberry') || id.includes('blueberry') || id.includes('flower') ||
      id.includes('vegetable')) return 'plant';
  // Tool
  if (id.includes('pickaxe') || id.includes('rod') || id.includes('axe') ||
      id.includes('tool_')) return 'tool';
  // Consumable
  if (id.includes('potion') || id.includes('elixir') || id.includes('tonic') ||
      id.includes('soup') || id.includes('stew') || id.includes('food_') ||
      id.includes('consumable') || id.includes('draught')) return 'consumable';
  // Gift
  if (id.includes('gift') || id.includes('bracelet') || id.includes('candle') ||
      id.includes('replica')) return 'gift';
  // Artifact
  if (id.includes('artifact') || id.includes('relic') || id.includes('fossil')) return 'artifact';
  // Default
  return 'ore';
}

/**
 * Group inventory items by their inferred category
 */
export function groupItemsByCategory(
  items: Map<string, number>
): Map<ResourceCategory, { id: string; qty: number }[]> {
  const grouped = new Map<ResourceCategory, { id: string; qty: number }[]>();

  for (const [itemId, quantity] of items.entries()) {
    const category = inferCategory(itemId);
    if (!grouped.has(category)) {
      grouped.set(category, []);
    }
    grouped.get(category)!.push({ id: itemId, qty: quantity });
  }

  // Sort items within each category alphabetically
  for (const categoryItems of grouped.values()) {
    categoryItems.sort((a, b) => a.id.localeCompare(b.id));
  }

  return grouped;
}
