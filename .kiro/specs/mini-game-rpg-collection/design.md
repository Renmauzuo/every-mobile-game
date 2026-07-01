# Design Document: Cozy Town Life Sim

## Overview

### Game Vision

Cozy Town Life Sim is a mobile life simulation game where players inherit a family home in a cozy town, gather resources through diverse mini-games, build relationships with NPCs, complete quests, craft items, and uncover the town's history through archaeology. The game creates a warm, inviting experience with no time pressure, unlimited inventory, and respect for player time—targeting 15-20 hours for completion while supporting continued casual play afterward.

### Core Design Pillars

1. **Cozy, Pressure-Free Experience**: No time gates, no FOMO mechanics, no energy systems
2. **Meaningful Relationships**: Two-tier NPC system (Mentor NPCs for gameplay, Romance NPCs for optional storylines)
3. **Diverse Mini-Game Gameplay**: Six resource-gathering locations with unique mechanics
4. **Optional Depth**: Garden breeding, archaeology collections, and romance provide depth without gating progression
5. **Mobile-First Design**: Touch controls, appropriate pacing, auto-save, and accessibility features

### Technology Stack

- **Game Engine**: Phaser 3 (v3.80+) - HTML5 game framework with excellent TypeScript support
- **Language**: TypeScript (v5.0+) - Type safety and maintainability
- **Build Tool**: Vite - Fast hot module replacement for rapid development
- **Mobile Deployment**: Capacitor - Cross-platform native runtime for iOS and Android
- **Storage**: LocalStorage with JSON serialization for save data
- **Dialogue System**: JSON-based data-driven dialogue with condition evaluation

### Target Specifications

- **Completion Time**: 15-20 hours for all core content
- **Platforms**: Mobile (iOS/Android via Capacitor), Web, Desktop (Electron or browser)
- **Performance**: 60fps on mid-range devices (2-year-old flagships)
- **Save Time**: < 2 seconds on app background
- **Memory**: < 200MB on mobile devices

## Architecture

### High-Level System Architecture

```
┌────────────────────────────────────────────────────────────┐
│                     Game Scenes Layer                       │
│  (Town Hub, Locations, Mini-Games, Dialogue, Museum)       │
└───────────────────────┬────────────────────────────────────┘
                        │
┌───────────────────────▼────────────────────────────────────┐
│                   Core Systems Layer                        │
│  (NPCManager, RelationshipSystem, QuestSystem,             │
│   InventoryManager, StatSystem, CraftingSystem)            │
└───────────────────────┬────────────────────────────────────┘
                        │
┌───────────────────────▼────────────────────────────────────┐
│                 Data Management Layer                       │
│  (DialogueManager, SaveSystem, ArchaeologySystem,          │
│   GardenBreedingSystem, PerformanceCalculator)             │
└───────────────────────┬────────────────────────────────────┘
                        │
┌───────────────────────▼────────────────────────────────────┐
│                    Phaser 3 Engine                          │
│  (Scene Management, Input, Rendering, Data Manager)        │
└────────────────────────────────────────────────────────────┘
```

### Scene Architecture

Phaser 3 organizes game state into Scenes with independent lifecycles:


```typescript
// Core Game Scenes
BootScene            // Initial loading, asset preload
MainMenuScene        // Title screen, new game/continue
TownHubScene         // Menu-based navigation to all locations
PlayerHomeScene      // Relationship overview UI (Buildings-as-UI)
MuseumScene          // Artifact collection display (Buildings-as-UI)

// Location Scenes (Resource Gathering)
MineScene            // Match-3 mini-game + Blacksmith NPC
GardenScene          // Planting/harvesting + breeding mechanics
LibraryScene         // Word puzzle mini-game
FishingDockScene     // Timing/rhythm mini-game
ForestScene          // Memory/concentration mini-game
StudioScene          // Pattern puzzle mini-game

// Dig Site Scenes (Archaeology)
TownRuinsScene       // Starter dig site + Archaeologist NPC
OldLibraryBasementScene
ForestShrineScene
MineDepthsScene
UnderwaterTempleScene
SacredGroveScene

// UI Overlay Scenes
DialogueScene        // NPC conversations with portraits
GiftingScene         // Gift selection interface
CraftingScene        // Crafting interface with Mentor NPCs
InventoryScene       // Resource and item management
StatsScene           // Player stat display and explanation
PauseScene           // Pause menu
```

**Scene Flow**:
1. Boot → MainMenu (new game shows tutorial sequence)
2. MainMenu → TownHub (persistent hub for navigation)
3. TownHub → Location/DigSite scenes (player choice)
4. Location scenes overlay DialogueScene for NPC interactions
5. Any scene can overlay PauseScene

### NPC Roster and Architecture

#### Mentor NPCs (6 total - one per resource location)

**Role**: Provide core gameplay benefits (tools, crafting, location bonuses, quests)
**Relationship Cap**: Level 6 (Respected Elder)
**Gender**: Fixed presentation regardless of player preference

| Location | Mentor NPC | Role | Crafting Specialization |
|----------|------------|------|------------------------|
| Mine | **Bjorn** (Blacksmith) | Male, 50s, gruff but kind | Tools (pickaxes, axes, fishing rods), basic equipment |
| Garden | **Rosemary** (Botanist) | Female, 60s, wise grandmother figure | Food consumables, herbal remedies, special seeds |
| Library | **Aldous** (Librarian) | Male, 70s, scholarly and patient | Gift items, knowledge-based consumables (focus potions) |
| Fishing Dock | **Marina** (Harbor Master) | Female, 40s, cheerful and energetic | Seafood dishes, stamina consumables |
| Forest | **Finn** (Ranger) | Male, 30s, quiet and observant | Dexterity potions, perception-enhancing items |
| Studio | **Celeste** (Artist) | Female, 35s, creative and passionate | High-tier gift items, decorative items |

#### Romance NPCs (4 total - thematically connected to locations)

**Role**: Provide relationship content, cosmetic rewards, optional romance storylines
**Relationship Cap**: Level 9+ (Partner, optional and exclusive)
**Gender**: Adapts to player's Gender Preference selection

| Theme Connection | Romance NPC Base Name | Age | Personality | Romance Milestone |
|------------------|----------------------|-----|-------------|-------------------|
| Archaeology (Dig Sites) | **Alex/Alexis** (Archaeologist) | Late 20s | Adventurous, curious, intellectual | Complete Town Ruins collection + personal quest |
| Arts & Culture (Library/Studio) | **Casey/Cameron** (Writer) | Early 30s | Thoughtful, artistic, introverted | Complete 10 library puzzles + gift special book |
| Nature (Garden/Forest) | **River/Riley** (Wildlife Photographer) | Mid 20s | Free-spirited, nature-loving, optimistic | Complete Forest Shrine collection + nature quest |
| Crafts & Trade (Town/Mine) | **Morgan/Mercer** (Traveling Merchant) | Early 30s | Charismatic, worldly, mysterious | Complete all Mentor NPC Level 4 + rare gift |

**Gender Adaptation System**:
- Player selects preference at game start: "Interested in: Men / Women / Everyone"
- Romance NPCs adapt presentation: name variant, pronouns (he/she/they), character portrait
- Base personality and dialogue content remains consistent across presentations
- Mentor NPCs do not adapt (fixed characters)

#### Museum Curator

**Special Role**: Manages Museum building (Buildings-as-UI location)
**Name**: **Professor Iris Hartwell**
**Gender**: Female, fixed
**Age**: 50s, distinguished academic
**Function**: Provides dialogue about artifact collections, offers archaeology-related quests, explains collection bonuses

### Player Stats System

#### Five Core Stats

```typescript
interface PlayerStats {
  stamina: number;   // Range: 0-100
  strength: number;  // Range: 0-100
  perception: number; // Range: 0-100
  dexterity: number; // Range: 0-100
  luck: number;      // Range: 0-100
}

const DEFAULT_STATS: PlayerStats = {
  stamina: 20,
  strength: 20,
  perception: 20,
  dexterity: 20,
  luck: 20
};
```

#### Stat-to-Mini-Game Mapping

Each stat affects specific mini-game mechanics across multiple locations:

| Stat | Primary Effect | Mini-Game Applications |
|------|---------------|----------------------|
| **Stamina** | More moves/attempts | Mine: +moves per match-3 session<br>Garden: +plant slots per session<br>All: +plays before fatigue penalties |
| **Strength** | Better resource yield | Mine: +ore per successful match<br>Fishing Dock: +fish quality<br>Physical mini-games: score multiplier |
| **Perception** | Better detection/matching | Library: +word hint visibility<br>Forest: +memory tile visibility duration<br>Studio: +pattern clarity<br>Archaeology: +tile arrangement hints |
| **Dexterity** | Improved timing/precision | Fishing Dock: +timing window for catches<br>Studio: +precision for pattern placement<br>All: improved control responsiveness |
| **Luck** | Rare resource drops | All locations: +chance for rare variants<br>Garden: +chance for better seed attributes<br>Archaeology: +chance for rare artifacts |

#### Stat Progression Sources

Stats increase through:
1. **Quest Rewards**: +2-5 stats per quest completion (primary source)
2. **Consumable Items**: Temporary +5-15 boost for 3-5 mini-game sessions
3. **Tool Upgrades**: Permanent +1-3 to relevant stats
4. **Collection Bonuses**: Permanent +5 to related stats when artifact collection completes

**Progression Tuning**: 
- Target: All stats reach 60-80 by endgame through normal play
- Stats at 100 requires dedication (consuming all items, completing all collections)
- Stat increases are noticeable: every +10 provides visible gameplay improvement



## Components and Interfaces

### Mini-Game Design Specifications

Each mini-game uses the performance-based reward tier system, where better play yields rarer resources.

#### 1. Mine - Match-3 Mechanics

**Core Gameplay**: Swap adjacent tiles to create matches of 3+ identical ore types

```typescript
interface Match3Config {
  gridSize: { width: 8, height: 8 };
  oreTypes: ['copper', 'iron', 'silver', 'gold', 'gems'];
  movesBase: 20; // Modified by stamina
  matchThreshold: 3;
  specialTiles: ['bomb', 'line_clear', 'color_clear'];
}
```

**Stat Effects**:
- **Stamina**: +1 move per 10 stat points (20→22 moves, 100→30 moves)
- **Strength**: Match value multiplier: 1.0 + (strength / 200) (max 1.5x at 100)
- **Luck**: 1% chance per luck point for special tile spawn (20% at stat 20, 100% at stat 100)

**Resources Produced**:
- Common: Copper Ore, Iron Ore
- Uncommon: Silver Ore, Coal
- Rare: Gold Ore, Sapphire
- Very Rare: Ruby, Emerald

**Performance Scoring**:
```typescript
score = (totalMatches * matchQuality) + (specialTileBonuses * 100) + (comboMultiplier * 50)
// matchQuality: 3-match = 10pts, 4-match = 30pts, 5-match = 100pts
// specialTileBonuses: +100 per bomb/clear activation
// comboMultiplier: Sequential matches without breaks
```

**Mechanics Details**:
- Gravity: Tiles fall downward after matches
- New tiles spawn from top
- Special tiles created from 4+ matches
- Bombs: Clear 3x3 area
- Line clear: Clear entire row or column
- Color clear: Clear all tiles of one type

#### 2. Garden - Farmville-Style Planting/Harvesting

**Core Gameplay**: Plant seeds in grid, wait for growth (accelerated time), harvest crops

```typescript
interface GardenConfig {
  plotSize: { width: 4, height: 4 }; // 16 plots
  sessionTime: 120; // seconds per session
  baseGrowthTime: 10; // seconds per crop
}
```

**Stat Effects**:
- **Stamina**: +2 plot slots per 20 stat points (16 plots at 20, 24 plots at 100)
- **Strength**: Harvest yield multiplier: 1.0 + (strength / 150) (max 1.67x at 100)
- **Luck**: Affects seed attribute quality on harvest (see Garden Breeding section)

**Resources Produced**:
- Common: Carrots, Lettuce, Tomatoes
- Uncommon: Pumpkins, Corn, Potatoes
- Rare: Strawberries, Blueberries, Mushrooms (cultivated)
- Very Rare: Truffles (cultivated), Rare Flowers, Rare Herbs

**Performance Scoring**:
```typescript
score = (cropsHarvested * cropQuality) + (perfectTimingBonus) + (varietyBonus)
// perfectTimingBonus: Harvest at exact maturity for +50 pts per crop
// varietyBonus: +100 pts for each unique crop type harvested in session
```

**Mechanics Details**:
- Seeds purchased from store OR obtained from harvesting
- Plants have visible growth stages: seed → sprout → growing → mature
- Harvest at maturity for full yield
- Harvesting also produces 1-3 seeds with variable attributes (see Breeding System)
- Session time limit encourages strategic planting timing

#### 3. Library - Word Puzzle

**Core Gameplay**: Form words from letter grid, find all words in time limit

```typescript
interface WordPuzzleConfig {
  gridSize: { width: 5, height: 5 };
  timeLimit: 120; // seconds, modified by stamina
  wordList: 'curated_vocabulary.json'; // 5000+ words
  minWordLength: 3;
}
```

**Stat Effects**:
- **Stamina**: Time multiplier: 1.0 + (stamina / 200) (120s → 180s at 100)
- **Perception**: Unused letters highlighted at 50+, word hints at 70+
- **Luck**: Bonus points for rare words scale with luck

**Resources Produced**:
- Common: Novels, Journals
- Uncommon: Recipe Books, Technical Manuals
- Rare: Ancient Texts, Rare Recipes
- Very Rare: Legendary Tomes, Master Recipes

**Performance Scoring**:
```typescript
score = totalWords * avgWordLength * rarityMultiplier
// 3-letter word: 10pts, 4-letter: 25pts, 5-letter: 50pts, 6+: 100pts
// Rare words (uncommon usage): +50% bonus
```

**Mechanics Details**:
- Drag or tap letters to form words
- Words must be valid English dictionary entries
- Same letter tile can't be used twice in one word
- Longer words worth exponentially more
- Visual feedback: valid word glows green, invalid shakes red
- Word list shown at end of session (educational element)

#### 4. Fishing Dock - Timing/Rhythm Mechanics

**Core Gameplay**: Cast line, wait for bite, hit timing button in rhythm to reel in fish

```typescript
interface FishingConfig {
  castRange: { min: 50, max: 150 }; // pixels, affects fish quality
  biteCooldown: { min: 2, max: 8 }; // seconds between bites
  reelSequenceLength: { min: 3, max: 8 }; // timing button presses
  timingWindow: 0.3; // seconds, modified by dexterity
}
```

