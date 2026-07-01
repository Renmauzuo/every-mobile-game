# Crafting Recipes Data

This directory contains all crafting recipe data for the Cozy Town Life Sim game.

## Overview

Crafting recipes are organized by type:
- **Tools** (toolRecipes.ts) - Permanent equipment upgrades for mini-games
- **Consumables** (TODO: Task 5.3) - Temporary stat boost items
- **Gifts** (TODO: Task 5.4) - Special items for relationship building

## Tool Recipes

### Structure

Tool recipes follow the `CraftingRecipe` interface defined in `src/types/index.ts`:

```typescript
interface CraftingRecipe {
  id: string;                    // Unique identifier
  name: string;                  // Display name
  description: string;           // Description with stat bonuses
  mentorNPCId: string;          // NPC who crafts this (Bjorn for tools)
  ingredients: Array<{
    resourceId: string;
    quantity: number;
  }>;
  output: {
    resourceId: string;
    quantity: number;
  };
  unlocksAt: {
    relationshipLevel: number;   // Min relationship level required
  };
}
```

### Tool Tiers

All 24 tool recipes follow this tier structure:

| Tier | Metal | Unlock Level | Cost | Stat Bonus |
|------|-------|--------------|------|------------|
| 1 | Copper | 0 (Stranger) | 2 Copper Ore | +5 |
| 2 | Iron | 2 (Friend) | 5 Iron + 3 Coal | +10 |
| 3 | Silver | 4 (Close Friend) | 8 Silver + 5 Iron + 2 Gems | +15 |
| 4 | Gold | 6 (Respected Elder) | 10 Gold + 8 Silver + 5 Gems + 1 Perfect Pearl | +20 |

### Locations

Each of the 6 resource-gathering locations has 4 tool tiers:

| Location | Tool Type | Primary Stat |
|----------|-----------|--------------|
| Mine | Pickaxe | Strength |
| Garden | Hoe | Stamina |
| Fishing Dock | Fishing Rod | Dexterity |
| Library | Reading Glass | Perception |
| Forest | Foraging Basket | Stamina |
| Studio | Brush Set | Perception |

### Total Count

- **24 tool recipes** (6 locations × 4 tiers)
- All crafted by Bjorn (Blacksmith) - `npc_bjorn_blacksmith`

## Usage

### Import All Recipes

```typescript
import { ALL_RECIPES } from './data/recipes';
```

### Import Tool Recipes Only

```typescript
import { TOOL_RECIPES } from './data/recipes/toolRecipes';
```

### Helper Functions

```typescript
import { getToolRecipesByTier, getToolRecipesByLocation, getToolRecipe } from './data/recipes/toolRecipes';

// Get all Tier 2 (Iron) tools
const ironTools = getToolRecipesByTier(2); // Returns 6 recipes

// Get all Mine tools (all pickaxe tiers)
const mineTools = getToolRecipesByLocation('mine'); // Returns 4 recipes

// Get specific tool
const copperPickaxe = getToolRecipe('mine', 1); // Returns Copper Pickaxe recipe
```

### Integration with CraftingSystem

```typescript
import { CraftingSystem } from './systems/CraftingSystem';
import { ALL_RECIPES } from './data/recipes';

const craftingSystem = new CraftingSystem();
craftingSystem.addRecipes(ALL_RECIPES);
```

## Testing

Run tests to verify recipe data integrity:

```bash
npm test toolRecipes.test.ts
```

Tests validate:
- Correct recipe count (24 tools)
- Proper structure (IDs, names, descriptions, ingredients, outputs)
- Unlock levels match tier requirements
- Resource costs match specifications
- Stat bonuses mentioned in descriptions
- Helper functions work correctly

## Requirements Coverage

Tool recipes fulfill these requirements:
- **11.4**: Blacksmith crafts Tools using Ore and other Resources
- **13.1**: Track equipped Tools for each Mini_Game type
- **13.2**: Apply Tool performance bonuses during Mini_Game sessions
- **13.3**: Better Tools improve Drop_Rate or performance
- **13.4**: Tools have multiple quality tiers with increasing benefits
- **13.5**: Tools provide quality tiers with increasing benefits

## Next Steps

- **Task 5.3**: Create consumable recipes (food and potions)
- **Task 5.4**: Create gift recipes (relationship items)
- Integration with CraftingScene UI for recipe display
- Tool item data (for inventory and equipping)
