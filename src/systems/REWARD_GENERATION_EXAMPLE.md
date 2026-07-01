# Reward Generation Example

This document demonstrates how the `generateRewards` method works in the PerformanceCalculator.

## Overview

The `generateRewards` method takes three parameters:
1. **tier** - The reward tier achieved (Accessibility Floor, Adequate, Good, or Excellent)
2. **location** - The mini-game location identifier (mine, garden, library, fishing_dock, forest, studio)
3. **luck** - Player's luck stat (0-100)

## Example Usage

```typescript
import { PerformanceCalculator, REWARD_TIERS } from './PerformanceCalculator';
import { PlayerStats } from '../types/index';

const calculator = new PerformanceCalculator();
const playerStats: PlayerStats = {
  stamina: 20,
  strength: 20,
  perception: 20,
  dexterity: 20,
  luck: 50 // Higher luck improves very_rare drop rates
};

// Step 1: Get raw score from mini-game
const rawScore = 3750; // Player scored 3750 in the mine

// Step 2: Normalize the score (0-1 range)
const normalizedScore = calculator.normalizeScore(rawScore, 'mine');
// Result: 0.75 (75% of maximum 5000)

// Step 3: Calculate reward tier
const tier = calculator.calculateRewardTier(normalizedScore, 'mine', playerStats);
// Result: "Good Performance" tier (61-85% range)

// Step 4: Generate rewards
const rewards = calculator.generateRewards(tier, 'mine', playerStats.luck);
// Result: Array of rewards like:
// [
//   { resourceId: 'copper_ore', quantity: 5, rarity: 'common' },
//   { resourceId: 'silver_ore', quantity: 3, rarity: 'uncommon' },
//   { resourceId: 'gold_ore', quantity: 1, rarity: 'rare' }
// ]
```

## Reward Generation Logic

### 1. Chance Rolls

Each resource type in the tier has a chance to drop:
- **common**: 100% chance (always drops)
- **uncommon**: 50-100% chance depending on tier
- **rare**: 30-100% chance depending on tier
- **very_rare**: 20% base chance + luck bonus

### 2. Luck Bonus for Very Rare Items

The luck stat affects very_rare drop rates using the formula:
```
effectiveChance = baseChance + (luck / 500)
```

Examples:
- Luck 20: 0.20 + (20/500) = 0.24 (24% chance)
- Luck 50: 0.20 + (50/500) = 0.30 (30% chance)
- Luck 100: 0.20 + (100/500) = 0.40 (40% chance, capped at 100%)

### 3. Quantity Randomization

When a drop succeeds, the quantity is randomly selected within the tier's defined range:
- Accessibility Floor: 1-3 common resources
- Adequate: 3-5 common, 1-2 uncommon
- Good: 4-7 common, 2-4 uncommon, 1-2 rare
- Excellent: 6-10 common, 4-6 uncommon, 2-4 rare, 1-2 very_rare

### 4. Accessibility Floor Guarantee

The Accessibility Floor tier (0-30% performance) guarantees at least 2 common resources:
```typescript
if (tier.guaranteedCommon > 0) {
  // Check if we have at least guaranteedCommon resources
  const totalCommon = rewards.filter(r => r.rarity === 'common')
                              .reduce((sum, r) => sum + r.quantity, 0);
  
  if (totalCommon < tier.guaranteedCommon) {
    // Add more common resources to meet the guarantee
    const needed = tier.guaranteedCommon - totalCommon;
    rewards.push({ resourceId: randomCommon, quantity: needed, rarity: 'common' });
  }
}
```

This ensures players always make progress, even with poor performance.

## Resource Pools by Location

Each location has different resources organized by rarity:

### Mine
- Common: copper_ore, iron_ore
- Uncommon: silver_ore, coal
- Rare: gold_ore, sapphire
- Very Rare: ruby, emerald

### Garden
- Common: carrots, lettuce, tomatoes
- Uncommon: pumpkins, corn, potatoes
- Rare: strawberries, blueberries, mushrooms_cultivated
- Very Rare: truffles_cultivated, rare_flowers, rare_herbs

### Library
- Common: novels, journals
- Uncommon: recipe_books, technical_manuals
- Rare: ancient_texts, rare_recipes
- Very Rare: legendary_tomes, master_recipes

### Fishing Dock
- Common: bass, trout, seaweed
- Uncommon: salmon, tuna, shells
- Rare: swordfish, octopus, pearls
- Very Rare: legendary_fish, perfect_pearls

### Forest
- Common: mushrooms_common, berries, herbs_common
- Uncommon: rare_mushrooms, medicinal_herbs
- Rare: truffles_wild, rare_berries, special_herbs
- Very Rare: legendary_mushrooms, ancient_herbs

### Studio
- Common: charcoal, basic_pigments, canvas
- Uncommon: quality_brushes, rare_pigments, frames
- Rare: masterwork_canvas, exotic_pigments, art_supplies
- Very Rare: legendary_art_supplies, inspiration_tokens, perfect_gifts

## Testing

The implementation includes comprehensive tests covering:
- Score normalization for all locations
- Reward tier calculation for all performance ranges
- Chance roll mechanics
- Luck stat affecting very_rare drops
- Accessibility floor guarantee
- Quantity ranges
- Resource pool validation

Run tests with:
```bash
npm test -- PerformanceCalculator.test.ts
```

All 30 tests pass successfully!