**Stat Effects**:
- **Stamina**: Reduces bite cooldown (more attempts per session)
- **Strength**: Larger fish worth more, require fewer perfect hits
- **Dexterity**: Timing window increases: 0.3s → 0.6s at 100 dexterity
- **Luck**: Rare fish spawn rate

**Resources Produced**:
- Common: Bass, Trout, Seaweed
- Uncommon: Salmon, Tuna, Shells
- Rare: Swordfish, Octopus, Pearls
- Very Rare: Legendary Fish variants, Perfect Pearls

**Performance Scoring**:
```typescript
score = fishCaught.reduce((sum, fish) => 
  sum + (fish.size * fish.rarity * perfectHitMultiplier), 0)
// perfectHitMultiplier: 2x if all timing hits perfect, else 1x
```

**Mechanics Details**:
- Cast by dragging to set power/angle
- Visual indicator shows fish beneath water at different depths
- Bite triggers audio/visual cue
- Reel sequence: Hit button when indicator enters "perfect" zone
- Missing too many hits causes fish to escape
- Perfect sequence (all perfect hits) = 2x fish size/quality

#### 5. Forest - Memory/Concentration Mechanics

**Core Gameplay**: Flip pairs of cards to find matches, clear all pairs

```typescript
interface MemoryConfig {
  gridSize: { width: 4, height: 4 }; // 8 pairs
  revealDuration: 2.0; // seconds, modified by perception
  moveLimit: 30; // attempts, modified by stamina
}
```

**Stat Effects**:
- **Stamina**: +2 moves per 20 stat points (30 → 40 moves at 100)
- **Perception**: Reveal duration: 2.0s → 3.5s at 100 perception
- **Luck**: Chance for "hint" after failed match (reveals one unmatched pair briefly)

**Resources Produced**:
- Common: Mushrooms (common), Berries, Herbs (common)
- Uncommon: Rare Mushrooms, Medicinal Herbs
- Rare: Truffles (wild), Rare Berries, Special Herbs
- Very Rare: Legendary Mushrooms, Ancient Herbs

**Performance Scoring**:
```typescript
score = (pairsMatched * 100) - (moves * 5) + (streakBonus)
// streakBonus: +50 per consecutive match without failure
```

**Mechanics Details**:
- Cards flip with animation
- Failed match: Cards flip back after brief reveal
- Successful match: Cards remain face-up
- All pairs matched = win
- Running out of moves = partial credit based on pairs found
- Memory aid: Distinct visual designs for each resource type

#### 6. Studio - Pattern Puzzle Mechanics

**Core Gameplay**: Replicate a pattern by placing colored shapes on canvas

```typescript
interface PatternPuzzleConfig {
  canvasSize: { width: 8, height: 8 };
  shapeTypes: ['circle', 'square', 'triangle', 'star'];
  colorPalette: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
  timeLimit: 90; // seconds
  patternComplexity: { min: 8, max: 24 }; // shapes per pattern
}
```

**Stat Effects**:
- **Perception**: Target pattern becomes clearer (less transparency at 70+)
- **Dexterity**: Placement snapping assistance, easier fine control
- **Luck**: Bonus points for perfect placements (exact pixel match)

**Resources Produced**:
- Common: Charcoal, Basic Pigments, Canvas
- Uncommon: Quality Brushes, Rare Pigments, Frames
- Rare: Masterwork Canvas, Exotic Pigments, Art Supplies
- Very Rare: Legendary Art Supplies, Inspiration Tokens, Perfect Gifts

**Performance Scoring**:
```typescript
score = (correctPlacements * accuracy) + (timeBonus) + (perfectBonus)
// accuracy: How close each shape is to target (pixel distance)
// timeBonus: More points for faster completion
// perfectBonus: +200 for all shapes within 5px of target
```

**Mechanics Details**:
- Target pattern shown semi-transparently as guide
- Player selects shape and color from palette
- Tap/click canvas to place shape
- Drag placed shapes to adjust position
- "Check" button compares against target
- Feedback: Green glow = correct, red outline = incorrect/misplaced



### Garden Selective Breeding System

**Design Philosophy**: Optional depth for engaged players without gating progression. Store-bought seeds provide adequate resources; bred seeds provide optimization opportunities.

#### Crop Attribute System

Each seed (store-bought or harvested) has these attributes:

```typescript
interface SeedAttributes {
  variety: string;           // e.g., "Tomato", "Carrot"
  yieldMultiplier: number;   // 0.8 to 1.5 (store = 1.0)
  growthTime: number;        // 8 to 12 seconds (store = 10s)
  visualVariant: number;     // 0-7 (cosmetic only)
  rgbTint: { r: number, g: number, b: number }; // 0-255 each
  generation: number;        // Breeding depth tracker
  parentIds?: [string, string]; // UUID references
}
```

**Store-Bought Seeds**:
- Cost: 10-50 coins depending on variety
- Always consistent attributes: yieldMultiplier = 1.0, growthTime = 10s, visual = 0, tint = base color
- Unlimited supply
- Reliable baseline for casual players

**Harvested Seeds**:
- Obtained: 1-3 seeds per crop harvested
- Attributes determined by parent plant + randomization
- Can be replanted for selective breeding
- Can be sold for coins (50-200 depending on attributes)

#### Inheritance Formula

When a crop is harvested, produced seeds inherit attributes with variation:

```typescript
function generateHarvestedSeeds(parentSeed: SeedAttributes, luck: number): SeedAttributes[] {
  const seedCount = randomInt(1, 3); // 1-3 seeds per harvest
  const seeds: SeedAttributes[] = [];
  
  for (let i = 0; i < seedCount; i++) {
    seeds.push({
      variety: parentSeed.variety, // Always same variety
      yieldMultiplier: clamp(
        parentSeed.yieldMultiplier + randomFloat(-0.1, 0.15),
        0.8, 
        1.5
      ),
      growthTime: clamp(
        parentSeed.growthTime + randomFloat(-1, 1),
        8,
        12
      ),
      visualVariant: Math.random() < 0.1 ? randomInt(0, 7) : parentSeed.visualVariant,
      rgbTint: {
        r: clamp(parentSeed.rgbTint.r + randomInt(-20, 20), 0, 255),
        g: clamp(parentSeed.rgbTint.g + randomInt(-20, 20), 0, 255),
        b: clamp(parentSeed.rgbTint.b + randomInt(-20, 20), 0, 255)
      },
      generation: parentSeed.generation + 1,
      parentIds: [parentSeed.id, parentSeed.id] // Self-pollination
    });
  }
  
  // Luck affects chance for better attributes
  if (Math.random() < luck / 100) {
    // One "lucky" seed with enhanced stats
    const luckyIndex = randomInt(0, seedCount - 1);
    seeds[luckyIndex].yieldMultiplier = clamp(
      seeds[luckyIndex].yieldMultiplier + 0.1,
      0.8,
      1.5
    );
  }
  
  return seeds;
}
```

#### Breeding Strategy

**Optimal Breeding Path** (for dedicated players):
1. **Generation 1**: Plant store seeds, harvest, keep seeds with yieldMultiplier > 1.1
2. **Generation 2**: Plant best Gen 1 seeds, harvest, keep seeds with yieldMultiplier > 1.2
3. **Generation 3-5**: Continue selecting highest yield seeds each generation
4. **Target**: yieldMultiplier 1.4-1.5 achievable by generation 5-7

**Yield Comparison**:
- Store seed (1.0x): 100% baseline resource yield
- Good bred seed (1.3x): 30% more resources per harvest
- Perfect bred seed (1.5x): 50% more resources per harvest

**Time Investment**: 
- Casual player using only store seeds: Adequate resources for all content
- Dedicated breeder: 2-3 hours breeding to reach 1.4x+ yields (15% of game time)
- Benefit: More efficient resource gathering, faster quest completion, flex factor

#### RGB Color Breeding

Cosmetic-only system for players who enjoy collecting variants:

**Mechanic**: 
- Each seed has RGB values (0-255) for each channel
- Harvested seeds' RGB values drift ±20 from parent
- Breeding toward specific colors (pure red, purple, etc.) requires multiple generations
- No gameplay impact, purely aesthetic

**Display**:
- Mature crops show tint as color overlay on sprite
- Seeds show small color indicator in inventory
- Garden plot shows color variety creates visual "garden art"

**Collectibility**:
- No completionist goal (infinite combinations possible)
- Optional personal goals: "Create a pure blue tomato garden"
- Screenshot-worthy aesthetic achievement

#### Seed Storage and Management

```typescript
interface SeedInventory {
  seeds: Map<string, SeedAttributes[]>; // Keyed by variety
  favorites: string[]; // Seed IDs marked for breeding
  sortBy: 'yield' | 'growth' | 'generation' | 'color';
}
```

**Inventory UI**:
- Separate "Seeds" tab in inventory
- Sort and filter options: by variety, yield, generation
- Mark seeds as "favorite" to prevent accidental selling
- Batch sell: "Sell all non-favorite Gen 1 seeds"
- Comparison view: Side-by-side stat comparison

**Storage Limit**: Unlimited (per core design), but UI encourages occasional cleanup via sell prompts

### Performance-Based Reward Tier System

Universal system applied to all mini-games (except archaeology, which has separate artifact drop system).

#### Tier Calculation

```typescript
interface RewardTier {
  name: string;
  threshold: { min: number, max: number }; // Percent
  resources: ResourceDrop[];
  guaranteedCommon: number;
}

const REWARD_TIERS: RewardTier[] = [
  {
    name: 'Accessibility Floor',
    threshold: { min: 0, max: 30 },
    guaranteedCommon: 2,
    resources: [
      { type: 'common', count: { min: 1, max: 3 }, chance: 1.0 },
    ]
  },
  {
    name: 'Adequate Performance',
    threshold: { min: 31, max: 60 },
    guaranteedCommon: 0,
    resources: [
      { type: 'common', count: { min: 3, max: 5 }, chance: 1.0 },
      { type: 'uncommon', count: { min: 1, max: 2 }, chance: 0.5 },
    ]
  },
  {
    name: 'Good Performance',
    threshold: { min: 61, max: 85 },
    guaranteedCommon: 0,
    resources: [
      { type: 'common', count: { min: 4, max: 7 }, chance: 1.0 },
      { type: 'uncommon', count: { min: 2, max: 4 }, chance: 1.0 },
      { type: 'rare', count: { min: 1, max: 2 }, chance: 0.3 },
    ]
  },
  {
    name: 'Excellent Performance',
    threshold: { min: 86, max: 100 },
    guaranteedCommon: 0,
    resources: [
      { type: 'common', count: { min: 6, max: 10 }, chance: 1.0 },
      { type: 'uncommon', count: { min: 4, max: 6 }, chance: 1.0 },
      { type: 'rare', count: { min: 2, max: 4 }, chance: 1.0 },
      { type: 'very_rare', count: { min: 1, max: 2 }, chance: 0.2 + (luck / 500) },
    ]
  }
];

function calculateRewardTier(
  normalizedScore: number, 
  location: string,
  playerStats: PlayerStats
): ResourceDrop[] {
  const percentage = normalizedScore * 100;
  const tier = REWARD_TIERS.find(t => 
    percentage >= t.threshold.min && percentage <= t.threshold.max
  );
  
  return generateRewards(tier, location, playerStats.luck);
}
```

#### Score Normalization Per Mini-Game

Each mini-game defines expected performance ranges:

```typescript
const SCORE_NORMALIZATION: Record<string, { min: number, max: number }> = {
  'mine': { min: 0, max: 5000 },       // Match-3 score range
  'garden': { min: 0, max: 1500 },     // Crops harvested * quality
  'library': { min: 0, max: 2000 },    // Word points
  'fishing_dock': { min: 0, max: 3000 }, // Fish quality scores
  'forest': { min: 0, max: 1000 },     // Memory pairs - moves
  'studio': { min: 0, max: 2500 },     // Pattern accuracy score
};

function normalizeScore(rawScore: number, location: string): number {
  const range = SCORE_NORMALIZATION[location];
  return clamp((rawScore - range.min) / (range.max - range.min), 0, 1);
}
```

**Tuning Philosophy**:
- Accessibility Floor (0-30%): Achievable even with poor play, guarantees progress
- Adequate (31-60%): Achievable with basic understanding of mechanics
- Good (61-85%): Requires upgraded stats OR skill improvement
- Excellent (86-100%): Requires high stats AND skill mastery



### Relationship System Architecture

#### Relationship Progression Pacing

**Target**: 15-20 hour completion includes maxing all Mentor NPCs (level 6) and optionally one Romance NPC (level 9+)

**Progression Formula**:

```typescript
interface RelationshipLevel {
  level: number;
  pointsRequired: number;
  totalPointsFromStart: number;
}

// Mentor NPC levels (cap at 6)
const MENTOR_LEVELS: RelationshipLevel[] = [
  { level: 0, pointsRequired: 0, totalPointsFromStart: 0 },      // Stranger
  { level: 1, pointsRequired: 100, totalPointsFromStart: 100 },
  { level: 2, pointsRequired: 150, totalPointsFromStart: 250 },  // Friend
  { level: 3, pointsRequired: 200, totalPointsFromStart: 450 },
  { level: 4, pointsRequired: 250, totalPointsFromStart: 700 },  // Close Friend
  { level: 5, pointsRequired: 300, totalPointsFromStart: 1000 },
  { level: 6, pointsRequired: 350, totalPointsFromStart: 1350 }, // Respected Elder (cap)
];

// Romance NPC levels (can reach 9+)
const ROMANCE_LEVELS: RelationshipLevel[] = [
  { level: 0, pointsRequired: 0, totalPointsFromStart: 0 },      // Stranger
  { level: 1, pointsRequired: 100, totalPointsFromStart: 100 },
  { level: 2, pointsRequired: 150, totalPointsFromStart: 250 },
  { level: 3, pointsRequired: 200, totalPointsFromStart: 450 },
  { level: 4, pointsRequired: 250, totalPointsFromStart: 700 },  // Friend
  { level: 5, pointsRequired: 300, totalPointsFromStart: 1000 }, // Close Friend
  { level: 6, pointsRequired: 400, totalPointsFromStart: 1400 }, // Romantic Interest
  { level: 7, pointsRequired: 400, totalPointsFromStart: 1800 }, // Romantic Interest
  { level: 8, pointsRequired: 400, totalPointsFromStart: 2200 }, // Romantic Interest
  { level: 9, pointsRequired: 500, totalPointsFromStart: 2700 }, // Partner
  { level: 10, pointsRequired: 500, totalPointsFromStart: 3200 }, // Partner+
];
```

