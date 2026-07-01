/**
 * Consumable Recipes Tests
 * 
 * Validates consumable crafting recipe data structure and integrity
 */

import { describe, it, expect } from 'vitest';
import {
  CONSUMABLE_RECIPES,
  getConsumableRecipesByNPC,
  getFoodRecipes,
  getPotionRecipes,
  getSpecialRecipes,
  CONSUMABLE_EFFECTS
} from './consumableRecipes';

describe('Consumable Recipes', () => {
  describe('Recipe Count and Structure', () => {
    it('should have 13 total consumable recipes', () => {
      expect(CONSUMABLE_RECIPES).toHaveLength(13);
    });

    it('should have 6 food recipes', () => {
      const foodRecipes = getFoodRecipes();
      expect(foodRecipes).toHaveLength(6);
    });

    it('should have 5 potion recipes', () => {
      const potionRecipes = getPotionRecipes();
      expect(potionRecipes).toHaveLength(5);
    });

    it('should have 2 special recipes', () => {
      const specialRecipes = getSpecialRecipes();
      expect(specialRecipes).toHaveLength(2);
    });

    it('should have all required fields for each recipe', () => {
      CONSUMABLE_RECIPES.forEach(recipe => {
        expect(recipe).toHaveProperty('id');
        expect(recipe).toHaveProperty('name');
        expect(recipe).toHaveProperty('description');
        expect(recipe).toHaveProperty('mentorNPCId');
        expect(recipe).toHaveProperty('ingredients');
        expect(recipe).toHaveProperty('output');
        expect(recipe).toHaveProperty('unlocksAt');
        
        expect(recipe.ingredients.length).toBeGreaterThan(0);
        expect(recipe.output.quantity).toBeGreaterThan(0);
      });
    });
  });

  describe('Crafter Assignment', () => {
    it('should assign food recipes to Rosemary', () => {
      const rosemaryRecipes = getConsumableRecipesByNPC('npc_rosemary_herbalist');
      const rosemaryFood = rosemaryRecipes.filter(r => r.id.startsWith('food_'));
      
      // Rosemary crafts: Carrot Soup, Hearty Stew, Berry Tart, Truffle Risotto
      expect(rosemaryFood.length).toBeGreaterThanOrEqual(4);
    });

    it('should assign seafood recipes to Marina', () => {
      const marinaRecipes = getConsumableRecipesByNPC('npc_marina_fisher');
      
      // Marina crafts: Grilled Fish, Seafood Platter
      expect(marinaRecipes.length).toBe(2);
      marinaRecipes.forEach(recipe => {
        expect(recipe.id).toMatch(/food_(grilled_fish|seafood_platter)/);
      });
    });

    it('should assign potions to Finn and Rosemary', () => {
      const finnRecipes = getConsumableRecipesByNPC('npc_finn_brewer');
      const rosemaryRecipes = getConsumableRecipesByNPC('npc_rosemary_herbalist');
      
      const finnPotions = finnRecipes.filter(r => r.id.startsWith('potion_'));
      const rosemaryPotions = rosemaryRecipes.filter(r => r.id.startsWith('potion_'));
      
      // Between Finn and Rosemary, all 5 potions should be covered
      expect(finnPotions.length + rosemaryPotions.length).toBe(5);
    });

    it('should assign special recipes to high-level NPCs', () => {
      const specialRecipes = getSpecialRecipes();
      
      specialRecipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBeGreaterThanOrEqual(5);
      });
    });
  });

  describe('Recipe Progression', () => {
    it('should have recipes unlocking at level 0 (starter recipes)', () => {
      const starterRecipes = CONSUMABLE_RECIPES.filter(
        r => r.unlocksAt.relationshipLevel === 0
      );
      
      expect(starterRecipes.length).toBeGreaterThan(0);
    });

    it('should have recipe unlock levels range from 0-6', () => {
      CONSUMABLE_RECIPES.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBeGreaterThanOrEqual(0);
        expect(recipe.unlocksAt.relationshipLevel).toBeLessThanOrEqual(6);
      });
    });

    it('should have special recipes require high relationship levels', () => {
      const specialRecipes = getSpecialRecipes();
      
      specialRecipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBeGreaterThanOrEqual(5);
      });
    });
  });

  describe('Ingredient Complexity', () => {
    it('should have starter recipes with simpler ingredients', () => {
      const starterRecipes = CONSUMABLE_RECIPES.filter(
        r => r.unlocksAt.relationshipLevel === 0
      );
      
      starterRecipes.forEach(recipe => {
        // Starter recipes should have 2-3 ingredients
        expect(recipe.ingredients.length).toBeLessThanOrEqual(3);
      });
    });

    it('should have special recipes with more rare ingredients', () => {
      const specialRecipes = getSpecialRecipes();
      
      specialRecipes.forEach(recipe => {
        // Special recipes should have 4+ ingredients
        expect(recipe.ingredients.length).toBeGreaterThanOrEqual(4);
        
        // Should include rare resources
        const hasRareIngredient = recipe.ingredients.some(ing => 
          ing.resourceId.includes('legendary') ||
          ing.resourceId.includes('ancient') ||
          ing.resourceId.includes('perfect') ||
          ing.resourceId.includes('ruby') ||
          ing.resourceId.includes('emerald')
        );
        
        expect(hasRareIngredient).toBe(true);
      });
    });
  });

  describe('Output Consistency', () => {
    it('should produce exactly 1 consumable per recipe', () => {
      CONSUMABLE_RECIPES.forEach(recipe => {
        expect(recipe.output.quantity).toBe(1);
      });
    });

    it('should have unique consumable output IDs', () => {
      const outputIds = CONSUMABLE_RECIPES.map(r => r.output.resourceId);
      const uniqueIds = new Set(outputIds);
      
      expect(uniqueIds.size).toBe(outputIds.length);
    });

    it('should have consumable prefix in output IDs', () => {
      CONSUMABLE_RECIPES.forEach(recipe => {
        expect(recipe.output.resourceId).toMatch(/^consumable_/);
      });
    });
  });

  describe('Consumable Effects', () => {
    it('should have effect data for all consumables', () => {
      CONSUMABLE_RECIPES.forEach(recipe => {
        expect(CONSUMABLE_EFFECTS).toHaveProperty(recipe.output.resourceId);
      });
    });

    it('should have duration between 3-5 sessions', () => {
      Object.values(CONSUMABLE_EFFECTS).forEach(effect => {
        expect(effect.duration).toBeGreaterThanOrEqual(3);
        expect(effect.duration).toBeLessThanOrEqual(5);
      });
    });

    it('should have positive stat amounts', () => {
      Object.values(CONSUMABLE_EFFECTS).forEach(effect => {
        expect(effect.amount).toBeGreaterThan(0);
      });
    });

    it('should have valid stat types', () => {
      const validStats = ['stamina', 'strength', 'perception', 'dexterity', 'luck', 'all'];
      
      Object.values(CONSUMABLE_EFFECTS).forEach(effect => {
        expect(validStats).toContain(effect.stat);
      });
    });

    it('should have special recipes with higher stat boosts', () => {
      const specialOutputs = getSpecialRecipes().map(r => r.output.resourceId);
      
      specialOutputs.forEach(outputId => {
        const effect = CONSUMABLE_EFFECTS[outputId];
        // Special recipes should have 10+ boost or affect all stats
        expect(effect.amount >= 10 || effect.stat === 'all').toBe(true);
      });
    });

    it('should have Master\'s Elixir boost all stats', () => {
      const mastersElixir = CONSUMABLE_EFFECTS['consumable_masters_elixir'];
      
      expect(mastersElixir.stat).toBe('all');
      expect(mastersElixir.amount).toBe(5);
      expect(mastersElixir.duration).toBe(5);
    });

    it('should have Fortune\'s Favor provide maximum luck boost', () => {
      const fortunesFavor = CONSUMABLE_EFFECTS['consumable_fortunes_favor'];
      
      expect(fortunesFavor.stat).toBe('luck');
      expect(fortunesFavor.amount).toBe(15);
      expect(fortunesFavor.duration).toBe(5);
    });
  });

  describe('Recipe Names and Descriptions', () => {
    it('should have unique recipe IDs', () => {
      const ids = CONSUMABLE_RECIPES.map(r => r.id);
      const uniqueIds = new Set(ids);
      
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have descriptive names', () => {
      CONSUMABLE_RECIPES.forEach(recipe => {
        expect(recipe.name.length).toBeGreaterThan(0);
        expect(recipe.name).not.toBe(recipe.id);
      });
    });

    it('should have descriptions mentioning stat boosts and duration', () => {
      CONSUMABLE_RECIPES.forEach(recipe => {
        expect(recipe.description.length).toBeGreaterThan(20);
        // Should mention either a stat or "stat" in general
        const mentionsStats = /stamina|strength|perception|dexterity|luck|stat|abilities/i.test(recipe.description);
        expect(mentionsStats).toBe(true);
        
        // Should mention session duration
        const mentionsDuration = /session/i.test(recipe.description);
        expect(mentionsDuration).toBe(true);
      });
    });
  });

  describe('Helper Functions', () => {
    it('should filter recipes by NPC correctly', () => {
      const rosemaryRecipes = getConsumableRecipesByNPC('npc_rosemary_herbalist');
      
      rosemaryRecipes.forEach(recipe => {
        expect(recipe.mentorNPCId).toBe('npc_rosemary_herbalist');
      });
    });

    it('should return empty array for unknown NPC', () => {
      const unknownRecipes = getConsumableRecipesByNPC('npc_unknown');
      expect(unknownRecipes).toHaveLength(0);
    });

    it('should correctly categorize food recipes', () => {
      const foodRecipes = getFoodRecipes();
      
      foodRecipes.forEach(recipe => {
        expect(recipe.id).toMatch(/^food_/);
      });
    });

    it('should correctly categorize potion recipes', () => {
      const potionRecipes = getPotionRecipes();
      
      potionRecipes.forEach(recipe => {
        expect(recipe.id).toMatch(/^potion_/);
      });
    });

    it('should correctly categorize special recipes', () => {
      const specialRecipes = getSpecialRecipes();
      
      specialRecipes.forEach(recipe => {
        expect(recipe.id).toMatch(/^special_/);
      });
    });
  });
});
