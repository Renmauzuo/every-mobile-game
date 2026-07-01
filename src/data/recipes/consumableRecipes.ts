/**
 * Consumable Crafting Recipes - Temporary Stat Boost Items
 * 
 * Consumables provide temporary stat boosts for 3-5 mini-game sessions.
 * Crafted by various Mentor NPCs:
 * - Rosemary (Herbalist/Cook): Food and Potions
 * - Marina (Fisher): Seafood dishes
 * - Finn (Brewer): Potions
 * 
 * Requirements covered:
 * - 11.5: Support crafting Consumable_Items (food and potions) with temporary stat boosts
 * - 11.8: Consumable_Items provide temporary effects (3-5 sessions)
 * 
 * Total Recipes: 13 (6 food + 5 potions + 2 special)
 */

import { CraftingRecipe } from '../../types';

/**
 * All consumable crafting recipes
 * Organized by type: Food, Potions, Special
 */
export const CONSUMABLE_RECIPES: CraftingRecipe[] = [
  // ============================================================================
  // FOOD RECIPES - Crafted by Rosemary (Herbalist/Cook)
  // Provide stat boosts and restore stamina
  // ============================================================================

  {
    id: 'food_carrot_soup',
    name: 'Carrot Soup',
    description: 'A hearty soup made from garden-fresh carrots. +5 Stamina for 3 sessions.',
    mentorNPCId: 'npc_rosemary_herbalist',
    ingredients: [
      { resourceId: 'carrots', quantity: 5 },
      { resourceId: 'herbs_common', quantity: 2 }
    ],
    output: {
      resourceId: 'consumable_carrot_soup',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  {
    id: 'food_hearty_stew',
    name: 'Hearty Stew',
    description: 'A filling stew with meat and vegetables. +8 Strength for 4 sessions.',
    mentorNPCId: 'npc_rosemary_herbalist',
    ingredients: [
      { resourceId: 'carrots', quantity: 3 },
      { resourceId: 'potatoes', quantity: 3 },
      { resourceId: 'mushrooms_common', quantity: 2 }
    ],
    output: {
      resourceId: 'consumable_hearty_stew',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  {
    id: 'food_berry_tart',
    name: 'Berry Tart',
    description: 'A sweet tart bursting with fresh berries. +6 Perception for 4 sessions.',
    mentorNPCId: 'npc_rosemary_herbalist',
    ingredients: [
      { resourceId: 'berries', quantity: 8 },
      { resourceId: 'lettuce', quantity: 2 } // Represents flour/dough
    ],
    output: {
      resourceId: 'consumable_berry_tart',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  {
    id: 'food_truffle_risotto',
    name: 'Truffle Risotto',
    description: 'An exquisite dish with rare truffles. +10 Luck for 5 sessions.',
    mentorNPCId: 'npc_rosemary_herbalist',
    ingredients: [
      { resourceId: 'truffles_wild', quantity: 2 },
      { resourceId: 'mushrooms_common', quantity: 5 },
      { resourceId: 'rare_herbs', quantity: 1 }
    ],
    output: {
      resourceId: 'consumable_truffle_risotto',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  // ============================================================================
  // SEAFOOD RECIPES - Crafted by Marina (Fisher)
  // Provide dexterity and perception boosts
  // ============================================================================

  {
    id: 'food_grilled_fish',
    name: 'Grilled Fish',
    description: 'Freshly grilled fish with herbs. +5 Dexterity for 3 sessions.',
    mentorNPCId: 'npc_marina_fisher',
    ingredients: [
      { resourceId: 'bass', quantity: 3 },
      { resourceId: 'herbs_common', quantity: 2 }
    ],
    output: {
      resourceId: 'consumable_grilled_fish',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 0
    }
  },

  {
    id: 'food_seafood_platter',
    name: 'Seafood Platter',
    description: 'An elaborate seafood feast. +8 Dexterity and +5 Perception for 4 sessions.',
    mentorNPCId: 'npc_marina_fisher',
    ingredients: [
      { resourceId: 'salmon', quantity: 2 },
      { resourceId: 'octopus', quantity: 1 },
      { resourceId: 'shells', quantity: 5 },
      { resourceId: 'seaweed', quantity: 3 }
    ],
    output: {
      resourceId: 'consumable_seafood_platter',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  // ============================================================================
  // POTION RECIPES - Crafted by Finn (Brewer) and Rosemary (Herbalist)
  // Provide focused stat boosts with longer durations
  // ============================================================================

  {
    id: 'potion_focus',
    name: 'Focus Potion',
    description: 'A clear potion that sharpens the mind. +7 Perception for 4 sessions.',
    mentorNPCId: 'npc_finn_brewer',
    ingredients: [
      { resourceId: 'herbs_common', quantity: 4 },
      { resourceId: 'berries', quantity: 3 },
      { resourceId: 'mushrooms_common', quantity: 2 }
    ],
    output: {
      resourceId: 'consumable_focus_potion',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 1
    }
  },

  {
    id: 'potion_strength',
    name: 'Strength Tonic',
    description: 'A robust tonic that bolsters physical power. +8 Strength for 4 sessions.',
    mentorNPCId: 'npc_rosemary_herbalist',
    ingredients: [
      { resourceId: 'iron_ore', quantity: 2 },
      { resourceId: 'herbs_common', quantity: 5 },
      { resourceId: 'mushrooms_common', quantity: 3 }
    ],
    output: {
      resourceId: 'consumable_strength_tonic',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 2
    }
  },

  {
    id: 'potion_stamina',
    name: 'Stamina Elixir',
    description: 'An energizing elixir that increases endurance. +10 Stamina for 5 sessions.',
    mentorNPCId: 'npc_rosemary_herbalist',
    ingredients: [
      { resourceId: 'berries', quantity: 6 },
      { resourceId: 'medicinal_herbs', quantity: 3 },
      { resourceId: 'carrots', quantity: 4 }
    ],
    output: {
      resourceId: 'consumable_stamina_elixir',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  {
    id: 'potion_lucky_charm',
    name: 'Lucky Charm Brew',
    description: 'A shimmering brew infused with rare ingredients. +8 Luck for 4 sessions.',
    mentorNPCId: 'npc_finn_brewer',
    ingredients: [
      { resourceId: 'rare_berries', quantity: 2 },
      { resourceId: 'special_herbs', quantity: 2 },
      { resourceId: 'sapphire', quantity: 1 }
    ],
    output: {
      resourceId: 'consumable_lucky_charm_brew',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 3
    }
  },

  {
    id: 'potion_dexterity',
    name: 'Dexterity Draught',
    description: 'A swift-acting draught that enhances coordination. +9 Dexterity for 4 sessions.',
    mentorNPCId: 'npc_finn_brewer',
    ingredients: [
      { resourceId: 'medicinal_herbs', quantity: 4 },
      { resourceId: 'seaweed', quantity: 3 },
      { resourceId: 'rare_mushrooms', quantity: 2 }
    ],
    output: {
      resourceId: 'consumable_dexterity_draught',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 4
    }
  },

  // ============================================================================
  // SPECIAL RECIPES - Master-tier consumables
  // Crafted by high-level NPCs, require rare ingredients
  // ============================================================================

  {
    id: 'special_masters_elixir',
    name: "Master's Elixir",
    description: 'A legendary elixir that enhances all abilities. +5 to ALL stats for 5 sessions.',
    mentorNPCId: 'npc_rosemary_herbalist',
    ingredients: [
      { resourceId: 'truffles_wild', quantity: 1 },
      { resourceId: 'legendary_mushrooms', quantity: 1 },
      { resourceId: 'ancient_herbs', quantity: 1 },
      { resourceId: 'gold_ore', quantity: 2 },
      { resourceId: 'pearls', quantity: 1 }
    ],
    output: {
      resourceId: 'consumable_masters_elixir',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 5
    }
  },

  {
    id: 'special_fortunes_favor',
    name: "Fortune's Favor",
    description: 'A mystical brew that bends luck itself. +15 Luck for 5 sessions.',
    mentorNPCId: 'npc_finn_brewer',
    ingredients: [
      { resourceId: 'ruby', quantity: 1 },
      { resourceId: 'emerald', quantity: 1 },
      { resourceId: 'perfect_pearls', quantity: 1 },
      { resourceId: 'rare_flowers', quantity: 3 },
      { resourceId: 'ancient_herbs', quantity: 2 }
    ],
    output: {
      resourceId: 'consumable_fortunes_favor',
      quantity: 1
    },
    unlocksAt: {
      relationshipLevel: 6
    }
  }
];

/**
 * Helper function to get recipes by crafter NPC
 */
export function getConsumableRecipesByNPC(npcId: string): CraftingRecipe[] {
  return CONSUMABLE_RECIPES.filter(recipe => recipe.mentorNPCId === npcId);
}

/**
 * Helper function to get food recipes only
 */
export function getFoodRecipes(): CraftingRecipe[] {
  return CONSUMABLE_RECIPES.filter(recipe => recipe.id.startsWith('food_'));
}

/**
 * Helper function to get potion recipes only
 */
export function getPotionRecipes(): CraftingRecipe[] {
  return CONSUMABLE_RECIPES.filter(recipe => recipe.id.startsWith('potion_'));
}

/**
 * Helper function to get special recipes only
 */
export function getSpecialRecipes(): CraftingRecipe[] {
  return CONSUMABLE_RECIPES.filter(recipe => recipe.id.startsWith('special_'));
}

/**
 * Consumable stat boost information
 * Maps consumable IDs to their stat effects
 * Duration is in mini-game sessions (3-5 sessions)
 */
export const CONSUMABLE_EFFECTS: Record<string, { stat: string; amount: number; duration: number }> = {
  // Food
  'consumable_carrot_soup': { stat: 'stamina', amount: 5, duration: 3 },
  'consumable_hearty_stew': { stat: 'strength', amount: 8, duration: 4 },
  'consumable_berry_tart': { stat: 'perception', amount: 6, duration: 4 },
  'consumable_truffle_risotto': { stat: 'luck', amount: 10, duration: 5 },
  
  // Seafood
  'consumable_grilled_fish': { stat: 'dexterity', amount: 5, duration: 3 },
  'consumable_seafood_platter': { stat: 'dexterity', amount: 8, duration: 4 }, // Multi-stat: +5 perception too
  
  // Potions
  'consumable_focus_potion': { stat: 'perception', amount: 7, duration: 4 },
  'consumable_strength_tonic': { stat: 'strength', amount: 8, duration: 4 },
  'consumable_stamina_elixir': { stat: 'stamina', amount: 10, duration: 5 },
  'consumable_lucky_charm_brew': { stat: 'luck', amount: 8, duration: 4 },
  'consumable_dexterity_draught': { stat: 'dexterity', amount: 9, duration: 4 },
  
  // Special (Master's Elixir boosts ALL stats)
  'consumable_masters_elixir': { stat: 'all', amount: 5, duration: 5 },
  'consumable_fortunes_favor': { stat: 'luck', amount: 15, duration: 5 }
};