**Point Sources**:

| Action | Base Points | Notes |
|--------|-------------|-------|
| Gift (loved) | 20 | First per day, full value |
| Gift (loved) | 10 | Second per day, 50% fatigue |
| Gift (loved) | 2 | Third+ per day, 10% fatigue |
| Gift (liked) | 10 | Same fatigue pattern |
| Gift (neutral) | 5 | Same fatigue pattern |
| Gift (disliked) | 0 or -5 | Potentially negative |
| Quest completion (small) | 50 | Tutorial/fetch quests |
| Quest completion (medium) | 100 | Multi-step quests |
| Quest completion (large) | 200 | Quest arc completion |
| Dialogue choice (rare) | 5-10 | Certain dialogue options |

**Progression Math** (Mentor NPC to level 6):
- Total points needed: 1350
- Gift strategy (loved gifts daily): 20 pts/day = 68 days
- Gift + quest strategy: 20 pts gift + ~150 pts quests/week = ~7 weeks
- Balanced gameplay: 10-12 in-game weeks (2-3 hours real time per NPC)
- All 6 Mentor NPCs: 12-18 hours

**Romance NPC to Partner (level 9)**:
- Total points needed: 2700
- Requires BOTH points AND milestones (personal quests, special gifts)
- Estimated: 4-6 hours per Romance NPC
- Pursuing one to Partner: feasible within 15-20 hour target

#### Relationship Benefits By Level

**Mentor NPCs**:

| Level | Points | Benefits |
|-------|--------|----------|
| 0 (Stranger) | 0 | Normal Play count: 5, base drop rates, no crafting |
| 1 | 100 | Normal Play +2 (7 total) |
| 2 (Friend) | 250 | Unlock new resource types, improved drop rate (+10%) |
| 3 | 450 | Normal Play +2 (9 total), drop rate +15% |
| 4 (Close Friend) | 700 | Special rare resources unlocked, reduced diminishing returns (50%→60% instead of 50%) |
| 5 | 1000 | Normal Play +3 (12 total), drop rate +20%, better crafting quality |
| 6 (Respected Elder) | 1350 | Maximum benefits, Normal Play +3 (15 total), drop rate +25%, best crafting recipes |

**Romance NPCs**:

| Level | Points | Benefits |
|-------|--------|----------|
| 0-3 (Stranger/Early Friend) | 0-450 | Generic friendly dialogue |
| 4 (Friend) | 700 | Friendship dialogue, +5% performance bonus at related location |
| 5 (Close Friend) | 1000 | Deeper personal dialogue, +10% performance bonus |
| 6-8 (Romantic Interest) | 1400-2200 | Romance dialogue, cosmetic outfit unlocks, cross-NPC references, +15% bonus |
| 9+ (Partner) | 2700+ | Special cutscenes, exclusive cosmetics, companion presence at locations, +20% bonus |

**Performance Bonus** (Romance NPCs):
- Applied as score multiplier: `finalScore = rawScore * (1 + bonus)`
- Noticeably smaller than Mentor NPC benefits (which affect drop rates and play counts)
- Example: 15% bonus moves 1000 score → 1150 score (may shift reward tier)

### Dialogue System Implementation

#### JSON Dialogue Structure

```typescript
interface DialogueFile {
  npcId: string;
  dialogueNodes: Record<string, DialogueNode>;
  defaultNodeId: string;
}

interface DialogueNode {
  id: string;
  conditions?: DialogueCondition[];
  text: string;                    // Dialogue text with {{variable}} support
  characterPortrait?: string;      // Portrait sprite key
  choices?: DialogueChoice[];
  nextNodeId?: string;            // Auto-advance if no choices
  effects?: DialogueEffect[];
}

interface DialogueCondition {
  type: 'relationship' | 'quest_flag' | 'inventory' | 'stat' | 'time' | 'other_npc';
  operator: '==' | '!=' | '>=' | '<=' | '>' | '<' | 'has' | 'not_has';
  target: string;                 // What to check
  value: any;                     // Expected value
}

interface DialogueChoice {
  text: string;
  conditions?: DialogueCondition[];
  nextNodeId: string;
  effects?: DialogueEffect[];
}

interface DialogueEffect {
  type: 'set_flag' | 'modify_relationship' | 'give_item' | 'take_item' | 'start_quest' | 'unlock_feature';
  target: string;
  value: any;
}
```

#### Example Dialogue File

```json
{
  "npcId": "blacksmith_bjorn",
  "defaultNodeId": "greeting_stranger",
  "dialogueNodes": {
    "greeting_stranger": {
      "id": "greeting_stranger",
      "conditions": [
        { "type": "relationship", "operator": "==", "target": "blacksmith_bjorn", "value": 0 }
      ],
      "text": "Hmm? Need something, stranger? I've got work to do.",
      "characterPortrait": "bjorn_neutral",
      "choices": [
        {
          "text": "I heard you could repair tools?",
          "nextNodeId": "explain_repair",
          "effects": [
            { "type": "set_flag", "target": "bjorn_met", "value": true }
          ]
        },
        {
          "text": "Sorry to bother you.",
          "nextNodeId": "farewell",
          "effects": []
        }
      ]
    },
    "greeting_friend": {
      "id": "greeting_friend",
      "conditions": [
        { "type": "relationship", "operator": ">=", "target": "blacksmith_bjorn", "value": 2 },
        { "type": "quest_flag", "operator": "==", "target": "bjorn_quest_1_complete", "value": true }
      ],
      "text": "{{playerName}}! Good to see you. That pickaxe holding up?",
      "characterPortrait": "bjorn_happy",
      "choices": [
        {
          "text": "It's working great, thanks!",
          "nextNodeId": "menu_main",
          "effects": [
            { "type": "modify_relationship", "target": "blacksmith_bjorn", "value": 5 }
          ]
        },
        {
          "text": "Can you craft something for me?",
          "nextNodeId": "menu_crafting"
        }
      ]
    },
    "menu_main": {
      "id": "menu_main",
      "text": "What can I do for you?",
      "characterPortrait": "bjorn_neutral",
      "choices": [
        {
          "text": "I'd like to craft something.",
          "nextNodeId": "menu_crafting"
        },
        {
          "text": "Do you have any work for me?",
          "conditions": [
            { "type": "quest_flag", "operator": "!=", "target": "bjorn_quest_2_active", "value": true }
          ],
          "nextNodeId": "quest_offer",
          "effects": [
            { "type": "start_quest", "target": "bjorn_quest_2", "value": true }
          ]
        },
        {
          "text": "Just wanted to chat.",
          "nextNodeId": "casual_chat"
        },
        {
          "text": "I'll see you later.",
          "nextNodeId": "farewell"
        }
      ]
    },
    "farewell": {
      "id": "farewell",
      "text": "Aye, take care out there.",
      "characterPortrait": "bjorn_neutral",
      "nextNodeId": null
    }
  }
}
```

#### Dialogue Manager Implementation

```typescript
class DialogueManager {
  private dialogueFiles: Map<string, DialogueFile> = new Map();
  private currentFile: DialogueFile | null = null;
  private currentNode: DialogueNode | null = null;
  private gameState: GameStateManager;
  
  async loadDialogue(npcId: string): Promise<void> {
    if (this.dialogueFiles.has(npcId)) {
      this.currentFile = this.dialogueFiles.get(npcId)!;
    } else {
      const response = await fetch(`dialogues/npcs/${npcId}.json`);
      const file: DialogueFile = await response.json();
      this.dialogueFiles.set(npcId, file);
      this.currentFile = file;
    }
  }
  
  startDialogue(npcId: string): DialogueNode {
    this.currentNode = this.getFirstValidNode();
    return this.currentNode;
  }
  
  private getFirstValidNode(): DialogueNode {
    // Priority order:
    // 1. Quest-related nodes (flags like "quest_urgent")
    // 2. Relationship-specific nodes (highest level match)
    // 3. Default node
    
    const allNodes = Object.values(this.currentFile!.dialogueNodes);
    
    // Sort by priority (quest flags > relationship level > default)
    const sortedNodes = allNodes
      .filter(node => this.checkConditions(node.conditions))
      .sort((a, b) => this.nodePriority(b) - this.nodePriority(a));
    
    return sortedNodes[0] || this.currentFile!.dialogueNodes[this.currentFile!.defaultNodeId];
  }
  
  private nodePriority(node: DialogueNode): number {
    if (!node.conditions) return 0;
    
    let priority = 0;
    for (const condition of node.conditions) {
      if (condition.type === 'quest_flag' && condition.target.includes('urgent')) {
        priority += 100;
      } else if (condition.type === 'quest_flag') {
        priority += 50;
      } else if (condition.type === 'relationship') {
        priority += Number(condition.value) || 0;
      }
    }
    return priority;
  }
  
  checkConditions(conditions?: DialogueCondition[]): boolean {
    if (!conditions || conditions.length === 0) return true;
    
    return conditions.every(condition => this.checkCondition(condition));
  }
  
  private checkCondition(condition: DialogueCondition): boolean {
    const actualValue = this.getConditionValue(condition.type, condition.target);
    
    switch (condition.operator) {
      case '==': return actualValue === condition.value;
      case '!=': return actualValue !== condition.value;
      case '>=': return actualValue >= condition.value;
      case '<=': return actualValue <= condition.value;
      case '>': return actualValue > condition.value;
      case '<': return actualValue < condition.value;
      case 'has': return this.hasItem(condition.target);
      case 'not_has': return !this.hasItem(condition.target);
      default: return false;
    }
  }
  
  private getConditionValue(type: string, target: string): any {
    switch (type) {
      case 'relationship':
        return this.gameState.getRelationshipLevel(target);
      case 'quest_flag':
        return this.gameState.getQuestFlag(target);
      case 'stat':
        return this.gameState.getPlayerStats()[target as keyof PlayerStats];
      case 'inventory':
        return this.gameState.getInventory().getItemCount(target);
      case 'other_npc':
        return this.gameState.getRelationshipLevel(target);
      default:
        return null;
    }
  }
  
  selectChoice(choiceIndex: number): DialogueNode | null {
    if (!this.currentNode || !this.currentNode.choices) return null;
    
    const choice = this.currentNode.choices[choiceIndex];
    if (!this.checkConditions(choice.conditions)) return null;
    
    // Apply choice effects
    this.applyEffects(choice.effects);
    
    // Transition to next node
    if (choice.nextNodeId === null) return null;
    this.currentNode = this.currentFile!.dialogueNodes[choice.nextNodeId];
    return this.currentNode;
  }
  
  private applyEffects(effects?: DialogueEffect[]): void {
    if (!effects) return;
    
    for (const effect of effects) {
      switch (effect.type) {
        case 'set_flag':
          this.gameState.setQuestFlag(effect.target, effect.value);
          break;
        case 'modify_relationship':
          this.gameState.modifyRelationship(effect.target, effect.value);
          break;
        case 'give_item':
          this.gameState.getInventory().addItem(effect.target, effect.value);
          break;
        case 'take_item':
          this.gameState.getInventory().removeItem(effect.target, effect.value);
          break;
        case 'start_quest':
          this.gameState.startQuest(effect.target);
          break;
        case 'unlock_feature':
          this.gameState.unlockFeature(effect.target);
          break;
      }
    }
  }
  
  advanceDialogue(): DialogueNode | null {
    if (!this.currentNode || !this.currentNode.nextNodeId) return null;
    
    // Auto-advance if no choices
    this.applyEffects(this.currentNode.effects);
    this.currentNode = this.currentFile!.dialogueNodes[this.currentNode.nextNodeId];
    return this.currentNode;
  }
}
```

#### Condition Evaluation Order

1. **Quest-urgent flags** (priority: 100) - Time-sensitive quest dialogue
2. **Quest flags** (priority: 50) - Active quest dialogue
3. **Relationship level** (priority: level value) - Higher relationships matched first
4. **Other conditions** (priority: 0) - Inventory, stats, time, etc.
5. **Default node** (priority: -1) - Fallback when no conditions match

This ensures urgent quests always take precedence, followed by relationship-appropriate greetings.



## Tutorial Quest Chain

The tutorial introduces core gameplay systems through a structured quest sequence that establishes the quest → resource → craft → unlock pattern central to the game.

### Tutorial Flow Overview

**Design Philosophy**: Tutorial is disguised as natural story progression. The player inherits a home and wants to start gardening, but discovers their tools are broken—creating organic motivation to learn the core loop.

**Duration**: 20-30 minutes for complete tutorial sequence

**Unlocks**: By tutorial end, player has access to Mine, Garden, and one additional location (Library or Fishing Dock)

### Step-by-Step Tutorial Quest Sequence

#### Step 1: Arrival at Inherited Home

**Scene**: Player character arrives at a cozy but slightly worn family home

**Narrative**: 
*"You've inherited your grandparent's home in this peaceful town. Time to start a new life! The garden out back looks perfect for growing vegetables..."*

**UI Action**: 
- Display welcome message with character portrait (player avatar)
- Highlight "Garden" button in Town Hub (glowing indicator)
- Player taps Garden button

**Outcome**: Player transitions to Garden scene

---

#### Step 2: Discovery - Tools Are Broken

**Scene**: Garden location, overgrown and neglected

**Narrative**:
*"The garden is overgrown, but you're eager to start. You reach for the old hoe leaning against the shed..."*

[Player taps on tool shed]

*"Oh no! The hoe is completely rusted through. The other tools aren't any better—years of neglect have taken their toll. You'll need to get these repaired or find new ones."*

**Visual**: Show broken/rusted tools with "X" marks overlay

**UI Action**:
- Display broken tool icons
- New quest appears: "Tool Trouble" - Find someone who can help with broken tools
- Town Hub button highlights with "!" indicator

**Outcome**: Garden remains locked (grayed out) until tools obtained

---

#### Step 3: Meet the Blacksmith (Bjorn)

