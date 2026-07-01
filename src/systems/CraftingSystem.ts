/**
 * CraftingSystem - Manages crafting recipes and item creation via Mentor NPCs
 * 
 * Requirements covered:
 * - 11.1: Allow Mentor_NPCs to provide Crafting services that combine Resources
 * - 11.2: Verify player has required Resources before crafting
 * - 11.3: Deduct input Resources and provide crafted item on completion
 * - 11.4: Support crafting Tools that improve mining and resource-gathering
 * - 11.5: Support crafting Consumable_Items (food and potions) with temporary stat boosts
 * - 11.6: Support crafting Gift_Items with enhanced Gift_Preference ratings
 * - 11.7: Support cross-Resource crafting (recipes requiring resources from multiple Locations)
 * - 11.8: Tool items remain permanent upgrades, Consumable_Items provide temporary effects
 * 
 * Architecture: Core Systems Layer
 */

import { CraftingRecipe } from '../types';

/**
 * Result of a crafting attempt
 */
export interface CraftingResult {
  success: boolean;
  message: string;
  craftedItemId?: string;
  craftedQuantity?: number;
}

/**
 * Interface for checking inventory resources
 * This allows CraftingSystem to work with InventoryManager without tight coupling
 */
export interface IInventoryProvider {
  getItemCount(itemId: string): number;
  removeItem(itemId: string, quantity: number): boolean;
  addItem(itemId: string, quantity: number): void;
}

/**
 * Interface for checking NPC relationship levels
 * This allows CraftingSystem to work with RelationshipSystem without tight coupling
 */
export interface IRelationshipProvider {
  getLevel(npcId: string): number;
}

/**
 * CraftingSystem manages crafting recipes and validates/executes crafting operations
 * 
 * Responsibilities:
 * - Store and retrieve crafting recipes
 * - Validate player has required resources
 * - Check NPC relationship level meets recipe unlock requirements
 * - Deduct input resources and add output items via InventoryProvider
 */
export class CraftingSystem {
  private recipes: Map<string, CraftingRecipe> = new Map();
  private inventoryProvider: IInventoryProvider | null = null;
  private relationshipProvider: IRelationshipProvider | null = null;

  /**
   * Set the inventory provider for resource checking and modification
   * Must be called before craftItem() can function
   * 
   * @param provider - Implementation of IInventoryProvider (typically InventoryManager)
   */
  setInventoryProvider(provider: IInventoryProvider): void {
    this.inventoryProvider = provider;
  }

  /**
   * Set the relationship provider for NPC level checking
   * Must be called before craftItem() can function
   * 
   * @param provider - Implementation of IRelationshipProvider (typically RelationshipSystem)
   */
  setRelationshipProvider(provider: IRelationshipProvider): void {
    this.relationshipProvider = provider;
  }

  /**
   * Register a crafting recipe in the system
   * 
   * @param recipe - CraftingRecipe to register
   */
  addRecipe(recipe: CraftingRecipe): void {
    this.recipes.set(recipe.id, recipe);
    console.log(`[CraftingSystem] Registered recipe: ${recipe.name} (ID: ${recipe.id})`);
  }

  /**
   * Register multiple recipes at once
   * 
   * @param recipes - Array of CraftingRecipes to register
   */
  addRecipes(recipes: CraftingRecipe[]): void {
    recipes.forEach(recipe => this.addRecipe(recipe));
    console.log(`[CraftingSystem] Registered ${recipes.length} recipes`);
  }

  /**
   * Get a recipe by its ID
   * 
   * @param recipeId - Recipe ID to retrieve
   * @returns CraftingRecipe or undefined if not found
   */
  getRecipe(recipeId: string): CraftingRecipe | undefined {
    return this.recipes.get(recipeId);
  }

  /**
   * Get all recipes available from a specific Mentor NPC
   * 
   * @param mentorNPCId - ID of the Mentor NPC
   * @returns Array of recipes from that NPC
   */
  getRecipesByMentor(mentorNPCId: string): CraftingRecipe[] {
    return Array.from(this.recipes.values()).filter(
      recipe => recipe.mentorNPCId === mentorNPCId
    );
  }

  /**
   * Get recipes unlocked for a player based on their relationship with an NPC
   * Requirement 11.1, 11.2: Filter recipes by relationship level
   * 
   * @param mentorNPCId - ID of the Mentor NPC
   * @param relationshipLevel - Player's current relationship level with the NPC
   * @returns Array of unlocked recipes
   */
  getUnlockedRecipes(mentorNPCId: string, relationshipLevel: number): CraftingRecipe[] {
    return this.getRecipesByMentor(mentorNPCId).filter(
      recipe => recipe.unlocksAt.relationshipLevel <= relationshipLevel
    );
  }

