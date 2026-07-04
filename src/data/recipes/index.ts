/**
 * Recipe Data - Central export for all crafting recipes
 * 
 * This module provides access to all crafting recipes in the game:
 * - Tool recipes (permanent equipment upgrades)
 * - Consumable recipes (temporary stat boosts)
 * - Gift recipes (relationship boosters)
 */

import { TOOL_RECIPES, getToolRecipesByTier, getToolRecipesByLocation, getToolRecipe } from './toolRecipes';
import { CONSUMABLE_RECIPES, getConsumableRecipesByNPC, getFoodRecipes, getPotionRecipes, getSpecialRecipes, CONSUMABLE_EFFECTS } from './consumableRecipes';
import { GIFT_RECIPES, getGiftRecipesByNPC, getBasicGiftRecipes, getSpecialGiftRecipes, getLegendaryGiftRecipes, getGiftsLovedByNPC, getGiftPointsForNPC, getGiftRecipesByTier, GIFT_NPC_MAPPINGS } from './giftRecipes';
import { CraftingRecipe } from '../../types';

/**
 * All crafting recipes in the game
 */
export const ALL_RECIPES: CraftingRecipe[] = [
  ...TOOL_RECIPES,
  ...CONSUMABLE_RECIPES,
  ...GIFT_RECIPES,
];

/**
 * Export individual recipe collections
 */
export { TOOL_RECIPES, getToolRecipesByTier, getToolRecipesByLocation, getToolRecipe };
export { CONSUMABLE_RECIPES, getConsumableRecipesByNPC, getFoodRecipes, getPotionRecipes, getSpecialRecipes, CONSUMABLE_EFFECTS };
export { GIFT_RECIPES, getGiftRecipesByNPC, getBasicGiftRecipes, getSpecialGiftRecipes, getLegendaryGiftRecipes, getGiftsLovedByNPC, getGiftPointsForNPC, getGiftRecipesByTier, GIFT_NPC_MAPPINGS };

/**
 * Get all recipes by mentor NPC ID
 */
export function getRecipesByMentor(mentorNPCId: string): CraftingRecipe[] {
  return ALL_RECIPES.filter(recipe => recipe.mentorNPCId === mentorNPCId);
}

/**
 * Get all recipes unlocked at a specific relationship level
 */
export function getRecipesByUnlockLevel(level: number): CraftingRecipe[] {
  return ALL_RECIPES.filter(recipe => recipe.unlocksAt.relationshipLevel === level);
}

/**
 * Get a recipe by its ID
 */
export function getRecipeById(recipeId: string): CraftingRecipe | undefined {
  return ALL_RECIPES.find(recipe => recipe.id === recipeId);
}

/**
 * Recipe statistics for debugging and validation
 */
export function getRecipeStats(): {
  total: number;
  byMentor: Record<string, number>;
  byUnlockLevel: Record<number, number>;
  byType: Record<string, number>;
} {
  const stats = {
    total: ALL_RECIPES.length,
    byMentor: {} as Record<string, number>,
    byUnlockLevel: {} as Record<number, number>,
    byType: {} as Record<string, number>,
  };

  ALL_RECIPES.forEach(recipe => {
    // Count by mentor
    stats.byMentor[recipe.mentorNPCId] = (stats.byMentor[recipe.mentorNPCId] || 0) + 1;

    // Count by unlock level
    const level = recipe.unlocksAt.relationshipLevel;
    stats.byUnlockLevel[level] = (stats.byUnlockLevel[level] || 0) + 1;

    // Count by type (extract from recipe ID prefix)
    const type = recipe.id.split('_')[0] ?? 'unknown'; // 'tool', 'consumable', or 'gift'
    stats.byType[type] = (stats.byType[type] || 0) + 1;
  });

  return stats;
}