**Scene**: Mine location (Blacksmith's workshop is here)

**Narrative & Dialogue**:

*[Player arrives at the Mine. A burly, bearded man in his 50s is working at an anvil]*

**Bjorn**: "Afternoon! Haven't seen you around before. New to town?"

**Player**: [Choices appear]
- → "I just inherited the old house on Maple Street."
- → "Yes, I'm hoping to start a new life here."

**Bjorn**: "Ah! The old homestead. Your grandparents were good people. I'm Bjorn, the town blacksmith. What brings you to the mine?"

**Player**: [Automatic response]
"I found some old gardening tools, but they're completely rusted through. Can you help?"

**Bjorn**: "Hmm, let me see... [examines tools] Yeah, these are beyond repair. I can forge you a new hoe—copper quality, sturdy enough for starting out. Problem is..."

[Bjorn gestures to nearly empty ore bins]

**Bjorn**: "I'm running low on copper ore. Been meaning to do a mining run myself, but the forge keeps me busy. Tell you what—if you can bring me 2 copper ore from the mine, I'll craft you that hoe. Deal?"

**Player**: [Choices]
- → "Deal! How do I mine for ore?" [Tutorial hint]
- → "I've never mined before..." [Tutorial hint]
- → "Sounds fair!" [Skip explicit tutorial]

**Bjorn**: "Ha! Everyone starts somewhere. The mine's right through that tunnel. You'll find copper veins near the surface—just match three or more of the same ore type to collect them. Bring me 2 copper ore and we're in business!"

**Quest Update**: "Tool Trouble" → "Gather 2 Copper Ore"

**UI Action**:
- New objective marker: "Mine: Gather Copper Ore (0/2)"
- "Mine Mini-Game" button becomes available and highlighted
- Relationship meter appears for Bjorn (currently at 0, Stranger level)

**Outcome**: Mine mini-game unlocked

---

#### Step 4: First Mini-Game - Mining Tutorial

**Scene**: Match-3 Mining Mini-Game

**Tutorial Overlay** (first-time only):

*"Welcome to the Mine! Match 3 or more identical ore tiles by swapping adjacent pieces."*

[Highlight two adjacent copper tiles]

*"Tap one tile, then tap an adjacent tile to swap them."*

[Player performs first swap]

*"Great! When you match 3+, those ores are collected. Keep going!"*

[Tutorial fades after 2-3 matches]

**Gameplay**:
- Player plays simplified match-3 (8x8 grid, 20 moves, only copper/iron/stone appear)
- Guaranteed to collect at least 2 copper ore (accessibility floor ensures success)
- Performance determines additional resources (likely 3-5 copper + some iron)

**End of Mini-Game**:

*"Mining complete! You collected 4 Copper Ore, 2 Iron Ore, and 1 Coal."*

**UI Action**:
- Resources added to inventory (first time seeing inventory UI)
- Brief inventory tutorial tooltip: "Resources are stored here. You'll use them for quests and crafting!"
- Quest marker updates: "Tool Trouble: Return to Bjorn (2/2 Copper Ore)"

**Outcome**: Player has copper ore, returns to Bjorn

---

#### Step 5: Crafting Your First Tool

**Scene**: Back at Blacksmith (Mine location, Bjorn NPC)

**Dialogue**:

**Bjorn**: "You're back! And with copper ore—nicely done! Let me take a look..."

[Bjorn examines the ore]

**Bjorn**: "Good quality stuff. Alright, I'll get to work. This won't take long."

**Crafting Animation**:
- Bjorn walks to anvil
- Hammer sound effects, sparks fly
- 3-second crafting animation

**Bjorn**: "There you go—one Copper Hoe, fresh from the forge! This'll get your garden going. Take care of it and it'll last you a good while."

**UI Action**:
- Inventory updated: -2 Copper Ore
- New item received: **Copper Hoe** (Tool, Garden equipment)
- Tool automatically equipped for Garden location
- Crafting system tutorial tooltip: "Mentor NPCs can craft items if you bring them the right resources!"
- Bjorn relationship increases: +50 points (Quest reward)
- Relationship meter animates: Stranger → partway to Friend (50/250 progress)

**Bjorn**: "Your grandparents' garden should be perfect for growing vegetables now. Good luck with it! And hey—if you need more tools or better equipment, you know where to find me. Just bring the materials."

**Quest Complete**: "Tool Trouble" ✓

**Rewards**:
- Copper Hoe (equipped)
- +50 Relationship with Bjorn
- Garden location unlocked

**Outcome**: Player can now access Garden mini-game

---

#### Step 6: Garden Unlocked - First Harvest

**Scene**: Garden location (now accessible)

**Narrative**:

*"With your new hoe in hand, you return to the garden. Time to start planting!"*

**Garden Tutorial Overlay**:

*"Welcome to your Garden! Plant seeds in the plots, wait for them to grow, then harvest resources."*

[Highlight seed shop button]

*"First, buy some seeds. Tap the shop button."*

**Seed Shop Interface** (simplified for tutorial):
- Carrot Seeds: 10 coins each (player has 50 starting coins)
- Tomato Seeds: 15 coins each
- Lettuce Seeds: 10 coins each

**Tutorial continues**:
*"Buy 4 Carrot Seeds."*

[Player purchases seeds]

*"Now tap an empty plot, then select a seed to plant."*

[Player plants first seed]

*"Great! Plants grow over time—but we'll speed things up for you right now..."*

[Time acceleration: seeds grow through stages in 5 seconds each: seed → sprout → growing → mature]

*"Your carrots are ready to harvest! Tap the mature plants."*

[Player harvests]

**Harvest Results**:
- +3 Carrots (resources)
- +1 Carrot Seed (variable attributes - first exposure to breeding mechanic, but not explained yet)

*"You harvested 3 Carrots! You also got a seed back—you can replant these to grow more crops."*

**UI Action**:
- Quest complete: "Getting Started" ✓
- New quest appears: "Meet Your Neighbors" - Visit the Library or Fishing Dock
- Town Hub updates: Library and Fishing Dock now visible (choose one)

**Outcome**: Tutorial core loop established. Player understands: Quest → Resource gathering (mini-game) → Crafting → Unlock

---

### Tutorial Quest Chain Summary

**What the Player Learns**:
1. **Navigation**: Town Hub is central menu for visiting locations
2. **Quest System**: NPCs give quests that require resources or actions
3. **Mini-Games**: Each location has unique resource-gathering gameplay
4. **Resources & Inventory**: Collected items stored for use in quests/crafting
5. **Crafting**: Mentor NPCs transform resources into useful items (tools, consumables, gifts)
6. **Relationships**: Helping NPCs increases relationship meters
7. **Progression**: Better tools → Better performance → Unlock new locations

**Locations Unlocked by Tutorial End**:
- ✓ Mine (Match-3)
- ✓ Garden (Planting/Harvesting)
- ✓ Library OR Fishing Dock (player choice)

**NPCs Introduced**:
- ✓ Bjorn (Blacksmith, Mentor NPC)
- ✓ Brief mention of other townspeople (sets up exploration)

**Time to Complete**: 20-30 minutes

**Key Pattern Established**: 
*Quest → Resource Gathering (Mini-Game) → Crafting → Unlock → Repeat*

This pattern repeats throughout the game as players unlock remaining locations (Forest, Studio, Dig Sites) and deepen relationships with all NPCs.

---



## Crafting Recipes

The crafting system allows Mentor NPCs to combine resources into three categories: **Tools**, **Consumables**, and **Gift Items**. All crafting is performed by specific Mentor NPCs at their locations.

### Crafting System Overview

**How Crafting Works**:
1. Player visits a Mentor NPC's location
2. Opens crafting menu (dialogue option: "Can you craft something for me?")
3. Selects recipe from available list
4. If player has required resources, crafting completes instantly
5. Resources deducted, crafted item added to inventory

**Crafting Unlocks**:
- **Level 0-1 (Stranger)**: Basic recipes only
- **Level 2+ (Friend)**: Tier 2 recipes unlock
- **Level 4+ (Close Friend)**: Tier 3 recipes unlock
- **Level 6 (Respected Elder)**: All recipes available, including special items

### Tools - Permanent Equipment Upgrades

Tools are permanent upgrades that improve mini-game performance. Each resource-gathering location has an associated tool. Only one tool per location can be equipped at a time.

**Crafted By**: Bjorn (Blacksmith) at Mine location

#### Tier 1 Tools - Copper (Early Game)

**Unlock**: Available from game start (Bjorn Level 0+)
**Cost**: 2 Copper Ore each
**Stats**: +5 to relevant mini-game performance stat

| Tool | Location | Effect |
|------|----------|--------|
| **Copper Pickaxe** | Mine | +5 Strength (better ore yields in match-3) |
| **Copper Hoe** | Garden | +5 Stamina (2 additional plot slots) |
| **Copper Fishing Rod** | Fishing Dock | +5 Dexterity (wider timing window) |
| **Copper Reading Glass** | Library | +5 Perception (longer word hint duration) |
| **Copper Foraging Basket** | Forest | +5 Stamina (2 additional moves in memory game) |
| **Copper Brush Set** | Studio | +5 Perception (clearer pattern overlay) |

**Design Note**: Copper Hoe is crafted during tutorial. Others become available as locations unlock.

---

#### Tier 2 Tools - Iron (Mid Game)

**Unlock**: Bjorn Level 2+ (Friend)
**Cost**: 5 Iron Ore + 3 Coal each
**Stats**: +10 to relevant stat (replaces Tier 1 tool)

| Tool | Location | Effect |
|------|----------|--------|
| **Iron Pickaxe** | Mine | +10 Strength + 10% rare ore drop rate boost |
| **Iron Hoe** | Garden | +10 Stamina (4 additional plot slots) |
| **Iron Fishing Rod** | Fishing Dock | +10 Dexterity + faster bite rate |
| **Iron Reading Glass** | Library | +10 Perception + rare book drop boost |
| **Iron Foraging Basket** | Forest | +10 Stamina + rare mushroom chance boost |
| **Iron Brush Set** | Studio | +10 Perception + precision snap-to-grid |

**Progression**: Players typically craft Iron tools around 4-6 hours into gameplay.

---

#### Tier 3 Tools - Silver (Late Game)

**Unlock**: Bjorn Level 4+ (Close Friend)
**Cost**: 8 Silver Ore + 5 Iron Ore + 2 Gems each
**Stats**: +15 to relevant stat + significant bonus

| Tool | Location | Effect |
|------|----------|--------|
| **Silver Pickaxe** | Mine | +15 Strength + 25% rare ore boost + chance for bonus moves |
| **Silver Hoe** | Garden | +15 Stamina (6 additional plots) + seeds always yield 2-3 (not 1-3) |
| **Silver Fishing Rod** | Fishing Dock | +15 Dexterity + perfect catch bonus: 3x fish size |
| **Silver Reading Glass** | Library | +15 Perception + reveals all 4+ letter words |
| **Silver Foraging Basket** | Forest | +15 Stamina + truffle chance significantly increased |
| **Silver Brush Set** | Studio | +15 Perception + "undo last placement" feature unlocked |

**Progression**: Players craft Silver tools around 10-12 hours, approaching endgame.

---

#### Tier 4 Tools - Gold (Endgame)

**Unlock**: Bjorn Level 6 (Respected Elder)
**Cost**: 10 Gold Ore + 8 Silver Ore + 5 Gems + 1 Perfect Pearl each
**Stats**: +20 to relevant stat + premium bonuses

| Tool | Location | Effect |
|------|----------|--------|
| **Gold Pickaxe** | Mine | +20 Strength + 50% rare ore boost + special tiles spawn 50% more |
| **Gold Hoe** | Garden | +20 Stamina (8 additional plots) + crop growth time -20% |
| **Gold Fishing Rod** | Fishing Dock | +20 Dexterity + legendary fish unlocked |
| **Gold Reading Glass** | Library | +20 Perception + bonus points for all 5+ letter words doubled |
| **Gold Foraging Basket** | Forest | +20 Stamina + guaranteed rare resource every session |
| **Gold Brush Set** | Studio | +20 Perception + pattern complexity hints + time limit +30s |

**Progression**: Gold tools are endgame rewards, crafted around 15+ hours. Requires rare resources from late-game quests.

---

### Consumables - Temporary Stat Boosts

Consumables provide temporary stat increases that last for 3-5 mini-game sessions. Multiple consumables can be active simultaneously.

**Crafted By**: Various Mentor NPCs based on specialty

#### Food Items (Crafted by Rosemary - Garden & Marina - Fishing Dock)

**Unlock**: Rosemary/Marina Level 1+

| Item | Crafter | Resources Required | Effect | Duration |
|------|---------|-------------------|--------|----------|
| **Carrot Soup** | Rosemary | 3 Carrots | +5 Stamina | 3 sessions |
| **Hearty Stew** | Rosemary | 5 Vegetables (any) + 1 Herb | +10 Stamina | 5 sessions |
| **Grilled Fish** | Marina | 3 Fish (any) | +5 Strength | 3 sessions |
| **Seafood Platter** | Marina | 2 Salmon + 2 Tuna + 3 Shells | +10 Strength | 5 sessions |
| **Berry Tart** | Rosemary | 5 Berries + 2 Vegetables | +5 Dexterity | 3 sessions |
| **Truffle Risotto** | Rosemary | 2 Truffles + 3 Mushrooms + 2 Herbs | +15 Perception | 5 sessions |

**Usage**: Consumables are used before starting a mini-game session. Effect counter decreases after each session.

---

#### Potions (Crafted by Rosemary - Garden & Finn - Forest)

**Unlock**: Level 2+ (Friend)

| Item | Crafter | Resources Required | Effect | Duration |
|------|---------|-------------------|--------|----------|
| **Focus Potion** | Rosemary | 2 Rare Herbs + 1 Mushroom | +8 Perception | 4 sessions |
| **Strength Tonic** | Finn | 3 Rare Mushrooms + 2 Berries | +8 Strength | 4 sessions |
| **Stamina Elixir** | Rosemary | 3 Herbs + 2 Rare Flowers | +8 Stamina | 4 sessions |
| **Lucky Charm Brew** | Finn | 1 Truffle + 2 Rare Berries + 1 Special Herb | +10 Luck | 5 sessions |
| **Dexterity Draught** | Finn | 2 Special Herbs + 3 Rare Mushrooms | +8 Dexterity | 4 sessions |

**Special Potions** (Unlock: Level 4+):

| Item | Crafter | Resources Required | Effect | Duration |
|------|---------|-------------------|--------|----------|
| **Master's Elixir** | Rosemary | 1 Legendary Herb + 2 Perfect Pearls + 3 Gems | +15 to ALL stats | 3 sessions |
| **Fortune's Favor** | Finn | 2 Legendary Mushrooms + 3 Gems + 1 Ruby | +25 Luck | 5 sessions |

**Design Note**: Potions are more resource-intensive than food but provide better bonuses. Master's Elixir is the most valuable consumable in the game.

---

### Gift Items - Relationship Boosters

Gift Items are special crafted items with enhanced Gift_Preference ratings. Each NPC loves specific gifts. Giving loved gifts provides maximum relationship points.

**Crafted By**: Aldous (Library), Celeste (Studio), and other Mentor NPCs

#### Tier 1 Gifts - Basic (Early-Mid Game)

**Unlock**: Level 1+

| Item | Crafter | Resources Required | Loved By | Relationship Points |
|------|---------|-------------------|----------|---------------------|
| **Friendship Bracelet** | Celeste | 2 Gems + 1 Herb | All Romance NPCs | +20 (loved) |
| **Pressed Flower Book** | Aldous | 3 Rare Flowers + 2 Books | Alex/Alexis, Casey/Cameron | +20 (loved) |
| **Handmade Candle** | Celeste | 2 Rare Pigments + 2 Herbs | Rosemary, Celeste | +20 (loved) |
| **Artisan Cheese** | Marina | 5 Vegetables + 2 Herbs | Bjorn, Finn | +20 (loved) |
| **Poetry Collection** | Aldous | 3 Novels + 1 Rare Recipe | Casey/Cameron, Aldous | +20 (loved) |
| **Polished Gemstone** | Celeste | 3 Gems (same type) + 1 Coal | Bjorn, Morgan/Mercer | +20 (loved) |

---

#### Tier 2 Gifts - Special (Mid-Late Game)

**Unlock**: Level 3+

| Item | Crafter | Resources Required | Loved By | Relationship Points |
|------|---------|-------------------|----------|---------------------|
| **Ancient Artifact Replica** | Celeste | 2 Ruby + 2 Sapphire + 3 Art Supplies | Alex/Alexis | +30 (loved) |
| **Rare Book Collection** | Aldous | 3 Ancient Texts + 2 Master Recipes + 1 Legendary Tome | Casey/Cameron | +30 (loved) |
| **Wildlife Photography Set** | Celeste | 2 Legendary Art Supplies + 3 Rare Pigments | River/Riley | +30 (loved) |
| **Exotic Spice Bundle** | Marina | 2 Perfect Pearls + 5 Special Herbs + 3 Rare Mushrooms | Morgan/Mercer | +30 (loved) |
| **Master Crafted Tool** | Bjorn | 5 Gold Ore + 3 Perfect Pearls + 2 Emeralds | Bjorn, Finn | +30 (loved) |

---

#### Tier 3 Gifts - Legendary (Endgame)

**Unlock**: Level 5+
**Purpose**: Required milestones for Romance NPC progression to Partner level

| Item | Crafter | Resources Required | Loved By | Relationship Points | Special Effect |
|------|---------|-------------------|----------|---------------------|----------------|
| **Archaeologist's Dream** | Aldous | 1 artifact from each collection + 5 Gems | Alex/Alexis | +50 (loved) | Required for Partner milestone |
| **Author's Inspiration** | Celeste | 3 Legendary Tomes + 2 Inspiration Tokens + 5 Rare Pigments | Casey/Cameron | +50 (loved) | Required for Partner milestone |
| **Nature's Masterpiece** | Finn | 3 Legendary Herbs + 3 Legendary Mushrooms + 2 Perfect Pearls | River/Riley | +50 (loved) | Required for Partner milestone |
| **Traveler's Treasure** | Celeste | 5 Gold Ore + 5 Perfect Pearls + 3 of each Gem type | Morgan/Mercer | +50 (loved) | Required for Partner milestone |

**Design Note**: Legendary gifts cannot be crafted until late game and require resources from multiple locations, ensuring Partner progression is endgame content.

---

### Crafting Recipe Summary

**Total Recipes**: 70+ across all categories
- **Tools**: 24 (6 locations × 4 tiers)
- **Consumables**: 16 (10 food items + 6 potions)
- **Gift Items**: 14 (6 basic + 4 special + 4 legendary)
- **Special Items**: 16+ (quest-specific crafts, unlock when quests obtained)

**Cross-Resource Crafting**: Most advanced recipes require resources from multiple locations, encouraging players to engage with all mini-games.

**Progression**: Recipe unlocks tied to Mentor NPC relationship levels creates natural progression curve.

---



## Resource Economy

The resource economy balances acquisition, consumption, and progression to maintain engaging gameplay throughout the 15-20 hour experience.

### Resource Cost Scaling

Resources follow a tier system that mirrors tool upgrades, with costs and scarcity scaling exponentially.

#### Resource Tiers and Base Drop Rates

| Tier | Resources | Locations | Base Drop Rate* | Sessions to Gather 10 |
|------|-----------|-----------|----------------|----------------------|
| **T1 - Common** | Copper Ore, Carrots, Bass, Mushrooms (common), Charcoal, Novels | All 6 locations | 80-100% | 2-3 sessions |
| **T2 - Uncommon** | Iron Ore, Pumpkins, Salmon, Rare Mushrooms, Quality Brushes, Recipe Books | All 6 locations | 40-60% | 5-7 sessions |
| **T3 - Rare** | Silver Ore, Strawberries, Swordfish, Truffles (wild), Masterwork Canvas, Ancient Texts | All 6 locations | 15-25% | 10-15 sessions |
| **T4 - Very Rare** | Gold Ore, Rare Herbs, Legendary Fish, Legendary Mushrooms, Inspiration Tokens, Legendary Tomes | All 6 locations | 5-10% | 20-30 sessions |
| **T5 - Gems** | Ruby, Sapphire, Emerald | Mine only | 2-5% (luck-dependent) | 30-50 sessions |
| **T6 - Special** | Perfect Pearl, Special Herbs, Legendary Art Supplies | Quest rewards, very rare drops | <1% or quest-only | Quest rewards |

*Base drop rates assume "Good Performance" tier (61-85%) with base stats and no tool upgrades

---

### Tool Tier Resource Costs

Crafting costs scale to encourage gradual progression rather than immediate jumping to highest tier.

| Tool Tier | Resources Required Per Tool | Total Cost (All 6 Tools) | Expected Grind Time |
|-----------|----------------------------|--------------------------|---------------------|
| **Tier 1 (Copper)** | 2 Copper Ore | 12 Copper Ore | 30-45 min (tutorial provides first tool) |
| **Tier 2 (Iron)** | 5 Iron Ore + 3 Coal | 30 Iron, 18 Coal | 2-3 hours |
| **Tier 3 (Silver)** | 8 Silver Ore + 5 Iron + 2 Gems | 48 Silver, 30 Iron, 12 Gems | 5-7 hours |
| **Tier 4 (Gold)** | 10 Gold + 8 Silver + 5 Gems + 1 Perfect Pearl | 60 Gold, 48 Silver, 30 Gems, 6 Perfect Pearls | 8-12 hours |

**Scaling Philosophy**:
- **Tier 1 → 2**: Modest jump, achievable within 2-3 hours
- **Tier 2 → 3**: Significant investment, requires rare resource farming
- **Tier 3 → 4**: Endgame commitment, requires late-game resources and potentially quest rewards

**Why This Scaling Works**:
- Prevents players from skipping tiers (can't afford to jump from Tier 1 to Tier 3)
- Creates natural progression milestones every 2-4 hours
- Gold tools feel like meaningful endgame rewards (10-15 hour mark)

---

### Resource Acquisition Tuning

Drop rates are dynamically influenced by multiple factors, creating a progression curve that rewards player investment.

#### Drop Rate Calculation Formula

```typescript
function calculateDropRate(
  baseRate: number,
  performanceTier: number,      // 0.3 to 1.0 based on mini-game score
  playerLuck: number,            // 20 to 100
  toolBonus: number,             // 0% to 50% based on tool tier
  mentorBonus: number,           // 0% to 30% based on relationship level
  diminishingReturns: number     // 1.0, 0.5, or 0.25 based on plays today
): number {
  const statMultiplier = 1 + (playerLuck / 200); // 1.1 to 1.5x
  const combinedBonus = 1 + toolBonus + mentorBonus; // 1.0 to 1.8x
  
  return baseRate * performanceTier * statMultiplier * combinedBonus * diminishingReturns;
}
```

**Example Calculations**:

| Scenario | Performance | Luck | Tool | Mentor | DR | Final Rare Drop Rate |
|----------|-------------|------|------|--------|----|----------------------|
| **New Player** | 50% (adequate) | 20 | None (0%) | Level 0 (0%) | 1.0 | 25% base × 0.5 × 1.1 × 1.0 × 1.0 = **13.75%** |
| **Mid Game** | 75% (good) | 50 | Iron (+10%) | Level 3 (+15%) | 1.0 | 25% × 0.75 × 1.25 × 1.25 × 1.0 = **29.3%** |
| **Late Game** | 90% (excellent) | 80 | Gold (+50%) | Level 6 (+30%) | 1.0 | 25% × 0.9 × 1.4 × 1.8 × 1.0 = **56.7%** |
| **Grinding (DR Active)** | 90% | 80 | Gold | Level 6 | 0.5 | 25% × 0.9 × 1.4 × 1.8 × 0.5 = **28.35%** |

**Key Insights**:
- New players have ~14% rare drop rate (need 7-10 sessions per rare resource)
- Mid-game players double efficiency to ~29% (need 3-4 sessions)
- Late-game players with max gear/relationships reach ~57% (near-guaranteed per 2 sessions)
- Diminishing returns cut efficiency in half, discouraging excessive grinding

---

### Progression Pacing Through Resource Gates

The game uses resource requirements as soft progression gates, ensuring players experience content in intended order.

#### Early Game (Hours 0-4)

**Focus**: Copper and Iron tools, unlocking locations

**Resource Needs**:
- 12 Copper Ore (Tier 1 tools for starting locations)
- 30 Iron Ore (Tier 2 tools for first upgrades)
- ~20 Common vegetables/fish/books (tutorial quests)

**Acquisition Rate**: 
- Copper: 4-6 per mine session
- Iron: 2-4 per mine session
- Commons: 5-10 per session at any location

**Bottlenecks**: None intentional. Players can quickly craft Tier 1-2 tools.

---

#### Mid Game (Hours 4-10)

**Focus**: Silver tools, relationship building, unlocking all locations

**Resource Needs**:
- 48 Silver Ore (Tier 3 tools)
- 12 Gems (Tier 3 tools + special gifts)
- ~50 Rare resources (quests, consumables, gifts)

**Acquisition Rate**:
- Silver: 1-2 per session (rare tier, 15-25% drop)
- Gems: 0-1 per 5-10 sessions (very rare, luck-dependent)
- Rares: 1-3 per session across locations

**Bottlenecks**: 
- **Gems become first scarcity gate** — requires focused mining or luck boosts
- **Silver farming** — requires 25-35 mine sessions for all tools
- Encourages players to build Mentor relationships (improved drop rates accelerate progress)

---

#### Late Game (Hours 10-20)

**Focus**: Gold tools, maxing relationships, endgame quests, optional Partner romance

**Resource Needs**:
- 60 Gold Ore (Tier 4 tools)
- 30 Gems (Tier 4 tools)
- 6 Perfect Pearls (Tier 4 tools)
- ~30 Legendary resources (legendary gifts, special crafts)

**Acquisition Rate**:
- Gold: 0-1 per session (very rare, 5-10% base)
- Gems: 1 per 3-5 sessions (improved by late-game luck/tools)
- Perfect Pearls: Quest rewards OR 1 per 50-100 fishing sessions (extremely rare)
- Legendaries: Quest rewards OR 1 per 20-30 sessions

**Bottlenecks**:
- **Perfect Pearls are THE scarcity gate** — mostly from quests, rarely from fishing
- **Gold Ore farming** — requires 60-100 mine sessions OR quest rewards
- **Legendary resources** — mostly quest-locked, rewards deep engagement

**Design Intent**: Gold tools and legendary gifts are prestigious achievements, not mandatory. Players can complete game with Silver tools.

---

### Rare Resource Scarcity and Quest Rewards

Certain resources are intentionally scarce to create memorable rewards and encourage quest engagement.

#### Quest-Exclusive Resources

Some resources are ONLY obtainable through quest rewards:

| Resource | Source | Typical Quantity | Used For |
|----------|--------|------------------|----------|
| **Perfect Pearl** | Quest arc rewards, legendary fish (0.5% drop) | 1-2 per major quest | Gold tools, legendary gifts |
| **Inspiration Token** | Studio quest rewards | 1 per quest | Master consumables, legendary gifts |
| **Legendary Tome** | Library quest arc completion | 1 per arc | Legendary gifts for Casey/Cameron |
| **Ancient Artifact Components** | Dig site quest rewards | 1 per archaeology quest | Legendary gift for Alex/Alexis |

**Design Rationale**: These resources make quest completion feel rewarding beyond relationship points. Encourages players to engage with story content.

---

#### Luck-Dependent Rarity: Gems

Gems (Ruby, Sapphire, Emerald) serve as the primary luck-gated resource.

**Base Drop Rate**: 2-5% from Mine (very rare tier)

**With Luck Investment**:
- Luck 20 (starting): ~2.2% chance per session
- Luck 50 (mid-game): ~3.125% chance
- Luck 100 (maxed): ~5.0% chance + additional luck effects from tools/consumables

**Sessions Required for 12 Gems** (Tier 3 tools):
- Starting luck: ~545 sessions (impractical)
- With mid-game luck + Iron Pickaxe: ~150 sessions
- With max luck + Gold Pickaxe: ~60 sessions

**Mitigation Strategies**:
- Quest rewards often include 1-3 gems
- Consumables boost luck temporarily (Lucky Charm Brew: +10 luck for 5 sessions)
- Collection bonuses grant permanent +5 luck
- Expected total gems from quests: ~15-20 (covers most Tier 3 tools)

**Design Philosophy**: Gems should feel special and rare, but quests provide enough that grinding isn't the only path.

---

### Economy Balance Goals

**Primary Goals**:
1. **No Dead Ends**: Players can always make progress, even with poor mini-game performance (accessibility floor)
2. **Reward Mastery**: Skilled play + stat investment noticeably accelerates resource acquisition (2-3x efficiency)
3. **Encourage Variety**: Cross-resource recipes incentivize playing all six locations
4. **Respect Time**: 15-20 hours sufficient for "full completion" (max Mentor relationships, one Partner romance, most collections)
5. **Optional Grind**: Players who want ALL Gold tools, ALL collections, ALL romances can invest 25-30+ hours

**Secondary Goals**:
1. **Relationship Synergy**: Building Mentor relationships directly improves resource efficiency (virtuous cycle)
2. **Tool Progression Feels Good**: Each tool tier provides noticeable gameplay improvements
3. **Scarcity Creates Value**: Perfect Pearls and Legendary resources feel prestigious

---

### Economy Tuning Recommendations

**If Playtesters Report "Too Grindy"**:
- Increase base drop rates for Rare tier (+5-10%)
- Add more gems to quest rewards (+2-3 per major quest)
- Reduce Gold tool costs by 20%

**If Playtesters Report "Too Easy"**:
- Reduce Excellent Performance tier drop rates (-10%)
- Increase Tier 3/4 tool costs by 20%
- Make Perfect Pearls more quest-dependent (reduce fishing drop rate)

**Telemetry Targets**:
- Average time to craft all Tier 2 tools: 3-4 hours
- Average time to craft all Tier 3 tools: 8-10 hours
- Average time to craft first Gold tool: 12-14 hours
- Gem acquisition: 60% from quests, 40% from mining drops

---



## Data Models

```typescript
interface SaveData {
  version: number;                     // Schema version
  timestamp: number;                   // Last save time (Unix timestamp)
  playerName: string;
  genderPreference: 'men' | 'women' | 'everyone';
  
  // Player progression
  playerStats: PlayerStats;
  inventory: InventoryData;
  equippedTools: Record<string, string>; // location -> tool ID
  
  // Relationships
  npcRelationships: Record<string, NPCRelationshipData>;
  romancePartner: string | null;      // NPC ID if committed to Partner
  
  // Quests
  activeQuests: Quest[];
  completedQuests: string[];
  questFlags: Record<string, any>;
  
  // Archaeology
  discoveredArtifacts: string[];
  completedCollections: string[];
  unlockedDigSites: string[];
  
  // Garden breeding
  seedInventory: SeedAttributes[];
  gardenPlots: (PlantedSeed | null)[];
  
  // World state
  unlockedLocations: string[];
  townVisualState: number;           // Restoration progress 0-100
  tutorialProgress: string[];
  
  // Diminishing returns tracking
  dailyPlayCounts: Record<string, number>;
  lastDailyReset: number;
  
  // Gift fatigue tracking
  dailyGifts: Record<string, Record<string, number>>; // npcId -> itemId -> count
  
  // Meta
  playtimeSeconds: number;
  lastSeenDialogue: Record<string, string>; // npcId -> nodeId
}
```

#### NPC Relationship Data

```typescript
interface NPCRelationshipData {
  npcId: string;
  npcType: 'mentor' | 'romance';
  relationshipPoints: number;
  relationshipLevel: number;
  milestones: string[];              // For Romance NPCs
  metTimestamp: number;
  totalGiftsGiven: number;
  favoriteGift: string | null;       // Most given loved item
}
```

#### Inventory Data

```typescript
interface InventoryData {
  resources: Record<string, number>;  // resourceId -> quantity
  tools: ToolData[];
  consumables: ConsumableData[];
  artifacts: string[];                // Artifact IDs
  seeds: SeedAttributes[];
  questItems: string[];
}

interface ToolData {
  id: string;
  type: string;                       // "pickaxe", "fishing_rod", etc.
  quality: number;                    // 1-5 tiers
  statBonus: Partial<PlayerStats>;
}

interface ConsumableData {
  id: string;
  type: string;
  effect: StatEffect;
  remainingUses: number;
}

interface StatEffect {
  stats: Partial<PlayerStats>;
  duration: number;                   // Mini-game sessions remaining
  appliedTimestamp?: number;
}
```

#### Quest Data

```typescript
interface Quest {
  id: string;
  npcId: string;
  title: string;
  description: string;
  objectives: QuestObjective[];
  rewards: QuestReward[];
  startedTimestamp: number;
  isQuestArc: boolean;
  arcPosition?: number;              // Step in multi-quest arc
}

interface QuestObjective {
  id: string;
  description: string;
  type: 'collect' | 'craft' | 'discover' | 'relationship' | 'custom';
  target: string;
  required: number;
  current: number;
  completed: boolean;
}

interface QuestReward {
  type: 'stat' | 'item' | 'unlock' | 'relationship';
  target: string;
  value: number | string;
}
```

#### Artifact and Collection Data

```typescript
interface Artifact {
  id: string;
  name: string;
  description: string;
  collectionId: string;
  digSite: string;
  type: 'collectible' | 'quest_item' | 'functional' | 'lore';
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  functionalEffect?: StatBonus;
}

interface Collection {
  id: string;
  name: string;
  theme: string;
  artifactIds: string[];
  completionBonus: StatBonus;
  requiredDigSites: string[];
}

interface StatBonus {
  stats: Partial<PlayerStats>;
  permanent: boolean;
}
```

#### Garden and Breeding Data

```typescript
interface PlantedSeed {
  seedId: string;
  attributes: SeedAttributes;
  plantedTimestamp: number;
  maturityTimestamp: number;
  plotIndex: number;
  growthStage: 0 | 1 | 2 | 3;        // seed, sprout, growing, mature
}

// SeedAttributes defined earlier in Garden Breeding section
```

### Data Flow Diagrams

#### Mini-Game Session Flow

```
┌─────────────┐
│ Player      │
│ Starts Game │
└──────┬──────┘
       │
       ▼
┌──────────────────────┐
│ Load Player Stats    │
│ & Equipment Bonuses  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Apply Stat Modifiers │
│ to Game Parameters   │
│ (time, moves, etc.)  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Player Plays         │
│ Mini-Game            │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Calculate Raw Score  │
│ & Performance Metrics│
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Normalize Score      │
│ → Reward Tier        │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Generate Resources   │
│ Based on Tier + Luck │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Add to Inventory     │
│ Update Play Counts   │
│ Save Game State      │
└──────────────────────┘
```

#### Relationship Progression Flow

```
┌──────────────┐
│ Player Action│
│ (Gift/Quest) │
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│ Check Gift Preference│
│ & Daily Fatigue      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Calculate Base Points│
│ (20/10/5/0 for gifts)│
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Apply Fatigue        │
│ Multiplier           │
│ (1.0/0.5/0.1)        │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Add Points to Meter  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Check Level Threshold│
└──────┬───────────────┘
       │
       ▼
    Level Up?
    ┌──┴──┐
  Yes│    │No
     │    └──> End
     ▼
┌──────────────────────┐
│ Increment Level      │
│ Unlock Benefits      │
│ Show Level Up UI     │
│ Unlock New Dialogue  │
└──────────────────────┘
```

#### Dialogue Condition Evaluation Flow

```
┌─────────────┐
│ Start       │
│ Dialogue    │
└──────┬──────┘
       │
       ▼
┌──────────────────────┐
│ Load NPC Dialogue    │
│ JSON File            │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Get All Nodes        │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Filter by Conditions │
│ (check all conditions│
│  for each node)      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Sort by Priority     │
│ 1. Quest urgent      │
│ 2. Quest active      │
│ 3. Relationship level│
│ 4. Default           │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Select Highest       │
│ Priority Node        │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Display Dialogue     │
│ & Portrait           │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Present Choices      │
│ (filter by conditions│
│  for each choice)    │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Player Selects Choice│
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Apply Effects        │
│ (flags, items, etc.) │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Transition to        │
│ Next Node            │
└──────────────────────┘
```



## Art Strategy and Visual Design

### Placeholder Art Approach

**Philosophy**: Launch with functional placeholder art, upgrade to polished assets post-launch or via community contributions.

#### Initial Art Assets

**Colored Shapes Placeholder System**:

```typescript
// Character portraits: Simple geometric representations
const PORTRAIT_PLACEHOLDERS = {
  'bjorn_neutral': { shape: 'square', color: '#8B4513', accent: '#D2691E' },
  'rosemary_happy': { shape: 'circle', color: '#90EE90', accent: '#228B22' },
  'aldous_neutral': { shape: 'pentagon', color: '#4169E1', accent: '#1E90FF' },
  // ... etc for all NPCs
};

// Resource items: Distinct shapes + colors
const RESOURCE_SPRITES = {
  'copper_ore': { shape: 'hexagon', color: '#B87333' },
  'iron_ore': { shape: 'hexagon', color: '#808080' },
  'carrot': { shape: 'triangle', color: '#FF8C00' },
  'tomato': { shape: 'circle', color: '#FF6347' },
  // ... etc
};
```

**Generation Method**:
- Use Phaser Graphics API to draw shapes procedurally
- Cache as textures for performance
- Simple but consistent visual language
- Colorblind-safe palette with shape differentiation

**Free Asset Pack Integration**:

Recommended sources for upgrade path:
1. **Kenney.nl** - Public domain game assets (UI, tiles, characters)
2. **OpenGameArt.org** - CC-licensed sprites and backgrounds
3. **itch.io free assets** - Various artists' free packs

**Asset Requirements**:
- Character portraits: 128x128px minimum
- Resource items: 32x32px to 64x64px
- Background scenes: 800x600px minimum (scale for mobile)
- UI elements: Vector-friendly or high-res for scaling

#### Visual Style Guidelines

**Color Palette** (cozy and warm):
```css
Primary: #8B7355 (warm brown)
Secondary: #A8D5BA (soft green)
Accent: #F4A460 (sandy brown)
Highlight: #FFD700 (gold)
Background: #F5E6D3 (cream)
Text: #3E2723 (dark brown)
```

**UI Design Principles**:
- Large touch targets: Minimum 60x60px (above 44px Apple HIG standard)
- Clear visual hierarchy: Title > Content > Actions
- Rounded corners: 8px border radius for friendly feel
- Drop shadows: Subtle depth (2px offset, 30% opacity)
- Font: Readable sans-serif, minimum 14pt body text

**Accessibility Considerations**:
- WCAG AA contrast ratios (4.5:1 for text)
- Colorblind mode palette swaps:
  - Protanopia: Replace red/green with blue/yellow
  - Deuteranopia: Replace red/green with blue/orange
  - Tritanopia: Replace blue/yellow with red/purple
- Shape differentiation supplements color coding

### Scene Layouts

#### Town Hub Scene

```
┌─────────────────────────────────────────────┐
│  Cozy Town                       [Settings] │
├─────────────────────────────────────────────┤
│                                              │
│  ┌────────┐  ┌────────┐  ┌────────┐        │
│  │ Mine   │  │ Garden │  │Library │        │
│  │ ⛏️ [Lv2]│  │ 🌱[Lv1]│  │ 📚[Lv0]│        │
│  │ [Quest]│  │        │  │        │        │
│  └────────┘  └────────┘  └────────┘        │
│                                              │
│  ┌────────┐  ┌────────┐  ┌────────┐        │
│  │Fishing │  │ Forest │  │ Studio │        │
│  │ 🎣[Lv3]│  │ 🌲[Lv1]│  │ 🎨[Lv0]│        │
│  │        │  │        │  │ [New!] │        │
│  └────────┘  └────────┘  └────────┘        │
│                                              │
│  ┌──────────────────────────────────────┐   │
│  │ Buildings:  🏛️Museum  🏠Home  🗺️Dig   │   │
│  └──────────────────────────────────────┘   │
│                                              │
│  Stamina: ████████░░ 80/100                 │
│  Day 15 | Gold: 1,250                       │
└─────────────────────────────────────────────┘
```

#### Dialogue Scene (Overlay)

```
┌─────────────────────────────────────────────┐
│ [Background dimmed]                          │
│                                              │
│  ┌─────────┐  ┌────────────────────────┐   │
│  │         │  │ Bjorn (Blacksmith)     │   │
│  │Portrait │  │ Level 3: Friend        │   │
│  │ [Bjorn] │  │                        │   │
│  │         │  │ "Ah, good timing! I    │   │
│  │         │  │  just finished your    │   │
│  │         │  │  new pickaxe. Should   │   │
│  │128x128px│  │  make mining much      │   │
│  │         │  │  easier."              │   │
│  └─────────┘  └────────────────────────┘   │
│                                              │
│  ┌──────────────────────────────────────┐   │
│  │ > That's great, thank you!           │   │
│  │ > How much do I owe you?             │   │
│  │ > Can you craft something else?      │   │
│  └──────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

#### Mini-Game Scene (Example: Match-3)

```
┌─────────────────────────────────────────────┐
│ Mine  [⏸️Pause]  Score: 1,250  Moves: 15    │
├─────────────────────────────────────────────┤
│                                              │
│   ┌────────────────────────────────┐        │
│   │  [8x8 Grid of Ore Tiles]       │        │
│   │                                 │        │
│   │  🔶 🔷 🔶 ⬜ 🔶 🔷 ⬜ 🔶       │        │
│   │  🔷 ⬜ 🔷 🔶 🔷 ⬜ 🔷 🔷       │        │
│   │  ⬜ 🔶 ⬜ 🔷 ⬜ 🔶 🔶 ⬜       │        │
│   │  🔶 🔷 🔶 ⬜ 🔶 🔷 ⬜ 🔶       │        │
│   │  🔷 ⬜ 🔷 🔶 🔷 ⬜ 🔷 🔷       │        │
│   │  ⬜ 🔶 ⬜ 🔷 ⬜ 🔶 💥 ⬜       │        │
│   │  🔶 🔷 🔶 ⬜ 🔶 🔷 ⬜ 🔶       │        │
│   │  🔷 ⬜ 🔷 🔶 🔷 ⬜ 🔷 🔷       │        │
│   │                                 │        │
│   └────────────────────────────────┘        │
│                                              │
│   Combo: x3  🎯 Target: 2000                │
└─────────────────────────────────────────────┘
```

## Error Handling

### Error Categories and Recovery Strategies

#### 1. Save Data Corruption

**Detection**:
- JSON parse failures
- Schema validation failures (missing required fields, wrong types)
- Version number out of expected range

**Recovery Strategy**:

```typescript
class SaveSystem {
  async load(): Promise<SaveData | null> {
    try {
      const json = localStorage.getItem('gameState');
      if (!json) return null;
      
      const data = JSON.parse(json);
      
      if (!this.validate(data)) {
        return await this.handleCorruption();
      }
      
      if (data.version < CURRENT_VERSION) {
        return await this.migrateToLatest(data);
      }
      
      return data;
      
    } catch (error) {
      console.error('Save load failed:', error);
      return await this.handleCorruption();
    }
  }
  
  private async handleCorruption(): Promise<SaveData | null> {
    // Try backup save
    const backup = localStorage.getItem('gameState_backup');
    if (backup) {
      try {
        const data = JSON.parse(backup);
        if (this.validate(data)) {
          this.showNotification('Primary save corrupted, loaded backup from previous session');
          return data;
        }
      } catch {
        // Backup also corrupted
      }
    }
    
    // No recovery possible
    this.showNotification('Save data corrupted. Starting fresh game. We apologize for the inconvenience.');
    return null; // Triggers new game flow
  }
  
  async save(data: SaveData): Promise<void> {
    // Backup current save before overwriting
    const currentSave = localStorage.getItem('gameState');
    if (currentSave) {
      localStorage.setItem('gameState_backup', currentSave);
    }
    
    // Write new save
    const json = JSON.stringify(data);
    localStorage.setItem('gameState', json);
  }
}
```

#### 2. Asset Loading Failures

**Detection**:
- HTTP errors during asset fetch
- Timeout on asset load
- Invalid/corrupt asset files

**Recovery Strategy**:

```typescript
class AssetLoader extends Phaser.Scene {
  async loadWithRetry(key: string, url: string, type: string, maxRetries = 3): Promise<void> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        await this.loadAsset(key, url, type);
        return;
      } catch (error) {
        if (attempt === maxRetries - 1) {
          // Final attempt failed, use fallback
          this.useFallbackAsset(key, type);
          return;
        }
        
        // Wait before retry (exponential backoff)
        await this.delay(Math.pow(2, attempt) * 1000);
      }
    }
  }
  
  private useFallbackAsset(key: string, type: string): void {
    // Generate procedural placeholder
    if (type === 'image') {
      const graphics = this.add.graphics();
      graphics.fillStyle(0x888888);
      graphics.fillRect(0, 0, 128, 128);
      graphics.generateTexture(key, 128, 128);
      graphics.destroy();
    }
  }
}
```

#### 3. Platform Lifecycle Errors

**Detection**:
- Save fails during app backgrounding
- Invalid state on resume from background
- Platform API unavailability

**Recovery Strategy**:

```typescript
class MobilePlatformAdapter {
  private pendingSave: SaveData | null = null;
  
