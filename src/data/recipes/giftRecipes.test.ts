/**
 * Gift Recipes Tests
 * 
 * Validates gift crafting recipe data structure and integrity
 * Requirements: 11.6
 */

import { describe, it, expect } from 'vitest';
import {
  GIFT_RECIPES,
  GIFT_NPC_MAPPINGS,
  getGiftRecipesByNPC,
  getBasicGiftRecipes,
  getSpecialGiftRecipes,
  getLegendaryGiftRecipes,
  getGiftsLovedByNPC,
  getGiftPointsForNPC,
  getGiftRecipesByTier,
} from './giftRecipes';

describe('Gift Recipes', () => {
  describe('Recipe Count and Structure', () => {
    it('should have 15 total gift recipes', () => {
      expect(GIFT_RECIPES).toHaveLength(15);
    });

    it('should have 6 basic (Tier 1) gift recipes', () => {
      const basicRecipes = getBasicGiftRecipes();
      expect(basicRecipes).toHaveLength(6);
    });

    it('should have 5 special (Tier 2) gift recipes', () => {
      const specialRecipes = getSpecialGiftRecipes();
      expect(specialRecipes).toHaveLength(5);
    });

    it('should have 4 legendary (Tier 3) gift recipes', () => {
      const legendaryRecipes = getLegendaryGiftRecipes();
      expect(legendaryRecipes).toHaveLength(4);
    });

    it('should have all required fields for each recipe', () => {
      GIFT_RECIPES.forEach(recipe => {
        expect(recipe).toHaveProperty('id');
        expect(recipe).toHaveProperty('name');
        expect(recipe).toHaveProperty('description');
        expect(recipe).toHaveProperty('mentorNPCId');
        expect(recipe).toHaveProperty('ingredients');
        expect(recipe).toHaveProperty('output');
        expect(recipe).toHaveProperty('unlocksAt');

        expect(recipe.ingredients.length).toBeGreaterThan(0);
        expect(recipe.output.quantity).toBe(1);
      });
    });
  });

  describe('Crafter Assignment', () => {
    it('should assign book/lore gifts to Aldous (Librarian)', () => {
      const aldousRecipes = getGiftRecipesByNPC('npc_aldous_librarian');
      expect(aldousRecipes.length).toBeGreaterThanOrEqual(3);

      // Should include book-themed gifts
      const hasBookGift = aldousRecipes.some(r =>
        r.id.includes('book') || r.id.includes('poetry') || r.id.includes('archaeologist')
      );
      expect(hasBookGift).toBe(true);
    });

    it('should assign art gifts to Celeste (Artist)', () => {
      const celesteRecipes = getGiftRecipesByNPC('npc_celeste_artist');
      expect(celesteRecipes.length).toBeGreaterThanOrEqual(4);

      // Should include art-themed gifts
      const hasArtGift = celesteRecipes.some(r =>
        r.id.includes('bracelet') || r.id.includes('candle') || r.id.includes('gemstone') ||
        r.id.includes('artifact_replica') || r.id.includes('photography')
      );
      expect(hasArtGift).toBe(true);
    });

    it('should assign food/exotic gifts to Marina (Fisher)', () => {
      const marinaRecipes = getGiftRecipesByNPC('npc_marina_fisher');
      expect(marinaRecipes.length).toBeGreaterThanOrEqual(2);

      // Should include food-themed gifts
      const hasFoodGift = marinaRecipes.some(r =>
        r.id.includes('cheese') || r.id.includes('spice')
      );
      expect(hasFoodGift).toBe(true);
    });

    it('should assign the Master Crafted Tool gift to Bjorn (Blacksmith)', () => {
      const bjornRecipes = getGiftRecipesByNPC('npc_bjorn_blacksmith');
      expect(bjornRecipes.length).toBeGreaterThanOrEqual(1);

      const hasMasterTool = bjornRecipes.some(r => r.id.includes('master_crafted_tool'));
      expect(hasMasterTool).toBe(true);
    });

    it('should assign Nature\'s Masterpiece to Finn (Ranger)', () => {
      const finnRecipes = getGiftRecipesByNPC('npc_finn_ranger');
      expect(finnRecipes.length).toBeGreaterThanOrEqual(1);

      const hasNatureGift = finnRecipes.some(r => r.id.includes('natures_masterpiece'));
      expect(hasNatureGift).toBe(true);
    });
  });

  describe('Tier Progression', () => {
    it('should have Tier 1 gifts unlock at relationship level 1', () => {
      const basicRecipes = getBasicGiftRecipes();
      basicRecipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBe(1);
      });
    });

    it('should have Tier 2 gifts unlock at relationship level 3', () => {
      const specialRecipes = getSpecialGiftRecipes();
      specialRecipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBe(3);
      });
    });

    it('should have Tier 3 gifts unlock at relationship level 5', () => {
      const legendaryRecipes = getLegendaryGiftRecipes();
      legendaryRecipes.forEach(recipe => {
        expect(recipe.unlocksAt.relationshipLevel).toBe(5);
      });
    });

    it('should have increasing ingredient complexity by tier', () => {
      const tier1Avg = getBasicGiftRecipes().reduce((sum, r) => sum + r.ingredients.length, 0) / 6;
      const tier2Avg = getSpecialGiftRecipes().reduce((sum, r) => sum + r.ingredients.length, 0) / 5;
      const tier3Avg = getLegendaryGiftRecipes().reduce((sum, r) => sum + r.ingredients.length, 0) / 4;

      expect(tier2Avg).toBeGreaterThanOrEqual(tier1Avg);
      expect(tier3Avg).toBeGreaterThanOrEqual(tier2Avg);
    });
  });

  describe('NPC Love Mappings', () => {
    it('should have a mapping for every gift recipe', () => {
      GIFT_RECIPES.forEach(recipe => {
        expect(GIFT_NPC_MAPPINGS).toHaveProperty(recipe.output.resourceId);
      });
    });

    it('should have Tier 1 gifts worth 20 relationship points', () => {
      const tier1Gifts = Object.entries(GIFT_NPC_MAPPINGS).filter(([_, m]) => m.tier === 1);
      tier1Gifts.forEach(([_, mapping]) => {
        expect(mapping.relationshipPoints).toBe(20);
      });
    });

    it('should have Tier 2 gifts worth 30 relationship points', () => {
      const tier2Gifts = Object.entries(GIFT_NPC_MAPPINGS).filter(([_, m]) => m.tier === 2);
      tier2Gifts.forEach(([_, mapping]) => {
        expect(mapping.relationshipPoints).toBe(30);
      });
    });

    it('should have Tier 3 gifts worth 50 relationship points', () => {
      const tier3Gifts = Object.entries(GIFT_NPC_MAPPINGS).filter(([_, m]) => m.tier === 3);
      tier3Gifts.forEach(([_, mapping]) => {
        expect(mapping.relationshipPoints).toBe(50);
      });
    });

    it('should have Friendship Bracelet loved by all Romance NPCs', () => {
      const mapping = GIFT_NPC_MAPPINGS['gift_friendship_bracelet'];
      expect(mapping.lovedBy).toContain('npc_alex_archaeologist');
      expect(mapping.lovedBy).toContain('npc_casey_writer');
      expect(mapping.lovedBy).toContain('npc_river_photographer');
      expect(mapping.lovedBy).toContain('npc_morgan_merchant');
    });

    it('should have each Romance NPC with a dedicated Tier 3 gift', () => {
      const tier3Gifts = Object.entries(GIFT_NPC_MAPPINGS).filter(([_, m]) => m.tier === 3);

      const allLovedBy = tier3Gifts.flatMap(([_, m]) => m.lovedBy);
      expect(allLovedBy).toContain('npc_alex_archaeologist');
      expect(allLovedBy).toContain('npc_casey_writer');
      expect(allLovedBy).toContain('npc_river_photographer');
      expect(allLovedBy).toContain('npc_morgan_merchant');
    });

    it('should have at least one loved-by NPC for each gift', () => {
      Object.entries(GIFT_NPC_MAPPINGS).forEach(([giftId, mapping]) => {
        expect(mapping.lovedBy.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Helper Functions', () => {
    it('should get gifts loved by a specific NPC', () => {
      const alexGifts = getGiftsLovedByNPC('npc_alex_archaeologist');
      expect(alexGifts.length).toBeGreaterThan(0);
      expect(alexGifts).toContain('gift_friendship_bracelet');
      expect(alexGifts).toContain('gift_ancient_artifact_replica');
      expect(alexGifts).toContain('gift_archaeologists_dream');
    });

    it('should return correct points for loved gift', () => {
      const points = getGiftPointsForNPC('gift_friendship_bracelet', 'npc_alex_archaeologist');
      expect(points).toBe(20);
    });

    it('should return 0 points for non-loved gift', () => {
      const points = getGiftPointsForNPC('gift_artisan_cheese', 'npc_alex_archaeologist');
      expect(points).toBe(0);
    });

    it('should return 0 for unknown gift ID', () => {
      const points = getGiftPointsForNPC('gift_nonexistent', 'npc_alex_archaeologist');
      expect(points).toBe(0);
    });

    it('should filter recipes by NPC correctly', () => {
      const celesteRecipes = getGiftRecipesByNPC('npc_celeste_artist');
      celesteRecipes.forEach(recipe => {
        expect(recipe.mentorNPCId).toBe('npc_celeste_artist');
      });
    });

    it('should return empty array for unknown NPC', () => {
      const unknownRecipes = getGiftRecipesByNPC('npc_unknown');
      expect(unknownRecipes).toHaveLength(0);
    });

    it('should get recipes by tier correctly', () => {
      expect(getGiftRecipesByTier(1)).toHaveLength(6);
      expect(getGiftRecipesByTier(2)).toHaveLength(5);
      expect(getGiftRecipesByTier(3)).toHaveLength(4);
    });

    it('should return empty array for invalid tier', () => {
      expect(getGiftRecipesByTier(0)).toHaveLength(0);
      expect(getGiftRecipesByTier(4)).toHaveLength(0);
    });
  });

  describe('Output Consistency', () => {
    it('should produce exactly 1 gift per recipe', () => {
      GIFT_RECIPES.forEach(recipe => {
        expect(recipe.output.quantity).toBe(1);
      });
    });

    it('should have unique gift output IDs', () => {
      const outputIds = GIFT_RECIPES.map(r => r.output.resourceId);
      const uniqueIds = new Set(outputIds);
      expect(uniqueIds.size).toBe(outputIds.length);
    });

    it('should have gift_ prefix in output IDs', () => {
      GIFT_RECIPES.forEach(recipe => {
        expect(recipe.output.resourceId).toMatch(/^gift_/);
      });
    });

    it('should have unique recipe IDs', () => {
      const ids = GIFT_RECIPES.map(r => r.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('Recipe Names and Descriptions', () => {
    it('should have descriptive names', () => {
      GIFT_RECIPES.forEach(recipe => {
        expect(recipe.name.length).toBeGreaterThan(0);
        expect(recipe.name).not.toBe(recipe.id);
      });
    });

    it('should have descriptions mentioning relationship points', () => {
      GIFT_RECIPES.forEach(recipe => {
        expect(recipe.description.length).toBeGreaterThan(20);
        const mentionsRelationship = /relationship points|loved/i.test(recipe.description);
        expect(mentionsRelationship).toBe(true);
      });
    });

    it('should have Tier 3 descriptions mentioning Partner milestone', () => {
      const legendaryRecipes = getLegendaryGiftRecipes();
      legendaryRecipes.forEach(recipe => {
        const mentionsMilestone = /partner milestone/i.test(recipe.description);
        expect(mentionsMilestone).toBe(true);
      });
    });
  });
});
