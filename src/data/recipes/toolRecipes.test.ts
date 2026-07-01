/**
 * Unit tests for Tool Crafting Recipes
 * 
 * Validates:
 * - All 24 tool recipes are present (6 locations × 4 tiers)
 * - Recipe structure matches CraftingRecipe interface
 * - Unlock levels match tier requirements
 * - Resource costs match specifications
 * - Stat bonuses match tier requirements
 */

import { describe, it, expect } from 'vitest';
import { TOOL_RECIPES, getToolRecipesByTier, getToolRecipesByLocation, getToolRecipe } from './toolRecipes';

describe('Tool Recipes', () => {
  describe('Recipe Count', () => {
    it('should have exactly 24 tool recipes', () => {
      expect(TOOL_RECIPES).toHaveLength(24);
    });

    it('should have 6 recipes per tier', () => {
      for (let tier = 1; tier <= 4; tier++) {
        const recipes = getToolRecipesByTier(tier);
        expect(recipes).toHaveLength(6);
      }
    });

    it('should have 4 recipes per location', () => {
      const locations = ['mine', 'garden', 'fishing_dock', 'library', 'forest', 'studio'];
      locations.forEach(location => {
        const recipes = getToolRecipesByLocation(location);
        expect(recipes).toHaveLength(4);
      });
    });
  });

  describe('Recipe Structure', () => {
    it('should have valid recipe IDs', () => {
      TOOL_RECIPES.forEach(recipe => {
        expect(recipe.id).toBeTruthy();
        expect(recipe.id).toMatch(/^tool_/);
      });
    });

    it('should have valid names and descriptions', () => {
      TOOL_RECIPES.forEach(recipe => {
        expect(recipe.name).toBeTruthy();
        expect(recipe.description).toBeTruthy();
        expect(recipe.description.length).toBeGreaterThan(10);
      });
    });

    it('should all be crafted by Bjorn (Blacksmith)', () => {
      TOOL_RECIPES.forEach(recipe => {
        expect(recipe.mentorNPCId).toBe('npc_bjorn_blacksmith');
      });
    });

    it('should have valid ingredient structures', () => {
      TOOL_RECIPES.forEach(recipe => {
        expect(recipe.ingredients).toBeTruthy();
        expect(recipe.ingredients.length).toBeGreaterThan(0);
        recipe.ingredients.forEach(ingredient => {
          expect(ingredient.resourceId).toBeTruthy();
          expect(ingredient.quantity).toBeGreaterThan(0);
        });
      });
    });

    it('should have valid output structures', () => {
      TOOL_RECIPES.forEach(recipe => {
        expect(recipe.output).toBeTruthy();
        expect(recipe.output.resourceId).toBeTruthy();
        expect(recipe.output.quantity).toBe(1); // All tools output 1 item
      });
    });

    it('should have valid unlock levels', () => {
      TOOL_RECIPES.forEach(recipe => {
        expect(recipe.unlocksAt).toBeTruthy();
        expect(recipe.unlocksAt.relationshipLevel).toBeGreaterThanOrEqual(0);
        expect(recipe.unlocksAt.relationshipLevel).toBeLessThanOrEqual(6);
      });
    });
  });

  describe('Tier 1 - Copper Tools', () => {
    const tier1Recipes = getToolRecipesByTier(1);

    it('should unlock at level 0', () => {
      tier1Recipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBe(0);
      });
    });

    it('should cost 2 copper ore', () => {
      tier1Recipes.forEach(recipe => {
        expect(recipe.ingredients).toHaveLength(1);
        expect(recipe.ingredients[0].resourceId).toBe('ore_copper');
        expect(recipe.ingredients[0].quantity).toBe(2);
      });
    });

    it('should have names starting with "Copper"', () => {
      tier1Recipes.forEach(recipe => {
        expect(recipe.name).toMatch(/^Copper /);
      });
    });

    it('should mention +5 stat bonus in description', () => {
      tier1Recipes.forEach(recipe => {
        expect(recipe.description).toMatch(/\+5/);
      });
    });
  });

  describe('Tier 2 - Iron Tools', () => {
    const tier2Recipes = getToolRecipesByTier(2);

    it('should unlock at level 2', () => {
      tier2Recipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBe(2);
      });
    });

    it('should cost 5 iron ore + 3 coal', () => {
      tier2Recipes.forEach(recipe => {
        expect(recipe.ingredients).toHaveLength(2);
        
        const ironIngredient = recipe.ingredients.find(i => i.resourceId === 'ore_iron');
        const coalIngredient = recipe.ingredients.find(i => i.resourceId === 'ore_coal');
        
        expect(ironIngredient).toBeTruthy();
        expect(ironIngredient?.quantity).toBe(5);
        
        expect(coalIngredient).toBeTruthy();
        expect(coalIngredient?.quantity).toBe(3);
      });
    });

    it('should have names starting with "Iron"', () => {
      tier2Recipes.forEach(recipe => {
        expect(recipe.name).toMatch(/^Iron /);
      });
    });

    it('should mention +10 stat bonus in description', () => {
      tier2Recipes.forEach(recipe => {
        expect(recipe.description).toMatch(/\+10/);
      });
    });
  });

  describe('Tier 3 - Silver Tools', () => {
    const tier3Recipes = getToolRecipesByTier(3);

    it('should unlock at level 4', () => {
      tier3Recipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBe(4);
      });
    });

    it('should cost 8 silver ore + 5 iron ore + 2 gems', () => {
      tier3Recipes.forEach(recipe => {
        expect(recipe.ingredients).toHaveLength(3);
        
        const silverIngredient = recipe.ingredients.find(i => i.resourceId === 'ore_silver');
        const ironIngredient = recipe.ingredients.find(i => i.resourceId === 'ore_iron');
        const gemIngredient = recipe.ingredients.find(i => i.resourceId === 'gem_any');
        
        expect(silverIngredient).toBeTruthy();
        expect(silverIngredient?.quantity).toBe(8);
        
        expect(ironIngredient).toBeTruthy();
        expect(ironIngredient?.quantity).toBe(5);
        
        expect(gemIngredient).toBeTruthy();
        expect(gemIngredient?.quantity).toBe(2);
      });
    });

    it('should have names starting with "Silver"', () => {
      tier3Recipes.forEach(recipe => {
        expect(recipe.name).toMatch(/^Silver /);
      });
    });

    it('should mention +15 stat bonus in description', () => {
      tier3Recipes.forEach(recipe => {
        expect(recipe.description).toMatch(/\+15/);
      });
    });
  });

  describe('Tier 4 - Gold Tools', () => {
    const tier4Recipes = getToolRecipesByTier(4);

    it('should unlock at level 6', () => {
      tier4Recipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBe(6);
      });
    });

    it('should cost 10 gold ore + 8 silver ore + 5 gems + 1 perfect pearl', () => {
      tier4Recipes.forEach(recipe => {
        expect(recipe.ingredients).toHaveLength(4);
        
        const goldIngredient = recipe.ingredients.find(i => i.resourceId === 'ore_gold');
        const silverIngredient = recipe.ingredients.find(i => i.resourceId === 'ore_silver');
        const gemIngredient = recipe.ingredients.find(i => i.resourceId === 'gem_any');
        const pearlIngredient = recipe.ingredients.find(i => i.resourceId === 'pearl_perfect');
        
        expect(goldIngredient).toBeTruthy();
        expect(goldIngredient?.quantity).toBe(10);
        
        expect(silverIngredient).toBeTruthy();
        expect(silverIngredient?.quantity).toBe(8);
        
        expect(gemIngredient).toBeTruthy();
        expect(gemIngredient?.quantity).toBe(5);
        
        expect(pearlIngredient).toBeTruthy();
        expect(pearlIngredient?.quantity).toBe(1);
      });
    });

    it('should have names starting with "Gold"', () => {
      tier4Recipes.forEach(recipe => {
        expect(recipe.name).toMatch(/^Gold /);
      });
    });

    it('should mention +20 stat bonus in description', () => {
      tier4Recipes.forEach(recipe => {
        expect(recipe.description).toMatch(/\+20/);
      });
    });
  });

  describe('Location Coverage', () => {
    it('should have pickaxe tools for Mine', () => {
      const mineRecipes = getToolRecipesByLocation('mine');
      expect(mineRecipes).toHaveLength(4);
      mineRecipes.forEach(recipe => {
        expect(recipe.name).toContain('Pickaxe');
      });
    });

    it('should have hoe tools for Garden', () => {
      const gardenRecipes = getToolRecipesByLocation('garden');
      expect(gardenRecipes).toHaveLength(4);
      gardenRecipes.forEach(recipe => {
        expect(recipe.name).toContain('Hoe');
      });
    });

    it('should have fishing rod tools for Fishing Dock', () => {
      const fishingRecipes = getToolRecipesByLocation('fishing_dock');
      expect(fishingRecipes).toHaveLength(4);
      fishingRecipes.forEach(recipe => {
        expect(recipe.name).toContain('Fishing Rod');
      });
    });

    it('should have reading glass tools for Library', () => {
      const libraryRecipes = getToolRecipesByLocation('library');
      expect(libraryRecipes).toHaveLength(4);
      libraryRecipes.forEach(recipe => {
        expect(recipe.name).toContain('Reading Glass');
      });
    });

    it('should have foraging basket tools for Forest', () => {
      const forestRecipes = getToolRecipesByLocation('forest');
      expect(forestRecipes).toHaveLength(4);
      forestRecipes.forEach(recipe => {
        expect(recipe.name).toContain('Foraging Basket');
      });
    });

    it('should have brush set tools for Studio', () => {
      const studioRecipes = getToolRecipesByLocation('studio');
      expect(studioRecipes).toHaveLength(4);
      studioRecipes.forEach(recipe => {
        expect(recipe.name).toContain('Brush Set');
      });
    });
  });

  describe('Helper Functions', () => {
    it('getToolRecipe should return correct recipe for tier and location', () => {
      const recipe = getToolRecipe('mine', 1);
      expect(recipe).toBeTruthy();
      expect(recipe?.id).toBe('tool_copper_pickaxe');
      expect(recipe?.name).toBe('Copper Pickaxe');
    });

    it('getToolRecipe should return undefined for invalid tier', () => {
      const recipe = getToolRecipe('mine', 5);
      expect(recipe).toBeUndefined();
    });

    it('getToolRecipe should return undefined for invalid location', () => {
      const recipe = getToolRecipe('invalid_location', 1);
      expect(recipe).toBeUndefined();
    });

    it('getToolRecipesByTier should return empty array for invalid tier', () => {
      const recipes = getToolRecipesByTier(0);
      expect(recipes).toEqual([]);
    });

    it('getToolRecipesByLocation should return empty array for invalid location', () => {
      const recipes = getToolRecipesByLocation('invalid');
      expect(recipes).toEqual([]);
    });
  });

  describe('Data Consistency', () => {
    it('should have unique recipe IDs', () => {
      const ids = TOOL_RECIPES.map(r => r.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have unique recipe names', () => {
      const names = TOOL_RECIPES.map(r => r.name);
      const uniqueNames = new Set(names);
      expect(uniqueNames.size).toBe(names.length);
    });

    it('should have matching output resourceId and recipe ID', () => {
      TOOL_RECIPES.forEach(recipe => {
        expect(recipe.output.resourceId).toBe(recipe.id);
      });
    });
  });
});