  async onBackground(): Promise<void> {
    const saveData = this.gameState.getCurrentSaveData();
    const savePromise = this.saveSystem.save(saveData);
    const timeout = new Promise<void>((_, reject) => 
      setTimeout(() => reject(new Error('Save timeout')), 2000)
    );
    
    try {
      await Promise.race([savePromise, timeout]);
    } catch (error) {
      console.error('Background save failed:', error);
      // Queue save for retry on resume
      this.pendingSave = saveData;
    }
  }
  
  async onResume(): Promise<void> {
    if (this.pendingSave) {
      try {
        await this.saveSystem.save(this.pendingSave);
        this.pendingSave = null;
      } catch (error) {
        console.error('Retry save failed:', error);
        this.showNotification('Unable to save game. Please check device storage.');
      }
    }
    
    // Reload to ensure state consistency
    const loadedData = await this.saveSystem.load();
    if (loadedData) {
      this.gameState.applyLoadedData(loadedData);
    }
  }
}
```

#### 4. Mini-Game Execution Errors

**Detection**:
- Exceptions during game loop
- Invalid state transitions
- Performance degradation (dropped frames)

**Recovery Strategy**:

```typescript
class BaseMiniGameScene extends Phaser.Scene {
  private errorCount = 0;
  private readonly MAX_ERRORS = 3;
  
