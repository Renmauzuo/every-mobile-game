/**
 * Tool Crafting Recipes - Permanent Equipment Upgrades
 * 
 * Tools are crafted by Bjorn (Blacksmith) at the Mine location.
 * Each resource-gathering location has 4 tiers of tools:
 * - Tier 1 (Copper): +5 stat bonus, unlocks at level 0
 * - Tier 2 (Iron): +10 stat bonus, unlocks at level 2
 * - Tier 3 (Silver): +15 stat bonus, unlocks at level 4
 * - Tier 4 (Gold): +20 stat bonus, unlocks at level 6
 * 
 * Requirements covered:
 * - 11.4: Blacksmith crafts Tools using Ore and other Resources
 * - 13.1: Track equipped Tools for each Mini_Game type
 * - 13.2: Apply Tool performance bonuses during Mini_Game sessions
 * - 13.3: Better Tools improve Drop_Rate or performance
 * - 13.4: Tools have multiple quality tiers with increasing benefits
 * - 13.5: Tools provide quality tiers with increasing benefits
 * 
 * Total Recipes: 24 (6 locations × 4 tiers)
 */

import { CraftingRecipe } from '../../types';

/**
 * All tool crafting recipes
 * Organized by tier, then by location
 */
export const TOOL_RECIPES: CraftingRecipe[] = [
  // ============================================================================
  // TIER 1 - COPPER TOOLS (Level 0, Early Game)
  // Cost: 2 Copper Ore
  // Stats: +5 to relevant stat
  // ============================================================================

  {
    id: 'tool_copper_pickaxe',
    name: 'Copper Pickaxe',
    description: 'A basic copper pickaxe that improves mining strength. +5 Strength for better ore yields in match-3.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_copper', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_copper_pickaxe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  {
    id: 'tool_copper_hoe',
    name: 'Copper Hoe',
    description: 'A basic copper hoe for tilling garden plots. +5 Strength (2 additional plot slots).',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_copper', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_copper_hoe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  {
    id: 'tool_copper_fishing_rod',
    name: 'Copper Fishing Rod',
    description: 'A simple copper fishing rod for catching fish. +5 Speed (wider timing window).',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_copper', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_copper_fishing_rod',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  {
    id: 'tool_copper_reading_glass',
    name: 'Copper Reading Glass',
    description: 'A basic magnifying glass for library puzzles. +5 Intelligence (longer word hint duration).',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_copper', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_copper_reading_glass',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  {
    id: 'tool_copper_foraging_basket',
    name: 'Copper Foraging Basket',
    description: 'A sturdy basket for gathering forest resources. +5 Strength (2 additional moves in memory game).',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_copper', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_copper_foraging_basket',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  {
    id: 'tool_copper_brush_set',
    name: 'Copper Brush Set',
    description: 'A basic set of art brushes for studio work. +5 Intelligence (clearer pattern overlay).',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_copper', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_copper_brush_set',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  // ============================================================================
  // TIER 2 - IRON TOOLS (Level 2, Mid Game)
  // Cost: 5 Iron Ore + 3 Coal
  // Stats: +10 to relevant stat
  // ============================================================================

  {
    id: 'tool_iron_pickaxe',
    name: 'Iron Pickaxe',
    description: 'A sturdy iron pickaxe for mining. +10 Strength + 10% rare ore drop rate boost.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'ore_coal', quantity: 3 }
    ],
    output: {
      resourceId: 'tool_iron_pickaxe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  {
    id: 'tool_iron_hoe',
    name: 'Iron Hoe',
    description: 'A durable iron hoe for efficient gardening. +10 Strength (4 additional plot slots).',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'ore_coal', quantity: 3 }
    ],
    output: {
      resourceId: 'tool_iron_hoe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  {
    id: 'tool_iron_fishing_rod',
    name: 'Iron Fishing Rod',
    description: 'A quality iron fishing rod with better mechanics. +10 Speed + faster bite rate.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'ore_coal', quantity: 3 }
    ],
    output: {
      resourceId: 'tool_iron_fishing_rod',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  {
    id: 'tool_iron_reading_glass',
    name: 'Iron Reading Glass',
    description: 'An improved magnifying glass with clearer optics. +10 Intelligence + rare book drop boost.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'ore_coal', quantity: 3 }
    ],
    output: {
      resourceId: 'tool_iron_reading_glass',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  {
    id: 'tool_iron_foraging_basket',
    name: 'Iron Foraging Basket',
    description: 'A reinforced basket for carrying more foraged goods. +10 Strength + rare mushroom chance boost.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'ore_coal', quantity: 3 }
    ],
    output: {
      resourceId: 'tool_iron_foraging_basket',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  {
    id: 'tool_iron_brush_set',
    name: 'Iron Brush Set',
    description: 'Professional-grade brushes with fine iron ferrules. +10 Intelligence + precision snap-to-grid.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'ore_coal', quantity: 3 }
    ],
    output: {
      resourceId: 'tool_iron_brush_set',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  // ============================================================================
  // TIER 3 - SILVER TOOLS (Level 4, Late Game)
  // Cost: 8 Silver Ore + 5 Iron Ore + 2 Gems
  // Stats: +15 to relevant stat
  // ============================================================================

  {
    id: 'tool_silver_pickaxe',
    name: 'Silver Pickaxe',
    description: 'A refined silver pickaxe that excels at extracting rare ores. +15 Strength + 25% rare ore boost + chance for bonus moves.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'gem_any', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_silver_pickaxe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  {
    id: 'tool_silver_hoe',
    name: 'Silver Hoe',
    description: 'An elegant silver hoe that promotes abundant harvests. +15 Strength (6 additional plots) + seeds always yield 2-3.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'gem_any', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_silver_hoe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  {
    id: 'tool_silver_fishing_rod',
    name: 'Silver Fishing Rod',
    description: 'A masterfully crafted silver fishing rod. +15 Speed + perfect catch bonus: 3x fish size.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'gem_any', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_silver_fishing_rod',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  {
    id: 'tool_silver_reading_glass',
    name: 'Silver Reading Glass',
    description: 'A sophisticated silver-framed magnifying glass. +15 Intelligence + reveals all 4+ letter words.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'gem_any', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_silver_reading_glass',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  {
    id: 'tool_silver_foraging_basket',
    name: 'Silver Foraging Basket',
    description: 'A prestigious silver-adorned foraging basket. +15 Strength + truffle chance significantly increased.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'gem_any', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_silver_foraging_basket',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  {
    id: 'tool_silver_brush_set',
    name: 'Silver Brush Set',
    description: 'Exquisite silver brushes favored by master artists. +15 Intelligence + "undo last placement" feature unlocked.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'ore_iron', quantity: 5 },
      { resourceId: 'gem_any', quantity: 2 }
    ],
    output: {
      resourceId: 'tool_silver_brush_set',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  // ============================================================================
  // TIER 4 - GOLD TOOLS (Level 6, Endgame)
  // Cost: 10 Gold Ore + 8 Silver Ore + 5 Gems + 1 Perfect Pearl
  // Stats: +20 to relevant stat
  // ============================================================================

  {
    id: 'tool_gold_pickaxe',
    name: 'Gold Pickaxe',
    description: 'A legendary gold pickaxe of unmatched mining prowess. +20 Strength + 50% rare ore boost + special tiles spawn 50% more.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 10 },
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'gem_any', quantity: 5 },
      { resourceId: 'pearl_perfect', quantity: 1 }
    ],
    output: {
      resourceId: 'tool_gold_pickaxe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 6
    }
  },

  {
    id: 'tool_gold_hoe',
    name: 'Gold Hoe',
    description: 'A radiant gold hoe blessed with agricultural magic. +20 Strength (8 additional plots) + crop growth time -20%.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 10 },
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'gem_any', quantity: 5 },
      { resourceId: 'pearl_perfect', quantity: 1 }
    ],
    output: {
      resourceId: 'tool_gold_hoe',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 6
    }
  },

  {
    id: 'tool_gold_fishing_rod',
    name: 'Gold Fishing Rod',
    description: 'A mythical gold fishing rod said to attract legendary fish. +20 Speed + legendary fish unlocked.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 10 },
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'gem_any', quantity: 5 },
      { resourceId: 'pearl_perfect', quantity: 1 }
    ],
    output: {
      resourceId: 'tool_gold_fishing_rod',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 6
    }
  },

  {
    id: 'tool_gold_reading_glass',
    name: 'Gold Reading Glass',
    description: 'A magnificent gold reading glass that illuminates hidden words. +20 Intelligence + bonus points for all 5+ letter words doubled.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 10 },
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'gem_any', quantity: 5 },
      { resourceId: 'pearl_perfect', quantity: 1 }
    ],
    output: {
      resourceId: 'tool_gold_reading_glass',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 6
    }
  },

  {
    id: 'tool_gold_foraging_basket',
    name: 'Gold Foraging Basket',
    description: 'A divine gold basket that guarantees bountiful foraging. +20 Strength + guaranteed rare resource every session.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 10 },
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'gem_any', quantity: 5 },
      { resourceId: 'pearl_perfect', quantity: 1 }
    ],
    output: {
      resourceId: 'tool_gold_foraging_basket',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 6
    }
  },

  {
    id: 'tool_gold_brush_set',
    name: 'Gold Brush Set',
    description: 'A transcendent gold brush set used by legendary artists. +20 Intelligence + pattern complexity hints + time limit +30s.',
    mentorNPCId: 'npc_bjorn_blacksmith',
    ingredients: [
      { resourceId: 'ore_gold', quantity: 10 },
      { resourceId: 'ore_silver', quantity: 8 },
      { resourceId: 'gem_any', quantity: 5 },
      { resourceId: 'pearl_perfect', quantity: 1 }
    ],
    output: {
      resourceId: 'tool_gold_brush_set',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 6
    }
  },
];

/**
 * Helper function to get recipes by tier
 */
export function getToolRecipesByTier(tier: number): CraftingRecipe[] {
  const tierNames = ['copper', 'iron', 'silver', 'gold'];
  const tierName = tierNames[tier - 1];
  if (!tierName) {
    console.warn(`[ToolRecipes] Invalid tier: ${tier}. Must be 1-4.`);
    return [];
  }
  return TOOL_RECIPES.filter(recipe => recipe.id.includes(`_${tierName}_`));
}

/**
 * Helper function to get recipes for a specific location
 */
export function getToolRecipesByLocation(location: string): CraftingRecipe[] {
  const locationTools: Record<string, string> = {
    'mine': 'pickaxe',
    'garden': 'hoe',
    'fishing_dock': 'fishing_rod',
    'library': 'reading_glass',
    'forest': 'foraging_basket',
    'studio': 'brush_set',
  };
  
  const toolType = locationTools[location.toLowerCase()];
  if (!toolType) {
    console.warn(`[ToolRecipes] Unknown location: ${location}`);
    return [];
  }
  
  return TOOL_RECIPES.filter(recipe => recipe.id.includes(`_${toolType}`));
}

/**
 * Helper function to get a specific tool recipe by tier and location
 */
export function getToolRecipe(location: string, tier: number): CraftingRecipe | undefined {
  const tierNames = ['copper', 'iron', 'silver', 'gold'];
  const tierName = tierNames[tier - 1];
  
  const locationTools: Record<string, string> = {
    'mine': 'pickaxe',
    'garden': 'hoe',
    'fishing_dock': 'fishing_rod',
    'library': 'reading_glass',
    'forest': 'foraging_basket',
    'studio': 'brush_set',
  };
  
  const toolType = locationTools[location.toLowerCase()];
  
  if (!tierName || !toolType) {
    return undefined;
  }
  
  const recipeId = `tool_${tierName}_${toolType}`;
  return TOOL_RECIPES.find(recipe => recipe.id === recipeId);
}