  /**
   * Check if a player can craft a specific recipe
   * Validates both relationship level and resource availability
   * 
   * @param recipeId - Recipe ID to check
   * @returns Object with canCraft boolean and reason if false
   */
  canCraft(recipeId: string): { canCraft: boolean; reason?: string } {
    // Validate dependencies
    if (!this.inventoryProvider) {
      return { canCraft: false, reason: 'Inventory system not initialized' };
    }

    if (!this.relationshipProvider) {
      return { canCraft: false, reason: 'Relationship system not initialized' };
    }

    // Get recipe
    const recipe = this.recipes.get(recipeId);
    if (!recipe) {
      return { canCraft: false, reason: `Recipe ${recipeId} not found` };
    }

    // Check relationship level (Requirement 11.2)
    const npcLevel = this.relationshipProvider.getLevel(recipe.mentorNPCId);
    if (npcLevel < recipe.unlocksAt.relationshipLevel) {
      return {
        canCraft: false,
        reason: `Requires relationship level ${recipe.unlocksAt.relationshipLevel} with ${recipe.mentorNPCId} (current: ${npcLevel})`
      };
    }

    // Check all ingredients (Requirement 11.2)
    for (const ingredient of recipe.ingredients) {
      const available = this.inventoryProvider.getItemCount(ingredient.resourceId);
      if (available < ingredient.quantity) {
        return {
          canCraft: false,
          reason: `Insufficient ${ingredient.resourceId}: need ${ingredient.quantity}, have ${available}`
        };
      }
    }

    return { canCraft: true };
  }

  /**
   * Craft an item from a recipe
   * Requirement 11.1: Allow Mentor_NPCs to provide Crafting services
   * Requirement 11.2: Verify player has required Resources
   * Requirement 11.3: Deduct input Resources and provide crafted item
   * 
   * @param recipeId - ID of the recipe to craft
   * @returns CraftingResult with success status and details
   */
  craftItem(recipeId: string): CraftingResult {
    // Validate dependencies
    if (!this.inventoryProvider) {
      return {
        success: false,
        message: 'Crafting system not properly initialized: missing inventory provider'
      };
    }

    if (!this.relationshipProvider) {
      return {
        success: false,
        message: 'Crafting system not properly initialized: missing relationship provider'
      };
    }

    // Get recipe
    const recipe = this.recipes.get(recipeId);
    if (!recipe) {
      return {
        success: false,
        message: `Recipe ${recipeId} not found`
      };
    }

    // Check if crafting is possible
    const canCraftResult = this.canCraft(recipeId);
    if (!canCraftResult.canCraft) {
      return {
        success: false,
        message: canCraftResult.reason || 'Cannot craft this item'
      };
    }

    // Deduct ingredients (Requirement 11.3)
    for (const ingredient of recipe.ingredients) {
      const success = this.inventoryProvider.removeItem(
        ingredient.resourceId,
        ingredient.quantity
      );

      // This should never happen since we validated above, but safety check
      if (!success) {
        console.error(`[CraftingSystem] Failed to remove ${ingredient.resourceId} during crafting`);
        return {
          success: false,
          message: `Failed to deduct ingredient: ${ingredient.resourceId}`
        };
      }
    }

    // Add crafted item to inventory (Requirement 11.3)
    this.inventoryProvider.addItem(
      recipe.output.resourceId,
      recipe.output.quantity
    );

    console.log(
      `[CraftingSystem] Successfully crafted ${recipe.output.quantity}x ${recipe.name} ` +
      `(ID: ${recipe.output.resourceId})`
    );

    return {
      success: true,
      message: `Successfully crafted ${recipe.name}`,
      craftedItemId: recipe.output.resourceId,
      craftedQuantity: recipe.output.quantity
    };
  }

  /**
   * Get all registered recipes
   * Useful for debugging or admin panels
   * 
   * @returns Array of all recipes
   */
  getAllRecipes(): CraftingRecipe[] {
    return Array.from(this.recipes.values());
  }

  /**
   * Clear all recipes
   * Useful for testing or reloading recipe data
   */
  clearRecipes(): void {
    this.recipes.clear();
    console.log('[CraftingSystem] All recipes cleared');
  }

  /**
   * Get total number of registered recipes
   * 
   * @returns Count of recipes
   */
  getRecipeCount(): number {
    return this.recipes.size;
  }

  /**
   * Check if a recipe exists
   * 
   * @param recipeId - Recipe ID to check
   * @returns true if recipe exists
   */
  hasRecipe(recipeId: string): boolean {
    return this.recipes.has(recipeId);
  }
}