  update(time: number, delta: number): void {
    try {
      this.updateMiniGame(time, delta);
    } catch (error) {
      console.error(`Mini-game error in ${this.scene.key}:`, error);
      
      this.errorCount++;
      if (this.errorCount >= this.MAX_ERRORS) {
        // Too many errors, abort mini-game
        this.showErrorAndExit(error);
      }
    }
  }
  
  private showErrorAndExit(error: Error): void {
    // Show friendly error message
    this.scene.pause();
    this.showNotification(
      'This mini-game encountered an error. Returning to town hub. Your progress has been saved.'
    );
    
    // Save current state (exclude mini-game session)
    this.gameState.save();
    
    // Return to safe state
    setTimeout(() => {
      this.scene.start('TownHubScene');
    }, 3000);
  }
}
```

#### 5. Network Errors (Future: Cloud Save)

**Detection**:
- API request failures
- Timeout on cloud sync
- Authentication errors

**Recovery Strategy**:

```typescript
class CloudSaveSystem {
  private syncQueue: SaveData[] = [];
  
  async syncToCloud(data: SaveData): Promise<void> {
    try {
      await this.uploadSave(data);
    } catch (error) {
      console.error('Cloud sync failed:', error);
      
      // Queue for retry
      this.syncQueue.push(data);
      
      // Continue with local save (don't block gameplay)
      await this.localSaveSystem.save(data);
      
      this.showNotification('Cloud sync failed. Game saved locally. Will retry when connection improves.');
    }
  }
  
