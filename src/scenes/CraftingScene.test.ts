/**
 * CraftingScene Unit Tests
 *
 * Tests the CraftingScene overlay logic:
 * - Recipe loading and filtering by NPC relationship level
 * - Resource requirement display accuracy
 * - Craft button invokes CraftingSystem.craftItem()
 * - Inventory update after successful craft
 *
 * Requirements validated: 11.1, 11.2, 11.3
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { CraftingSystem, IInventoryProvider, IRelationshipProvider } from '../systems/CraftingSystem';
import { CraftingRecipe } from '../types';

// Since CraftingScene is a Phaser scene and can't be instantiated without the engine,
// we test the core logic through the CraftingSystem integration that the scene relies on.

describe('CraftingScene Logic', () => {
  let craftingSystem: CraftingSystem;
  let inventoryProvider: IInventoryProvider;
  let relationshipProvider: IRelationshipProvider;

  const mockRecipes: CraftingRecipe[] = [
    {
      id: 'tool_copper_pickaxe',
      name: 'Copper Pickaxe',
      description: 'A basic pickaxe for mining.',
      mentorNPCId: 'bjorn',
      ingredients: [
        { resourceId: 'copper_ore', quantity: 5 },
        { resourceId: 'wood', quantity: 3 },
      ],
      output: { resourceId: 'copper_pickaxe', quantity: 1 },
      unlocksAt: { relationshipLevel: 0 },
    },
    {
      id: 'tool_iron_pickaxe',
      name: 'Iron Pickaxe',
      description: 'A stronger pickaxe for deeper mining.',
      mentorNPCId: 'bjorn',
      ingredients: [
        { resourceId: 'iron_ore', quantity: 10 },
        { resourceId: 'coal', quantity: 5 },
      ],
      output: { resourceId: 'iron_pickaxe', quantity: 1 },
      unlocksAt: { relationshipLevel: 2 },
    },
    {
      id: 'food_herbal_soup',
      name: 'Herbal Soup',
      description: 'Restores stamina temporarily.',
      mentorNPCId: 'rosemary',
      ingredients: [
        { resourceId: 'herbs', quantity: 3 },
        { resourceId: 'water', quantity: 1 },
      ],
      output: { resourceId: 'herbal_soup', quantity: 1 },
      unlocksAt: { relationshipLevel: 1 },
    },
    {
      id: 'tool_gold_pickaxe',
      name: 'Gold Pickaxe',
      description: 'The finest pickaxe available.',
      mentorNPCId: 'bjorn',
      ingredients: [
        { resourceId: 'gold_ore', quantity: 20 },
        { resourceId: 'gems', quantity: 10 },
      ],
      output: { resourceId: 'gold_pickaxe', quantity: 1 },
      unlocksAt: { relationshipLevel: 5 },
    },
  ];

  beforeEach(() => {
    craftingSystem = new CraftingSystem();

    // Mock inventory
    const inventory = new Map<string, number>();
    inventory.set('copper_ore', 10);
    inventory.set('wood', 5);
    inventory.set('iron_ore', 3); // Not enough for iron pickaxe

    inventoryProvider = {
      getItemCount: (itemId: string) => inventory.get(itemId) || 0,
      removeItem: (itemId: string, quantity: number) => {
        const current = inventory.get(itemId) || 0;
        if (current < quantity) return false;
        inventory.set(itemId, current - quantity);
        return true;
      },
      addItem: (itemId: string, quantity: number) => {
        const current = inventory.get(itemId) || 0;
        inventory.set(itemId, current + quantity);
      },
    };

    // Mock relationship provider
    relationshipProvider = {
      getLevel: (_npcId: string) => 3, // Default level 3 for all NPCs
    };

    craftingSystem.setInventoryProvider(inventoryProvider);
    craftingSystem.setRelationshipProvider(relationshipProvider);
    craftingSystem.addRecipes(mockRecipes);
  });

  describe('Recipe Loading and Filtering by Relationship Level', () => {
    it('should load recipes for a specific NPC', () => {
      const bjornRecipes = craftingSystem.getRecipesByMentor('bjorn');
      expect(bjornRecipes).toHaveLength(3);
      expect(bjornRecipes.every(r => r.mentorNPCId === 'bjorn')).toBe(true);
    });

    it('should filter recipes by unlock level - level 0 sees only level 0 recipes', () => {
      const unlocked = craftingSystem.getUnlockedRecipes('bjorn', 0);
      expect(unlocked).toHaveLength(1);
      expect(unlocked[0]!.id).toBe('tool_copper_pickaxe');
    });

    it('should filter recipes by unlock level - level 2 sees levels 0 and 2', () => {
      const unlocked = craftingSystem.getUnlockedRecipes('bjorn', 2);
      expect(unlocked).toHaveLength(2);
      expect(unlocked.map(r => r.id)).toContain('tool_copper_pickaxe');
      expect(unlocked.map(r => r.id)).toContain('tool_iron_pickaxe');
    });

    it('should filter recipes by unlock level - level 5 sees all bjorn recipes', () => {
      const unlocked = craftingSystem.getUnlockedRecipes('bjorn', 5);
      expect(unlocked).toHaveLength(3);
    });

    it('should not show recipes from other NPCs', () => {
      const unlocked = craftingSystem.getUnlockedRecipes('bjorn', 6);
      expect(unlocked.every(r => r.mentorNPCId === 'bjorn')).toBe(true);
      expect(unlocked.find(r => r.id === 'food_herbal_soup')).toBeUndefined();
    });
  });

  describe('Resource Requirements Verification (Requirement 11.2)', () => {
    it('should report canCraft true when player has all resources', () => {
      const result = craftingSystem.canCraft('tool_copper_pickaxe');
      expect(result.canCraft).toBe(true);
    });

    it('should report canCraft false when player lacks resources', () => {
      const result = craftingSystem.canCraft('tool_iron_pickaxe');
      expect(result.canCraft).toBe(false);
      expect(result.reason).toContain('Insufficient');
    });

    it('should report canCraft false when relationship level too low', () => {
      // Override relationship provider to return level 0
      craftingSystem.setRelationshipProvider({ getLevel: () => 0 });
      const result = craftingSystem.canCraft('tool_iron_pickaxe');
      expect(result.canCraft).toBe(false);
      expect(result.reason).toContain('relationship level');
    });
  });

  describe('Craft Execution (Requirements 11.1, 11.3)', () => {
    it('should successfully craft when player has required resources', () => {
      const result = craftingSystem.craftItem('tool_copper_pickaxe');
      expect(result.success).toBe(true);
      expect(result.craftedItemId).toBe('copper_pickaxe');
      expect(result.craftedQuantity).toBe(1);
    });

    it('should deduct ingredients from inventory on craft', () => {
      craftingSystem.craftItem('tool_copper_pickaxe');
      // copper_ore was 10, used 5 -> 5 remaining
      expect(inventoryProvider.getItemCount('copper_ore')).toBe(5);
      // wood was 5, used 3 -> 2 remaining
      expect(inventoryProvider.getItemCount('wood')).toBe(2);
    });

    it('should add crafted item to inventory on craft', () => {
      craftingSystem.craftItem('tool_copper_pickaxe');
      expect(inventoryProvider.getItemCount('copper_pickaxe')).toBe(1);
    });

    it('should fail to craft when resources are insufficient', () => {
      const result = craftingSystem.craftItem('tool_iron_pickaxe');
      expect(result.success).toBe(false);
      expect(result.message).toContain('Insufficient');
    });

    it('should not deduct resources on failed craft', () => {
      const ironBefore = inventoryProvider.getItemCount('iron_ore');
      craftingSystem.craftItem('tool_iron_pickaxe');
      expect(inventoryProvider.getItemCount('iron_ore')).toBe(ironBefore);
    });

    it('should allow crafting the same recipe multiple times', () => {
      // First craft
      const result1 = craftingSystem.craftItem('tool_copper_pickaxe');
      expect(result1.success).toBe(true);
      // copper_ore: 10 - 5 = 5, wood: 5 - 3 = 2
      
      // Second craft - still have enough copper_ore (5) but wood (2) < 3
      const result2 = craftingSystem.craftItem('tool_copper_pickaxe');
      expect(result2.success).toBe(false);
    });
  });

  describe('Player Resource Display', () => {
    it('should correctly show player resource counts for ingredients', () => {
      const recipe = craftingSystem.getRecipe('tool_copper_pickaxe')!;
      
      // Verify we can check each ingredient against inventory
      for (const ingredient of recipe.ingredients) {
        const count = inventoryProvider.getItemCount(ingredient.resourceId);
        expect(count).toBeGreaterThanOrEqual(0);
      }
      
      expect(inventoryProvider.getItemCount('copper_ore')).toBe(10);
      expect(inventoryProvider.getItemCount('wood')).toBe(5);
    });

    it('should show 0 for resources not in inventory', () => {
      expect(inventoryProvider.getItemCount('nonexistent_item')).toBe(0);
    });
  });
});
