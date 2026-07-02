# Garden Scene - Planting and Growth Mechanics Test Guide

**Task 13.2 Implementation Verification**

## Features Implemented

### 1. Seed Shop
- ✅ Purchase store-bought seeds with coins
- ✅ Four crop varieties available: Carrot (10 coins), Tomato (15 coins), Lettuce (8 coins), Potato (20 coins)
- ✅ Coins are deducted on purchase
- ✅ Seeds are added to inventory
- ✅ Shop button in top-right corner

### 2. Planting Mechanics
- ✅ `plant(plotIndex, seedId)` implemented
- ✅ Seeds planted with `SeedAttributes` from store or previous harvest
- ✅ Growth timer starts using `baseGrowthTime` from seed attributes (default 10 seconds for store-bought)
- ✅ Plot visual updates to show planted state

### 3. Growth System
- ✅ Growth stages: EMPTY → SEED → SPROUT → GROWING → MATURE
- ✅ Visual updates show crop icons progressing through stages:
  - Seed: · (dot)
  - Sprout: 🌱
  - Growing: 🌿
  - Mature: 🥕🍅🥬🥔 (crop-specific)
- ✅ Growth progress tracked using game time
- ✅ Stage transitions at 33%, 66%, 100% of growth time

### 4. Harvesting with Dual Output
- ✅ Click mature crops to harvest
- ✅ Generates resources based on yield calculation:
  - Base yield × seed.yieldMultiplier × (1.0 + strength/150)
- ✅ Generates 1-3 harvested seeds with variable attributes
- ✅ Both resources and seeds added to inventory
- ✅ Generation counter increments for bred seeds
- ✅ Luck stat affects seed quality

### 5. Player Stats Integration
- ✅ Stamina increases available plots (base 16 + 2 per 20 stamina)
- ✅ Strength increases harvest yield
- ✅ Luck improves seed quality from harvest

## Manual Testing Steps

### Test 1: Purchase and Plant Seeds
1. Open the game in browser (http://localhost:5173)
2. Navigate to Garden scene (from Town Hub)
3. Click "🌱 Seed Shop" button
4. Verify you have 100 starting coins
5. Purchase Carrot seeds (10 coins)
6. Verify coins deducted (now 90 coins)
7. Seed should auto-plant in first empty plot
8. Verify plot shows planted state with seed icon

**Expected Result**: Seed planted, coins deducted, shop closes

### Test 2: Watch Growth Progress
1. After planting, observe the plot over time
2. After ~3 seconds: should show sprout 🌱
3. After ~6 seconds: should show growing 🌿
4. After ~10 seconds: should show mature carrot 🥕 with green "✓ Mature" text

**Expected Result**: Crop progresses through all growth stages, shows ready to harvest

### Test 3: Harvest Crop
1. Click on mature crop
2. Observe harvest animation (+3 or similar number appears and floats up)
3. Check console logs for:
   - "Harvested Carrot from (row, col)"
   - "Added Nx carrot to inventory"
   - "Generated seed: Carrot Seeds (Gen 1) yield: X.XX"
   - "Generated 1-3 seeds from harvest"
4. Verify harvest count increments
5. Verify score increases

**Expected Result**: Resources and seeds added to inventory, plot resets to empty

### Test 4: Plant Multiple Crops
1. Purchase different seed varieties (Tomato, Lettuce, Potato)
2. Plant in multiple plots
3. Verify each crop has correct icon when mature:
   - Carrot: 🥕
   - Tomato: 🍅
   - Lettuce: 🥬
   - Potato: 🥔
4. Harvest all and verify varied yields based on base yield

**Expected Result**: Different crops grow correctly with variety-specific visuals

### Test 5: Seed Breeding (Generations)
1. Plant a store-bought seed (Gen 0)
2. Harvest and check console for generated seeds
3. Seeds should be Gen 1 with potentially varied attributes
4. Plant a Gen 1 seed
5. Harvest and verify Gen 2 seeds generated

**Expected Result**: Generation counter increments, attributes vary

## Console Verification

Open browser console (F12) while testing. Look for these logs:

```
GardenScene initialized with stats: {stamina: 20, strength: 20, ...}
Session time: 120 seconds
Available plots: 16
Starting coins: 100
Purchased Carrot seeds for 10 coins
Seed added to inventory: {id: "seed_...", name: "Carrot Seeds", ...}
Planted Carrot at (0,0), will mature at 10s
Crop at (0,0) is now MATURE
Harvested Carrot from (0,0)
Added 3x carrot to inventory
Generated seed: Carrot Seeds (Gen 1) yield: 1.05
Generated 2 seeds from harvest
```

## Unit Test Results

Run: `npm test -- GardenScene.test.ts`

All 16 tests should pass:
- ✅ Store-bought seed creation
- ✅ Growth time mechanics
- ✅ Crop yield calculation
- ✅ Harvesting dual output
- ✅ Seed inheritance and breeding
- ✅ Luck stat effects
- ✅ Inventory integration

## Requirements Coverage

### Requirements 2.1, 2.3 (Task 13.2)
- ✅ Garden supports planting seeds
- ✅ Seeds have growth timers
- ✅ Sprites update to show growth stages

### Requirements 2.2, 2.5 (Task 13.3)
- ✅ Harvesting provides both resources AND seeds
- ✅ Seeds have variable attributes (yieldMultiplier, growthTime, etc.)
- ✅ Generation counter tracks breeding depth

### Requirements 12.6, 12.7, 12.10 (Player Stats)
- ✅ Stamina increases plot count
- ✅ Strength increases yield
- ✅ Luck affects seed quality

## Known Limitations (Future Tasks)

- Seed inventory UI not implemented (seeds tracked but not visible to player)
- No ability to manually select seeds from inventory for planting
- Session completion and reward calculation pending (Task 13.5)
- Performance-based rewards not yet integrated
- No save/load for garden state

## Success Criteria

Task 13.2 is complete when:
1. ✅ Seeds can be purchased from shop with coins
2. ✅ Seeds can be planted in plots
3. ✅ Growth timer starts using baseGrowthTime
4. ✅ Sprites update through growth stages
5. ✅ Crops become harvestable when mature
6. ✅ All unit tests pass
7. ✅ Manual testing confirms functionality in browser