  async retryQueuedSyncs(): Promise<void> {
    while (this.syncQueue.length > 0) {
      const data = this.syncQueue[0];
      try {
        await this.uploadSave(data);
        this.syncQueue.shift(); // Remove on success
      } catch {
        // Still failing, stop retrying for now
        break;
      }
    }
  }
}
```

### Error Logging and Analytics

**Development Mode**:
- Console logging with stack traces
- Scene state dumps on error
- Performance metrics logging

**Production Mode**:
- Anonymous error reporting (opt-in)
- Error counts and types aggregated
- No PII collected

```typescript
class ErrorReporter {
  report(error: Error, context: Record<string, any>): void {
    if (DEBUG_MODE) {
      console.error('Error:', error);
      console.log('Context:', context);
    } else {
      // Send to analytics service (future)
      this.sendToAnalytics({
        message: error.message,
        stack: error.stack,
        scene: context.scene,
        timestamp: Date.now(),
        // No user data
      });
    }
  }
}
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Reflection on Properties

After analyzing all acceptance criteria in the prework, I identified the following testable properties. I performed reflection to eliminate redundancy:

**Redundancy Analysis**:
1. Properties for stat effects (stamina→moves, strength→yield, perception→hints, dexterity→timing, luck→drops) can be consolidated into one monotonicity property
2. Gift preference multipliers (loved=2x, liked=1x, neutral=0.5x) are specific cases of the general gifting formula
3. Fatigue reduction properties (50% second, 10% third+) are specific cases of fatigue system
4. Performance tier mapping and accessibility floor are related but test different aspects (mapping determinism vs floor guarantee)
5. Round-trip properties for save data and dialogue are distinct (different data structures)

**Final Property Set**: 15 unique, non-redundant properties covering core game systems

### Property 1: Location-MiniGame Mapping Consistency

*For any* resource-gathering location ID in the system, visiting that location SHALL launch the corresponding mini-game scene deterministically with the same location always launching the same mini-game.

**Validates: Requirements 1.4**

**Rationale**: The location-to-mini-game mapping must be consistent and deterministic. Players should always access the same mini-game from a given location. This ensures predictable gameplay and prevents confusion.

### Property 2: Harvest Dual Output Guarantee

*For any* mature crop harvested in the garden, the harvest operation SHALL produce both resource items AND at least one seed with attributes, never producing only resources or only seeds.

**Validates: Requirements 2.2**

**Rationale**: The breeding system depends on crops producing seeds. Every harvest must provide both gameplay resources and seeds for future planting. This guarantees the breeding loop can continue indefinitely.

### Property 3: Seed Attribute Inheritance Bounds

*For any* parent seed with valid attributes, all harvested child seeds SHALL have attributes within acceptable variation ranges: yieldMultiplier [0.8, 1.5], growthTime [8, 12], visualVariant [0, 7], and RGB values [0, 255].

**Validates: Requirements 2.4**

**Rationale**: The breeding system must produce viable seeds. Attributes can vary from parents but must stay within game-defined bounds to prevent broken seeds (negative growth time, invalid multipliers, etc.).

### Property 4: Gift Relationship Point Calculation

*For any* NPC, gift item, and gift fatigue state, giving the gift SHALL modify the relationship meter by an amount calculated as: baseValue(preference) × fatigueMultiplier(count), where baseValue ∈ {20, 10, 5, 0} and fatigueMultiplier ∈ {1.0, 0.5, 0.1}.

**Validates: Requirements 3.5, 28.2, 28.8**

**Rationale**: Gift-based relationship progression must follow a consistent formula. The system combines preference ratings with daily fatigue to produce deterministic point awards. This property ensures the calculation is correct and deterministic.

### Property 5: Quest Completion Relationship Increase

*For any* NPC and any completed quest associated with that NPC, completing the quest SHALL increase the NPC's relationship meter by a positive value, never decreasing or leaving it unchanged.

**Validates: Requirements 3.6**

**Rationale**: Quests are a primary progression mechanism. Completing quests should always benefit the relationship with the quest-giver. This guarantees forward progression through the quest system.

### Property 6: Relationship Level Benefits Monotonicity

*For any* Mentor NPC, as the relationship level increases from 0 to 6, the gameplay benefits SHALL improve monotonically: Normal_Play count increases or stays the same, drop rate increases or stays the same, and available resources expand or stay the same.

**Validates: Requirements 5.1, 5.2, 5.3**

**Rationale**: Relationship progression should feel rewarding. Higher relationship levels should never provide worse benefits than lower levels. This property ensures monotonic improvement, so players are always incentivized to build relationships.

### Property 7: Diminishing Returns Tier Application

*For any* location and play count, the drop rate modifier SHALL be exactly 100% when playCount ≤ normalPlayLimit, exactly 50% when normalPlayLimit < playCount ≤ (normalPlayLimit × 2), and exactly 25% when playCount > (normalPlayLimit × 2).

**Validates: Requirements 8.2, 8.3, 8.4**

**Rationale**: The diminishing returns system must apply consistent penalties to discourage excessive grinding while still allowing continued play. The thresholds must be precise and deterministic.

### Property 8: Inventory Resource Addition

*For any* initial inventory state and any resource reward from a mini-game, adding the reward SHALL increase each resource type's quantity by exactly the rewarded amount, with the new quantity equal to oldQuantity + rewardQuantity.

**Validates: Requirements 9.2**

**Rationale**: Inventory operations must be mathematically correct. Adding resources should increase counts by the exact amount earned, with no loss or unexpected multiplication.

### Property 9: Resource Quantity Non-Negativity

*For any* inventory operation (add or remove), the resulting resource quantity SHALL be greater than or equal to zero, and removal operations SHALL be prevented if they would cause negative quantities.

**Validates: Requirements 9.5**

**Rationale**: Negative resource counts are nonsensical and would break game logic. The inventory system must enforce non-negativity as an invariant, preventing invalid states.

### Property 10: Stat Effect Monotonicity

*For any* player stat (stamina, strength, perception, dexterity, luck) and any mini-game mechanic affected by that stat (moves, yield, hints, timing window, rare drops), increasing the stat value SHALL result in equal or improved gameplay outcomes, never worse outcomes.

**Validates: Requirements 12.6, 12.7, 12.8, 12.9, 12.10**

**Rationale**: Stats must provide meaningful progression. Higher stat values should always feel like an upgrade, never a downgrade. This property ensures all stat-to-gameplay mappings are monotonically increasing.

### Property 11: Save State Round-Trip Preservation

*For any* valid SaveData object, serializing to JSON, deserializing back to object, then serializing again SHALL produce JSON output equivalent to the first serialization (same structure and values).

**Validates: Requirements 17.7**

**Rationale**: Save data serialization must be stable and lossless. Round-tripping through JSON should not alter the data, ensuring player progress is preserved accurately across save/load cycles.

### Property 12: Dialogue Structure Round-Trip Preservation

*For any* valid dialogue JSON structure, parsing to DialogueFile object, serializing back to JSON, then parsing again SHALL produce a DialogueFile object equivalent to the first parse (same nodes, conditions, effects).

**Validates: Requirements 26.6**

**Rationale**: Dialogue content must survive serialization round-trips without corruption. This ensures dialogue files can be loaded, modified in-memory, and saved back without data loss.

### Property 13: Performance Score Tier Mapping Determinism

*For any* normalized performance score in range [0.0, 1.0], the score SHALL map to exactly one reward tier deterministically, with the same score always producing the same tier across multiple evaluations.

**Validates: Requirements 29.2**

**Rationale**: Reward tier assignment must be predictable and fair. The same performance should always yield the same rewards. This property ensures the mapping is deterministic and complete (covers all possible scores).

### Property 14: Stat Increase Performance Improvement

*For any* initial player stat configuration and any mini-game, increasing any stat value SHALL make achieving a given target score easier (require less perfect play) or equally difficult, never harder.

**Validates: Requirements 29.7**

**Rationale**: Stats should provide tangible benefits in gameplay. Higher stats should make performance thresholds more achievable, encouraging stat progression. This is a metamorphic property testing that stat improvements translate to easier gameplay.

### Property 15: Accessibility Floor Resource Guarantee

*For any* mini-game session with performance score in range [0%, 30%], the reward system SHALL award at least one common resource, ensuring players always receive some reward even for poor performance.

**Validates: Requirements 38.6, 42.3**

**Rationale**: The accessibility floor ensures the game remains enjoyable for players of all skill levels. Even unsuccessful attempts should provide minimal progress, preventing frustration and maintaining engagement.

## Testing Strategy

### Testing Approach Overview

The testing strategy combines three complementary approaches:

1. **Property-Based Tests**: Verify universal correctness properties across generated inputs (15 properties defined above)
2. **Example-Based Unit Tests**: Test specific scenarios, edge cases, and integration points
3. **Manual Testing**: Validate UI/UX, mobile platform integration, gameplay feel, and narrative flow

### Property-Based Testing Framework

