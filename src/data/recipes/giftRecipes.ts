/**
 * Gift Crafting Recipes - Relationship Booster Items
 * 
 * Gift Items are special crafted items with enhanced Gift_Preference ratings.
 * Each NPC loves specific gifts. Giving loved gifts provides maximum relationship points.
 * 
 * Crafted by various Mentor NPCs:
 * - Aldous (Librarian): Books, lore, knowledge-themed gifts
 * - Celeste (Artist): Art, decorative, high-tier gifts
 * - Marina (Harbor Master): Food, exotic, trade-themed gifts
 * - Bjorn (Blacksmith): Crafted tools as gifts
 * - Finn (Ranger): Nature-themed gifts
 * 
 * Tiers:
 * - Tier 1 (Basic): Unlock at level 1, +20 relationship points (loved)
 * - Tier 2 (Special): Unlock at level 3, +30 relationship points (loved)
 * - Tier 3 (Legendary): Unlock at level 5, +50 relationship points (loved), required for Partner milestones
 * 
 * Requirements covered:
 * - 11.6: Mentor_NPCs craft Gift_Items with enhanced Gift_Preference ratings
 * 
 * Total Recipes: 15 (6 basic + 5 special + 4 legendary)
 */

import { CraftingRecipe } from '../../types';

/**
 * All gift crafting recipes
 * Organized by tier: Basic, Special, Legendary
 */
