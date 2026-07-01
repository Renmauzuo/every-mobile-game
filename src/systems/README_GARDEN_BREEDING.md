# Garden Breeding System

## Overview

The Garden Breeding System implements selective crop breeding mechanics for the Cozy Town Life Sim game. This system allows players to improve their crop yields over multiple generations through strategic seed selection and replanting.

## Key Features

### Seed Generation
- **Harvesting produces 1-3 seeds** per mature crop
- Seeds inherit parent attributes with random variation
- **Generation tracking** to show breeding depth
- **Luck stat influence** on seed quality

### Seed Types

#### Store-Bought Seeds
- Consistent baseline attributes
- Yield multiplier: 1.0
- Growth time: 10 seconds
- Generation: 0
- Always available for purchase

#### Harvested Seeds
- Variable attributes inherited from parent
- Yield multiplier: 0.8 - 1.5
- Growth time: 8 - 12 seconds
- Generation: parent + 1
- Can be replanted for selective breeding

## Attribute System

### Yield Multiplier (0.8 - 1.5)
- Controls resource output when harvested
- Variation: ±0.15 from parent (with slight positive bias: -0.1 to +0.15)
- **Luck bonus**: Chance to add +0.1 to one seed per harvest
- Example: 1.0 → normal yield, 1.5 → 50% more resources

### Growth Time (8 - 12 seconds)
- Time required for crop to mature
- Variation: ±1 second from parent
- Faster growth = more crops per session

### Visual Variant (0 - 7)
- Cosmetic appearance index
- 90% chance to inherit parent's variant
- 10% chance to mutate to random variant

### RGB Tint (0 - 255 per channel)
- Color overlay for crop appearance
- Variation: ±20 per channel from parent
- Purely cosmetic, no gameplay impact

## Core Functions

### `generateHarvestedSeeds(parentSeed, luck)`
Generates 1-3 seeds when harvesting a crop.

**Parameters:**
- `parentSeed`: SeedAttributes - The attributes of the harvested crop
- `luck`: number (0-100) - Player's luck stat

**Returns:** Array of SeedAttributes

**Example:**
```typescript
const parentSeed: SeedAttributes = {
  variety: 'Tomato',
  yieldMultiplier: 1.2,
  growthTime: 9.5,
  visualVariant: 0,
  rgbTint: { r: 200, g: 50, b: 50 },
  generation: 2,
};

const harvestedSeeds = generateHarvestedSeeds(parentSeed, 75);
// Returns 1-3 seeds with attributes near parent values
// With 75 luck, 75% chance one seed gets +0.1 yield bonus
```

### `createStoreBoughtSeed(variety, baseResourceId)`
Creates a standard store-bought seed with consistent attributes.

**Parameters:**
- `variety`: string - Crop variety name (e.g., "Tomato", "Carrot")
- `baseResourceId`: string - Resource ID produced when harvested

**Returns:** Seed object

**Example:**
```typescript
const seed = createStoreBoughtSeed('Carrot', 'resource_carrot');
// Always has: yield=1.0, growth=10s, generation=0
```

### `createHarvestedSeed(attributes, baseResourceId)`
Wraps seed attributes into a complete Seed object for inventory.

**Parameters:**
- `attributes`: SeedAttributes - The seed attributes from generateHarvestedSeeds
- `baseResourceId`: string - Resource ID produced when harvested

**Returns:** Seed object with unique ID

### `calculateCropYield(seedAttributes, baseYield, strengthStat)`
Calculates final resource yield when harvesting a crop.

**Parameters:**
- `seedAttributes`: SeedAttributes - The planted seed's attributes
- `baseYield`: number - Base resource count for this crop variety
- `strengthStat`: number (0-100) - Player's strength stat

**Returns:** Final resource count (minimum 1)

**Formula:**
```
yield = floor(baseYield × seedYieldMultiplier × (1 + strength/150))
```

**Example:**
```typescript
const attributes: SeedAttributes = {
  variety: 'Tomato',
  yieldMultiplier: 1.5,
  // ... other attributes
};

const yield = calculateCropYield(attributes, 10, 100);
// 10 × 1.5 × (1 + 100/150) = 10 × 1.5 × 1.67 = 24.99 → 24 resources
```

## Breeding Strategy

### Optimal Path for Dedicated Players
1. **Generation 0**: Plant store-bought seeds (yield 1.0)
2. **Generation 1**: Harvest, keep seeds with yield > 1.1
3. **Generation 2**: Plant best Gen 1 seeds, keep seeds with yield > 1.2
4. **Generations 3-5**: Continue selecting highest yield each generation
5. **Generation 5-7**: Reach target of 1.4-1.5 yield multiplier

### Expected Results
- **Casual players** (store seeds only): 100% baseline yield
- **Moderate breeders** (Gen 3-4): ~130% yield (+30% efficiency)
- **Dedicated breeders** (Gen 5-7): ~150% yield (+50% efficiency)

### Time Investment
- 2-3 hours of breeding to reach optimal yields
- ~15% of total game completion time
- Optional - not required for progression

## Luck Stat Impact

The luck stat (0-100) affects seed quality:
- **0 luck**: 0% chance for enhanced seed
- **50 luck**: 50% chance for +0.1 yield bonus on one seed
- **100 luck**: 100% chance (always get one enhanced seed)

The enhanced seed receives an additional +0.1 to its yield multiplier, making high luck valuable for serious breeders.

## Requirements Fulfilled

- ✅ **2.2**: Harvesting produces both resources AND seeds with variable attributes
- ✅ **2.3**: Store-bought seeds have consistent standard attributes
- ✅ **2.4**: Seed attributes vary within valid ranges with proper clamping
- ✅ **2.5**: Luck stat affects seed quality through enhanced seed chance
- ✅ **12.7**: Strength stat affects final crop yield

## Integration Points

### With Garden Scene
```typescript
// When harvesting a mature crop:
const parentSeed = plot.seed.attributes;
const playerLuck = statSystem.getStats().luck;
const harvestedSeeds = generateHarvestedSeeds(parentSeed, playerLuck);

// Add seeds to inventory
harvestedSeeds.forEach(seedAttrs => {
  const seed = createHarvestedSeed(seedAttrs, plot.baseResourceId);
  inventoryManager.addSeed(seed);
});
```

### With Inventory System
```typescript
// Calculate yield when harvesting:
const seed = inventoryManager.getSeed(seedId);
const playerStrength = statSystem.getStats().strength;
const baseYield = 10; // From crop variety config

const finalYield = calculateCropYield(
  seed.attributes,
  baseYield,
  playerStrength
);

inventoryManager.addItem(seed.baseResourceId, finalYield);
```

## Testing

Comprehensive unit tests cover:
- ✅ Seed count generation (1-3 per harvest)
- ✅ Variety inheritance
- ✅ Attribute clamping to valid ranges
- ✅ Generation increment
- ✅ Luck bonus application
- ✅ Visual variant mutation rate
- ✅ Store-bought seed consistency
- ✅ Yield calculation with combined multipliers

Run tests:
```bash
npm test -- GardenBreedingSystem.test.ts
```

## Future Enhancements

Potential additions (not currently implemented):
- Cross-breeding between different varieties
- Special "heirloom" seeds with unique traits
- Seed trading/gifting system
- Achievement tracking for breeding milestones
- Visual collection of rare color variants