**Framework Selection**: [fast-check](https://github.com/dubzzz/fast-check) for TypeScript/JavaScript
- Mature property-based testing library for JS ecosystem
- TypeScript-first with excellent type inference
- Built-in generators for common types
- Shrinking support to find minimal failing examples

**Test Configuration**:
- Minimum **100 iterations** per property test (per Requirements specification)
- Seed-based reproducibility for CI environments
- Timeout: 10 seconds per property
- Tag format: `Feature: mini-game-rpg-collection, Property {N}: {description}`

**Example Property Test Structure**:

```typescript
import fc from 'fast-check';
import { describe, it, expect } from '@jest/globals';

describe('Property 4: Gift Relationship Point Calculation', () => {
  it('Feature: mini-game-rpg-collection, Property 4: calculates points using formula baseValue × fatigueMultiplier', () => {
    fc.assert(
      fc.property(
        npcArbitrary(),
        giftItemArbitrary(),
        fc.integer({ min: 0, max: 10 }), // Gift count today
        (npc, giftItem, giftCount) => {
          const relationshipSystem = new RelationshipSystem();
          const initialPoints = relationshipSystem.getPoints(npc.id);
          
          // Determine expected points
          const preference = npc.giftPreferences[giftItem.id] || 'neutral';
          const baseValue = { loved: 20, liked: 10, neutral: 5, disliked: 0 }[preference];
          const fatigueMultiplier = giftCount === 0 ? 1.0 : giftCount === 1 ? 0.5 : 0.1;
          const expectedIncrease = baseValue * fatigueMultiplier;
          
          // Execute gift
          relationshipSystem.giveGift(npc.id, giftItem.id, giftCount);
          
          const finalPoints = relationshipSystem.getPoints(npc.id);
          const actualIncrease = finalPoints - initialPoints;
          
          expect(actualIncrease).toBe(expectedIncrease);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Custom Generators** (Arbitraries):

```typescript
// Generate valid PlayerStats
function playerStatsArbitrary(): fc.Arbitrary<PlayerStats> {
  return fc.record({
    stamina: fc.integer({ min: 0, max: 100 }),
    strength: fc.integer({ min: 0, max: 100 }),
    perception: fc.integer({ min: 0, max: 100 }),
    dexterity: fc.integer({ min: 0, max: 100 }),
    luck: fc.integer({ min: 0, max: 100 })
  });
}

// Generate valid SeedAttributes
function seedAttributesArbitrary(): fc.Arbitrary<SeedAttributes> {
  return fc.record({
    variety: fc.constantFrom('Tomato', 'Carrot', 'Lettuce', 'Pumpkin'),
    yieldMultiplier: fc.double({ min: 0.8, max: 1.5 }),
    growthTime: fc.integer({ min: 8, max: 12 }),
    visualVariant: fc.integer({ min: 0, max: 7 }),
    rgbTint: fc.record({
      r: fc.integer({ min: 0, max: 255 }),
      g: fc.integer({ min: 0, max: 255 }),
      b: fc.integer({ min: 0, max: 255 })
    }),
    generation: fc.integer({ min: 0, max: 20 }),
    parentIds: fc.option(fc.tuple(fc.uuid(), fc.uuid()))
  });
}

// Generate valid SaveData
function saveDataArbitrary(): fc.Arbitrary<SaveData> {
  return fc.record({
    version: fc.constant(1),
    timestamp: fc.integer({ min: 1600000000000, max: 2000000000000 }),
    playerName: fc.string({ minLength: 1, maxLength: 20 }),
    genderPreference: fc.constantFrom('men', 'women', 'everyone'),
    playerStats: playerStatsArbitrary(),
    inventory: inventoryDataArbitrary(),
    npcRelationships: fc.dictionary(
      fc.string(),
      npcRelationshipDataArbitrary()
    ),
    romancePartner: fc.option(fc.string()),
    activeQuests: fc.array(questArbitrary(), { maxLength: 10 }),
    completedQuests: fc.array(fc.string(), { maxLength: 50 }),
    questFlags: fc.dictionary(fc.string(), fc.anything()),
    discoveredArtifacts: fc.array(fc.string(), { maxLength: 100 }),
    completedCollections: fc.array(fc.string(), { maxLength: 20 }),
    unlockedDigSites: fc.array(fc.string(), { maxLength: 10 }),
    seedInventory: fc.array(seedAttributesArbitrary(), { maxLength: 50 }),
    gardenPlots: fc.array(fc.option(plantedSeedArbitrary()), { minLength: 16, maxLength: 16 }),
    unlockedLocations: fc.array(fc.string(), { maxLength: 10 }),
    townVisualState: fc.integer({ min: 0, max: 100 }),
    tutorialProgress: fc.array(fc.string(), { maxLength: 20 }),
    dailyPlayCounts: fc.dictionary(fc.string(), fc.integer({ min: 0, max: 50 })),
    lastDailyReset: fc.integer({ min: 1600000000000, max: 2000000000000 }),
    dailyGifts: fc.dictionary(fc.string(), fc.dictionary(fc.string(), fc.integer({ min: 0, max: 10 }))),
    playtimeSeconds: fc.integer({ min: 0, max: 500000 }),
    lastSeenDialogue: fc.dictionary(fc.string(), fc.string())
  });
}
```

### Unit Testing Coverage

**Framework**: Jest with TypeScript support

**Unit Test Focus Areas**:

1. **Specific Scenarios**:
   - New game initialization
   - First gift to NPC
   - First quest completion
   - Reaching relationship level thresholds (2, 4, 6 for Mentor; 4, 5, 6-8, 9+ for Romance)
   - Choosing a Partner (locks other Romance NPCs)

2. **Edge Cases**:
   - Harvesting with maximum seed inventory
   - Gifting disliked items (0 or negative points)
   - Exceeding normal play count significantly (25% tier)
   - Attempting to remove more resources than available
   - Stats at boundaries (0, 100)
   - Performance scores at tier boundaries (30%, 60%, 85%, 100%)

3. **Integration Points**:
   - GameStateManager ↔ RelationshipSystem
   - DialogueManager ↔ Condition evaluation
   - MiniGameScene ↔ Performance calculation
   - SaveSystem ↔ LocalStorage
   - Platform adapter ↔ Capacitor APIs

4. **UI Behavior** (with mocks):
   - Scene transitions (TownHub → Location → MiniGame)
   - Dialogue display and choice selection
   - Inventory UI updates
   - Relationship level-up notifications
   - Gift fatigue visual feedback

**Example Unit Test**:

```typescript
describe('RelationshipSystem', () => {
  it('locks other Romance NPCs when one reaches Partner status', () => {
    const system = new RelationshipSystem();
    
    // Build relationships with multiple Romance NPCs
    system.addPoints('archaeologist', 2700); // Level 9 threshold
    system.addPoints('writer', 1400);        // Level 6
    
    // Complete Partner milestone for archaeologist
    system.setPartner('archaeologist');
    
    // Verify locks
    expect(system.isLocked('writer')).toBe(true);
    expect(system.isLocked('archaeologist')).toBe(false);
    
    // Verify locked NPCs can't gain more points
    const writerPointsBefore = system.getPoints('writer');
    system.addPoints('writer', 100);
    expect(system.getPoints('writer')).toBe(writerPointsBefore);
  });
  
  it('applies gift fatigue correctly for repeated gifts', () => {
    const system = new RelationshipSystem();
    const npc = { id: 'bjorn', giftPreferences: { iron_ore: 'loved' } };
    
    // First gift: full points (20)
    system.giveGift('bjorn', 'iron_ore', 0);
    expect(system.getPoints('bjorn')).toBe(20);
    
    // Second gift: 50% (10 more)
    system.giveGift('bjorn', 'iron_ore', 1);
    expect(system.getPoints('bjorn')).toBe(30);
    
    // Third gift: 10% (2 more)
    system.giveGift('bjorn', 'iron_ore', 2);
    expect(system.getPoints('bjorn')).toBe(32);
  });
});
```

### Manual Testing Checklist

**Mobile Platform Testing**:
- [ ] Touch input responsive on actual iOS device (iPhone 12 or newer)
- [ ] Touch input responsive on actual Android device (Pixel 5 or newer)
- [ ] UI scales correctly on phone screens (4" to 6.7")
- [ ] UI scales correctly on tablet screens (7" to 12")
- [ ] Orientation changes handled gracefully (lock to portrait recommended)
- [ ] Safe area insets respected (iPhone notch, Android gesture bars)
- [ ] App backgrounding triggers save within 2 seconds
- [ ] App resume restores state correctly
- [ ] Performance: 60fps maintained during mini-games

**Gameplay Flow Testing**:
- [ ] Tutorial introduces Blacksmith, Mine, and basic systems clearly
- [ ] First harvest produces seeds with visible attributes
- [ ] Gifting shows relationship progress immediately
- [ ] Quest objectives track correctly
- [ ] Diminishing returns feel balanced (not too punishing)
- [ ] All 6 mini-games feel distinct and enjoyable
- [ ] Archaeology tile puzzles are challenging but fair

**Relationship System Testing**:
- [ ] Mentor NPC benefits unlock at correct levels
- [ ] Romance dialogue changes appropriately with level
- [ ] Partner commitment warning appears before locking others
- [ ] Locked Romance NPCs still provide friendship dialogue

**Accessibility & Usability**:
- [ ] Text readable at all font size settings
- [ ] Touch targets meet 60x60px minimum (above 44px standard)
- [ ] Colorblind modes distinguish all mini-game elements
- [ ] Accessibility floor (0-30% performance) awards resources
- [ ] Game completable without grinding (15-20 hours)

### Vertical Slice Definition

For initial playtesting and milestone validation, the vertical slice includes:

**Included Content**:
1. **Locations**: Mine (Match-3), Garden (planting/harvesting with basic breeding)
2. **NPCs**: Blacksmith (Mentor), Archaeologist (Romance)
3. **Mini-Games**: Match-3 fully functional, Garden with simplified breeding (yield multiplier only)
4. **Systems**: Full relationship system, quest system (3 quests), inventory, stats, save/load
5. **Archaeology**: Town Ruins dig site with 5 artifacts, 1 complete collection
6. **Tutorial**: Intro sequence through first mini-game sessions

**Excluded from Slice** (added in subsequent milestones):
- Library, Fishing Dock, Forest, Studio locations
- Other Mentor and Romance NPCs
- Advanced breeding (RGB colors, visual variants)
- Quest arcs
- Additional dig sites
- Buildings-as-UI (Museum, Player Home)
- Polish and placeholder art upgrades

**Slice Validation Criteria**:
- [ ] Can complete tutorial in 10-15 minutes
- [ ] Can play Mine and Garden mini-games successfully
- [ ] Can gift items to Blacksmith and see relationship increase
- [ ] Can complete at least one quest
- [ ] Can harvest crops and see seed attributes vary
- [ ] Can discover and collect artifacts
- [ ] Save/load preserves all progress
- [ ] Performance meets 60fps target on test devices

### Continuous Integration Testing

**CI Pipeline** (GitHub Actions):

```yaml
name: Test Suite

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm install
      - run: npm run lint
      - run: npm run test:unit
      - run: npm run test:properties
      - run: npm run build
      
  test-extended:
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm install
      - run: npm run test:properties -- --numRuns=1000
```

**Coverage Targets**:
- Line coverage: 80% minimum
- Property tests: 100 iterations (PR), 1000 iterations (main branch)
- All tests must pass before merge

## Implementation Roadmap

### Phase 1: Foundation (Weeks 1-2)

**Goal**: Core systems and vertical slice infrastructure

- Project setup (Vite + Phaser 3 + TypeScript + Capacitor)
- Scene architecture (Boot, MainMenu, TownHub)
- GameStateManager singleton
- SaveSystem with LocalStorage
- PlayerStats system
- InventoryManager
- Basic UI components and placeholder art system

**Deliverable**: Can start game, see town hub, access settings

### Phase 2: First Mini-Game and NPC (Weeks 3-4)

**Goal**: Complete gameplay loop for one location

- Mine scene with Match-3 mini-game implementation
- Performance calculation and reward tier system
- Blacksmith NPC with dialogue system
- DialogueManager with JSON loading
- Quest system (basic implementation)
- Relationship system (Mentor NPC progression)
- Gift system with preferences and fatigue

**Deliverable**: Can play Mine, talk to Blacksmith, gift items, complete a quest, see relationship increase

### Phase 3: Garden and Breeding (Weeks 5-6)

**Goal**: Second mini-game with depth system

- Garden scene with planting/harvesting
- Seed attribute system
- Breeding inheritance formula
- Archaeologist Romance NPC
- Romance relationship system
- Town Ruins dig site with tile arrangement puzzle

**Deliverable**: Vertical slice complete—can play two mini-games, interact with two NPC types, breed crops, discover artifacts

### Phase 4: Additional Mini-Games (Weeks 7-9)

**Goal**: Content expansion

- Library (Word Puzzle), Fishing Dock (Timing), Forest (Memory), Studio (Pattern)
- Associated Mentor NPCs (4 more)
- NPC-specific dialogue trees
- Location-specific quests
- Crafting system with recipes

**Deliverable**: All 6 resource-gathering locations playable

### Phase 5: Romance and Archaeology (Weeks 10-11)

**Goal**: Optional depth systems

- 3 additional Romance NPCs
- Partner commitment system
- 5 additional dig sites
- Artifact collections with bonuses
- Museum building (Buildings-as-UI)
- Cross-NPC dialogue references

**Deliverable**: Full relationship and archaeology systems

### Phase 6: Quest Arcs and Polish (Weeks 12-13)

**Goal**: Narrative content and quality-of-life

- Community Center, Abandoned Mine, Town Festival, Ancient Tree quest arcs
- Tutorial sequence refinement
- Town visual state progression
- Player Home building
- Advanced breeding (RGB colors, visual variants)
- UI/UX polish

**Deliverable**: Complete game content

### Phase 7: Mobile Optimization (Weeks 14-15)

**Goal**: Platform deployment

- Capacitor iOS/Android integration
- Touch control refinement
- Safe area handling
- Performance optimization for mobile devices
- Save synchronization on app lifecycle events
- Platform-specific builds

**Deliverable**: Deployable mobile builds

### Phase 8: Testing and Release (Weeks 16-17)

**Goal**: Quality assurance and launch

- Comprehensive property-based test suite (all 15 properties)
- Manual testing on multiple devices
- Accessibility testing (colorblind modes, text sizes)
- Balance tuning (15-20 hour completion target)
- Bug fixes
- Beta testing with focus group

**Deliverable**: Release candidate ready for app stores and web deployment

---

## Summary

This design document provides a comprehensive blueprint for Cozy Town Life Sim, addressing all key design decisions:

1. **NPC Roster**: 6 Mentor NPCs (one per location) + 4 Romance NPCs + Museum Curator
2. **Garden Breeding**: Optional depth with yield multipliers (0.8-1.5x), growth times (8-12s), visual variants (0-7), and RGB color breeding
3. **Player Stats**: 5 stats (stamina, strength, perception, dexterity, luck) mapped to specific mini-game mechanics
4. **Mini-Game Designs**: Detailed mechanics for Match-3, Farmville, Word Puzzle, Timing/Rhythm, Memory, and Pattern Puzzle
5. **Dialogue System**: JSON-based with condition evaluation, effects, and priority-based node selection
6. **Performance Rewards**: Four-tier system (0-30%, 31-60%, 61-85%, 86-100%) with accessibility floor
7. **Relationship Pacing**: 10-12 hours for all Mentor NPCs to level 6, 4-6 hours per Romance NPC to Partner
8. **Art Strategy**: Placeholder colored shapes initially, upgrade path with free asset packs

**Key Architectural Decisions**:
- Phaser 3 scene-based architecture for modularity
- JSON-driven dialogue system for easy content authoring
- Property-based testing for correctness guarantees
- Capacitor for mobile deployment
- Unlimited inventory and pressure-free design for cozy experience

**Next Steps**:
1. Review design with stakeholders
2. Begin Phase 1 implementation (Foundation)
3. Set up property-based test framework
4. Create vertical slice for early playtesting