export const GIFT_RECIPES: CraftingRecipe[] = [
  // ============================================================================
  // TIER 1 - BASIC GIFTS (Level 1, Early-Mid Game)
  // Relationship Points: +20 (loved)
  // ============================================================================

  {
    id: 'gift_friendship_bracelet',
    name: 'Friendship Bracelet',
    description: 'A delicate bracelet woven with gemstones and herbs. Loved by all Romance NPCs. +20 relationship points.',
    mentorNPCId: 'npc_celeste_artist',
    ingredients: [
      { resourceId: 'gem_any', quantity: 2 },
      { resourceId: 'herbs_common', quantity: 1 }
    ],
    output: {
      resourceId: 'gift_friendship_bracelet',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  {
    id: 'gift_pressed_flower_book',
    name: 'Pressed Flower Book',
    description: 'A beautifully bound book preserving rare pressed flowers. Loved by Alex/Alexis and Casey/Cameron. +20 relationship points.',
    mentorNPCId: 'npc_aldous_librarian',
    ingredients: [
      { resourceId: 'rare_flowers', quantity: 3 },
      { resourceId: 'novels', quantity: 2 }
    ],
    output: {
      resourceId: 'gift_pressed_flower_book',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  {
    id: 'gift_handmade_candle',
    name: 'Handmade Candle',
    description: 'An artisan candle with a soothing herbal fragrance. Loved by Rosemary and Celeste. +20 relationship points.',
    mentorNPCId: 'npc_celeste_artist',
    ingredients: [
      { resourceId: 'rare_pigments', quantity: 2 },
      { resourceId: 'herbs_common', quantity: 2 }
    ],
    output: {
      resourceId: 'gift_handmade_candle',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  {
    id: 'gift_artisan_cheese',
    name: 'Artisan Cheese',
    description: 'A rich aged cheese made from the finest garden produce. Loved by Bjorn and Finn. +20 relationship points.',
    mentorNPCId: 'npc_marina_fisher',
    ingredients: [
      { resourceId: 'vegetables', quantity: 5 },
      { resourceId: 'herbs_common', quantity: 2 }
    ],
    output: {
      resourceId: 'gift_artisan_cheese',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  {
    id: 'gift_poetry_collection',
    name: 'Poetry Collection',
    description: 'A curated anthology of poems and prose. Loved by Casey/Cameron and Aldous. +20 relationship points.',
    mentorNPCId: 'npc_aldous_librarian',
    ingredients: [
      { resourceId: 'novels', quantity: 3 },
      { resourceId: 'rare_recipes', quantity: 1 }
    ],
    output: {
      resourceId: 'gift_poetry_collection',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  {
    id: 'gift_polished_gemstone',
    name: 'Polished Gemstone',
    description: 'A brilliantly cut and polished gemstone pendant. Loved by Bjorn and Morgan/Mercer. +20 relationship points.',
    mentorNPCId: 'npc_celeste_artist',
    ingredients: [
      { resourceId: 'gem_any', quantity: 3 },
      { resourceId: 'ore_coal', quantity: 1 }
    ],
    output: {
      resourceId: 'gift_polished_gemstone',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  // ============================================================================
  // TIER 2 - SPECIAL GIFTS (Level 3, Mid-Late Game)
  // Relationship Points: +30 (loved)
  // ============================================================================

  {
    id: 'gift_ancient_artifact_replica',
    name: 'Ancient Artifact Replica',
    description: 'A painstakingly crafted replica of an ancient artifact. Loved by Alex/Alexis. +30 relationship points.',
    mentorNPCId: 'npc_celeste_artist',
    ingredients: [
      { resourceId: 'ruby', quantity: 2 },
      { resourceId: 'sapphire', quantity: 2 },
      { resourceId: 'art_supplies', quantity: 3 }
    ],
    output: {
      resourceId: 'gift_ancient_artifact_replica',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  {
    id: 'gift_rare_book_collection',
    name: 'Rare Book Collection',
    description: 'A treasured collection of rare and ancient texts. Loved by Casey/Cameron. +30 relationship points.',
    mentorNPCId: 'npc_aldous_librarian',
    ingredients: [
      { resourceId: 'ancient_texts', quantity: 3 },
      { resourceId: 'master_recipes', quantity: 2 },
      { resourceId: 'legendary_tomes', quantity: 1 }
    ],
    output: {
      resourceId: 'gift_rare_book_collection',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  {
    id: 'gift_wildlife_photography_set',
    name: 'Wildlife Photography Set',
    description: 'A stunning portfolio of wildlife illustrations and prints. Loved by River/Riley. +30 relationship points.',
    mentorNPCId: 'npc_celeste_artist',
    ingredients: [
      { resourceId: 'legendary_art_supplies', quantity: 2 },
      { resourceId: 'rare_pigments', quantity: 3 }
    ],
    output: {
      resourceId: 'gift_wildlife_photography_set',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  {
    id: 'gift_exotic_spice_bundle',
    name: 'Exotic Spice Bundle',
    description: 'A collection of rare and exotic spices from distant shores. Loved by Morgan/Mercer. +30 relationship points.',
    mentorNPCId: 'npc_marina_fisher',
    ingredients: [
      { resourceId: 'perfect_pearls', quantity: 2 },
      { resourceId: 'special_herbs', quantity: 5 },
      { resourceId: 'rare_mushrooms', quantity: 3 }
    ],
    output: {
      resourceId: 'gift_exotic_spice_bundle',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  {
    id: 'gift_master_crafted_tool',
    name: 'Master Crafted Tool',
    description: 'A masterwork tool forged with the finest metals. Loved by Bjorn and Finn. +30 relationship points.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 5 },
      { resourceId: 'perfect_pearls', quantity: 3 },
      { resourceId: 'emerald', quantity: 2 }
    ],
    output: {
      resourceId: 'gift_master_crafted_tool',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  // ============================================================================
  // TIER 3 - LEGENDARY GIFTS (Level 5, Endgame)
  // Relationship Points: +50 (loved)
  // Required milestones for Romance NPC Partner progression
  // ============================================================================

  {
    id: 'gift_archaeologists_dream',
    name: "Archaeologist's Dream",
    description: "A breathtaking compilation of artifact knowledge and rare gems. Required for Alex/Alexis Partner milestone. +50 relationship points.",
    mentorNPCId: 'npc_aldous_librarian',
    ingredients: [
      { resourceId: 'ancient_texts', quantity: 3 },
      { resourceId: 'legendary_tomes', quantity: 2 },
      { resourceId: 'gem_any', quantity: 5 }
    ],
    output: {
      resourceId: 'gift_archaeologists_dream',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 5
    }
  },

  {
    id: 'gift_authors_inspiration',
    name: "Author's Inspiration",
    description: "A magnificent collection of art and literature that ignites creative passion. Required for Casey/Cameron Partner milestone. +50 relationship points.",
    mentorNPCId: 'npc_celeste_artist',
    ingredients: [
      { resourceId: 'legendary_tomes', quantity: 3 },
      { resourceId: 'inspiration_tokens', quantity: 2 },
      { resourceId: 'rare_pigments', quantity: 5 }
    ],
    output: {
      resourceId: 'gift_authors_inspiration',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 5
    }
  },

  {
    id: 'gift_natures_masterpiece',
    name: "Nature's Masterpiece",
    description: "A living arrangement of the rarest botanical and natural treasures. Required for River/Riley Partner milestone. +50 relationship points.",
    mentorNPCId: 'npc_finn_ranger',
    ingredients: [
      { resourceId: 'legendary_herbs', quantity: 3 },
      { resourceId: 'legendary_mushrooms', quantity: 3 },
      { resourceId: 'perfect_pearls', quantity: 2 }
    ],
    output: {
      resourceId: 'gift_natures_masterpiece',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 5
    }
  },

  {
    id: 'gift_travelers_treasure',
    name: "Traveler's Treasure",
    description: "An opulent treasure chest of the finest gems and pearls from across the world. Required for Morgan/Mercer Partner milestone. +50 relationship points.",
    mentorNPCId: 'npc_celeste_artist',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 5 },
      { resourceId: 'perfect_pearls', quantity: 5 },
      { resourceId: 'ruby', quantity: 3 },
      { resourceId: 'sapphire', quantity: 3 },
      { resourceId: 'emerald', quantity: 3 }
    ],
    output: {
      resourceId: 'gift_travelers_treasure',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 5
    }
  },
];

// ============================================================================
// Gift Metadata - NPC love mappings and point values
// ============================================================================

/**
 * Gift preference data mapping gift items to NPCs that love them.
 * Used by the RelationshipSystem to determine gift effectiveness.
 */
export const GIFT_NPC_MAPPINGS: Record<string, { lovedBy: string[]; relationshipPoints: number; tier: number }> = {
  // Tier 1 - Basic Gifts (+20 points)
  'gift_friendship_bracelet': {
    lovedBy: ['npc_alex_archaeologist', 'npc_casey_writer', 'npc_river_photographer', 'npc_morgan_merchant'],
    relationshipPoints: 20,
    tier: 1,
  },
  'gift_pressed_flower_book': {
    lovedBy: ['npc_alex_archaeologist', 'npc_casey_writer'],
    relationshipPoints: 20,
    tier: 1,
  },
  'gift_handmade_candle': {
    lovedBy: ['npc_rosemary_herbalist', 'npc_celeste_artist'],
    relationshipPoints: 20,
    tier: 1,
  },
  'gift_artisan_cheese': {
    lovedBy: ['npc_bjorn_blacksmith', 'npc_finn_ranger'],
    relationshipPoints: 20,
    tier: 1,
  },
  'gift_poetry_collection': {
    lovedBy: ['npc_casey_writer', 'npc_aldous_librarian'],
    relationshipPoints: 20,
    tier: 1,
  },
  'gift_polished_gemstone': {
    lovedBy: ['npc_bjorn_blacksmith', 'npc_morgan_merchant'],
    relationshipPoints: 20,
    tier: 1,
  },

  // Tier 2 - Special Gifts (+30 points)
  'gift_ancient_artifact_replica': {
    lovedBy: ['npc_alex_archaeologist'],
    relationshipPoints: 30,
    tier: 2,
  },
  'gift_rare_book_collection': {
    lovedBy: ['npc_casey_writer'],
    relationshipPoints: 30,
    tier: 2,
  },
  'gift_wildlife_photography_set': {
    lovedBy: ['npc_river_photographer'],
    relationshipPoints: 30,
    tier: 2,
  },
  'gift_exotic_spice_bundle': {
    lovedBy: ['npc_morgan_merchant'],
    relationshipPoints: 30,
    tier: 2,
  },
  'gift_master_crafted_tool': {
    lovedBy: ['npc_bjorn_blacksmith', 'npc_finn_ranger'],
    relationshipPoints: 30,
    tier: 2,
  },

  // Tier 3 - Legendary Gifts (+50 points, Partner milestones)
  'gift_archaeologists_dream': {
    lovedBy: ['npc_alex_archaeologist'],
    relationshipPoints: 50,
    tier: 3,
  },
  'gift_authors_inspiration': {
    lovedBy: ['npc_casey_writer'],
    relationshipPoints: 50,
    tier: 3,
  },
  'gift_natures_masterpiece': {
    lovedBy: ['npc_river_photographer'],
    relationshipPoints: 50,
    tier: 3,
  },
  'gift_travelers_treasure': {
    lovedBy: ['npc_morgan_merchant'],
    relationshipPoints: 50,
    tier: 3,
  },
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get gift recipes by crafter NPC
 */
export function getGiftRecipesByNPC(npcId: string): CraftingRecipe[] {
  return GIFT_RECIPES.filter(recipe => recipe.mentorNPCId === npcId);
}

/**
 * Get Tier 1 (basic) gift recipes
 */
export function getBasicGiftRecipes(): CraftingRecipe[] {
  return GIFT_RECIPES.filter(recipe => recipe.unlocksAt.relationshipLevel === 1);
}

/**
 * Get Tier 2 (special) gift recipes
 */
export function getSpecialGiftRecipes(): CraftingRecipe[] {
  return GIFT_RECIPES.filter(recipe => recipe.unlocksAt.relationshipLevel === 3);
}

/**
 * Get Tier 3 (legendary) gift recipes
 */
export function getLegendaryGiftRecipes(): CraftingRecipe[] {
  return GIFT_RECIPES.filter(recipe => recipe.unlocksAt.relationshipLevel === 5);
}

/**
 * Get gift recipes that a specific NPC loves
 */
export function getGiftsLovedByNPC(npcId: string): string[] {
  return Object.entries(GIFT_NPC_MAPPINGS)
    .filter(([_, mapping]) => mapping.lovedBy.includes(npcId))
    .map(([giftId]) => giftId);
}

/**
 * Get the relationship points a gift would provide to a specific NPC
 * Returns the full point value if NPC loves the gift, or 0 if not in loved list
 */
export function getGiftPointsForNPC(giftId: string, npcId: string): number {
  const mapping = GIFT_NPC_MAPPINGS[giftId];
  if (!mapping) return 0;
  return mapping.lovedBy.includes(npcId) ? mapping.relationshipPoints : 0;
}

/**
 * Get all gift recipes by tier
 */
export function getGiftRecipesByTier(tier: number): CraftingRecipe[] {
  const tierLevels: Record<number, number> = {
    1: 1,  // Basic gifts unlock at level 1
    2: 3,  // Special gifts unlock at level 3
    3: 5,  // Legendary gifts unlock at level 5
  };
  
  const unlockLevel = tierLevels[tier];
  if (unlockLevel === undefined) {
    console.warn(`[GiftRecipes] Invalid tier: ${tier}. Must be 1-3.`);
    return [];
  }
  
  return GIFT_RECIPES.filter(recipe => recipe.unlocksAt.relationshipLevel === unlockLevel);
}
