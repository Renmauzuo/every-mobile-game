# SeedAttributes Data Structure

## Overview

The `SeedAttributes` module provides a robust data structure and validation system for the Garden Breeding System in Cozy Town Life Sim. It implements comprehensive attribute management with bounds checking, factory methods for seed creation, and utility functions for seed comparison and quality scoring.

## Requirements Fulfilled

- **2.2**: SeedAttributes with all required properties (variety, yieldMultiplier, growthTime, visualVariant, rgbTint, generation, parentIds)
- **2.3**: Store-bought seed factory with consistent attributes (yield=1.0, growth=10s)
- **2.4**: Attribute validation with bounds checking for all properties

## Core Features

### 1. SeedAttributes Interface

All seeds have the following attributes:

```typescript
interface SeedAttributes {
  variety: string;           // Crop type (e.g., "Tomato", "Carrot")
  yieldMultiplier: number;   // 0.8 to 1.5 (affects harvest quantity)
  growthTime: number;        // 8 to 12 seconds (time to maturity)
  visualVariant: number;     // 0-7 (cosmetic appearance variant)
  rgbTint: { r: number; g: number; b: number }; // 0-255 each (color tint)
  generation: number;        // Breeding depth tracker (0 = store-bought)
  parentIds?: [string, string]; // UUID references for bred seeds
}
```

### 2. Validation Bounds

All seed attributes are validated against these bounds:

| Attribute | Minimum | Maximum | Notes |
|-----------|---------|---------|-------|
| yieldMultiplier | 0.8 | 1.5 | Affects harvest quantity |
| growthTime | 8 seconds | 12 seconds | Time from planting to maturity |
| visualVariant | 0 | 7 | Cosmetic only (8 variants) |
| RGB channels | 0 | 255 | Standard RGB color values |
| generation | 0 | MAX_SAFE_INTEGER | Breeding depth tracker |

### 3. Factory Methods

#### Store-Bought Seeds

```typescript
const storeSeed = createStoreBoughtSeedAttributes('Tomato');
// Results in:
// {
//   variety: 'Tomato',
//   yieldMultiplier: 1.0,
//   growthTime: 10,
//   visualVariant: 0,
//   rgbTint: { r: 128, g: 128, b: 128 },
//   generation: 0,
//   parentIds: undefined
// }
```

Store-bought seeds provide:
- Reliable baseline performance (1.0x yield, 10s growth)
- No variation between purchases
- Suitable for casual players
- Always generation 0

#### Custom Seeds

```typescript
const customSeed = createCustomSeedAttributes({
  variety: 'SuperTomato',
  yieldMultiplier: 1.4,
  growthTime: 8,
  visualVariant: 5,
  rgbTint: { r: 255, g: 0, b: 0 },
  generation: 3,
  parentIds: ['parent-a', 'parent-b']
});
```

Custom seeds allow:
- Specifying exact attribute values
- Automatic validation and clamping
- Default values for omitted properties
- Use for testing, quest rewards, or cheat codes

### 4. Validation Functions

#### Validate and Clamp

```typescript
// Clamps all attributes to valid ranges
const validated = validateSeedAttributes(potentiallyInvalidSeed);
```

Use this to:
- Fix potentially invalid seed data
- Ensure seed attributes are always within bounds
- Automatically floor integer values (visual variant, RGB)

#### Check Validity

```typescript
// Returns boolean without modifying data
const isValid = isValidSeedAttributes(seed);
```

Use this to:
- Check seed data before processing
- Validate imported/loaded seed data
- Prevent invalid seeds from entering the system

### 5. Utility Functions

#### Equality Comparison

```typescript
const areEqual = seedAttributesEqual(seed1, seed2);
```

Compares all attributes including:
- Variety name
- All numeric attributes
- RGB tint values
- Parent IDs (with proper handling of undefined)

#### Quality Score

```typescript
const score = calculateSeedQualityScore(seed);
```

Calculates a quality score based on:
- **Yield multiplier** (0-100 points): Normalized to range
- **Growth time** (0-50 points): Faster growth = better
- **Generation depth** (+5 points per generation): Breeding progress bonus

Use quality scores for:
- UI sorting and filtering
- Player decision-making aid
- Identifying best seeds for breeding

**Score Examples:**
- Worst possible seed: 0 points (yield 0.8, growth 12s, gen 0)
- Store-bought seed: ~50-60 points (yield 1.0, growth 10s, gen 0)
- Perfect seed: 200 points (yield 1.5, growth 8s, gen 10)

## Usage Examples

### Creating Store Seeds

```typescript
import { createStoreBoughtSeedAttributes } from './systems/SeedAttributes';

// Create standard tomato seeds for the shop
const tomatoSeeds = createStoreBoughtSeedAttributes('Tomato');
const carrotSeeds = createStoreBoughtSeedAttributes('Carrot');
```

### Validating Imported Seeds

```typescript
import { validateSeedAttributes, isValidSeedAttributes } from './systems/SeedAttributes';

// Load seed from save file
const loadedSeed = JSON.parse(saveData);

// Option 1: Check validity first
if (!isValidSeedAttributes(loadedSeed)) {
  console.warn('Invalid seed data detected, applying validation...');
  loadedSeed = validateSeedAttributes(loadedSeed);
}

// Option 2: Always validate (safer)
const safeSeed = validateSeedAttributes(loadedSeed);
```

### Comparing Seeds

```typescript
import { seedAttributesEqual, calculateSeedQualityScore } from './systems/SeedAttributes';

// Check if two seeds are identical
if (seedAttributesEqual(seed1, seed2)) {
  console.log('These seeds are identical!');
}

// Find the better seed
const score1 = calculateSeedQualityScore(seed1);
const score2 = calculateSeedQualityScore(seed2);
const betterSeed = score1 > score2 ? seed1 : seed2;
```

### Sorting Seeds by Quality

```typescript
import { calculateSeedQualityScore } from './systems/SeedAttributes';

// Sort player's seed inventory by quality
const sortedSeeds = playerSeeds.sort((a, b) => 
  calculateSeedQualityScore(b) - calculateSeedQualityScore(a)
);
```

## Integration with Garden Breeding System

The `SeedAttributes` module integrates seamlessly with `GardenBreedingSystem.ts`:

```typescript
import { generateHarvestedSeeds, createStoreBoughtSeed } from './GardenBreedingSystem';
import { validateSeedAttributes } from './SeedAttributes';

// Generate seeds from harvest (already uses validation internally)
const harvestedSeeds = generateHarvestedSeeds(parentSeed, playerLuck);

// Create store-bought seed (wraps createStoreBoughtSeedAttributes)
const storeSeed = createStoreBoughtSeed('Tomato', 'resource_tomato');

// All seeds from GardenBreedingSystem are automatically validated
```

## Testing

The module includes comprehensive unit tests covering:

- ✅ Store-bought seed creation with consistent attributes
- ✅ Custom seed creation with validation
- ✅ Bounds checking for all attributes
- ✅ Clamping of out-of-range values
- ✅ Integer flooring for discrete values
- ✅ ParentIds handling (defined and undefined)
- ✅ Equality comparison
- ✅ Quality score calculation
- ✅ Edge cases (extreme values, float precision, boundaries)

Run tests with:
```bash
npm test SeedAttributes.test.ts
```

## Design Decisions

### Why Validation on Creation?

All factory methods (`createStoreBoughtSeedAttributes`, `createCustomSeedAttributes`) automatically validate and clamp values. This ensures:
- Seeds are always valid when created
- No invalid seeds enter the system
- Safe data even with user input or save file corruption

### Why Separate Validation Function?

`validateSeedAttributes()` is separate because:
- Handles potentially invalid imported/loaded data
- Provides explicit validation for edge cases
- Allows validation without creation (check-then-create pattern)

### Why Quality Score?

The quality score simplifies player decision-making:
- Single number comparison instead of multiple attributes
- Natural sorting order for UI
- Intuitive "higher is better" metric
- Encourages breeding progression

### Why Immutable Validation?

`isValidSeedAttributes()` doesn't modify the seed because:
- Allows checking without side effects
- Useful for pre-validation before processing
- Separates concerns: checking vs. fixing

## Future Enhancements

Potential additions:
- **Seed naming**: Auto-generate names like "Champion Tomato Gen 5"
- **Lineage tracking**: Full family tree visualization
- **Breed goals**: Track progress toward specific attribute targets
- **Seed comparison UI**: Visual diff between two seeds
- **Mutation tracking**: Record which attributes mutated each generation
- **Export/import**: Share seeds between players via JSON

## Related Files

- `src/types/index.ts` - SeedAttributes interface definition
- `src/systems/GardenBreedingSystem.ts` - Seed inheritance and breeding logic
- `src/systems/SeedAttributes.test.ts` - Comprehensive unit tests
- `src/utils/mathUtils.ts` - Utility functions (clamp, random)
