# Implementation Plan: Cozy Town Life Sim

## Overview

This implementation plan converts the Cozy Town Life Sim design into discrete, executable coding tasks. The game is a mobile life simulation built with Phaser 3 and TypeScript, featuring six resource-gathering mini-games, NPC relationship systems, crafting, quests, and archaeology. The architecture follows a layered approach: Scenes → Core Systems → Data Management → Phaser Engine.

The implementation progresses from foundational infrastructure through core gameplay systems, mini-games, NPC systems, and finally integration and polish. Each task builds incrementally, validating functionality early and often through checkpoints and optional property-based tests.

## Tasks

### 1. Project Setup and Core Infrastructure

- [x] 1.1 Initialize Phaser 3 + TypeScript + Vite project structure
  - Create package.json with Phaser 3.80+, TypeScript 5.0+, Vite dependencies
  - Configure tsconfig.json with strict mode and Phaser types
  - Set up Vite config for Phaser asset loading and hot reload
  - Create src/ directory structure: scenes/, systems/, managers/, types/, utils/
  - Add base HTML template with canvas element
  - _Requirements: 15.1, 15.2, 15.3, 19.1, 19.2, 19.3, 19.4_

- [x] 1.2 Create TypeScript interfaces and type definitions
  - Define PlayerStats interface with five stats (stamina, strength, perception, dexterity, luck)
  - Define SeedAttributes interface for garden breeding system
  - Define ResourceDrop, RewardTier, and inventory-related interfaces
  - Define RelationshipLevel interfaces for Mentor and Romance NPCs
  - Define DialogueNode, DialogueCondition, DialogueEffect, DialogueChoice interfaces
  - Define Quest, CraftingRecipe, Tool, and Consumable interfaces
  - _Requirements: 12.1, 2.2, 3.3, 3.4, 26.1_

- [x] 1.3 Implement BootScene for asset loading
  - Create BootScene class extending Phaser.Scene
  - Implement preload() to load placeholder assets (sprites, UI elements, fonts)
  - Add loading bar UI with progress indicator
  - Transition to MainMenuScene on load complete
  - _Requirements: 15.1_

- [x] 1.4 Implement MainMenuScene with new game / continue options
  - Create MainMenuScene with title screen UI
  - Add "New Game" and "Continue" buttons
  - Implement new game flow: check for existing save, start tutorial if new
  - Implement continue flow: load save data and transition to TownHubScene
  - _Requirements: 15.1, 17.4_


### 2. Core Systems Layer - Game State Management

- [x] 2.1 Implement SaveSystem with LocalStorage persistence
  - Create SaveSystem class managing save data serialization/deserialization
  - Implement save() method writing to LocalStorage with JSON.stringify
  - Implement load() method reading from LocalStorage with JSON.parse
  - Add save data versioning for future migrations
  - Handle corrupted save data with user notification
  - Implement auto-save on game state changes (< 2 second target)
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

- [x] 2.2 Write property test for SaveSystem round-trip preservation
  - **Property 11: Save State Round-Trip Preservation**
  - **Validates: Requirements 17.7**
  - Use fast-check to generate SaveData objects
  - Test: serialize → deserialize → serialize produces equivalent JSON
  - Verify all fields (stats, relationships, inventory, quests) preserved
  - _Requirements: 17.7_

- [x] 2.3 Implement InventoryManager with unlimited capacity
  - Create InventoryManager class with Map<string, number> for resources
  - Implement addItem(itemId, quantity) method
  - Implement removeItem(itemId, quantity) with non-negativity check
  - Implement getItemCount(itemId) query method
  - Implement getAll() returning full inventory state
  - _Requirements: 9.1, 9.2, 9.4, 9.5, 9.6_

- [ ]* 2.4 Write property test for inventory resource addition
  - **Property 8: Inventory Resource Addition**
  - **Validates: Requirements 9.2**
  - Test that adding resources increases quantity by exact amount
  - Verify: newQuantity = oldQuantity + rewardQuantity
  - _Requirements: 9.2_

- [ ]* 2.5 Write property test for resource quantity non-negativity
  - **Property 9: Resource Quantity Non-Negativity**
  - **Validates: Requirements 9.5**
  - Test that removeItem() prevents negative quantities
  - Test that removal fails gracefully when insufficient resources
  - _Requirements: 9.5_

- [x] 2.6 Implement StatSystem for player stat management
  - Create StatSystem class with PlayerStats state
  - Initialize stats to default values (all 20)
  - Implement increaseStat(stat, amount) with bounds checking [0, 100]
  - Implement getStats() returning current PlayerStats
  - Implement applyTempBoost(stat, amount, duration) for consumables
  - Track active consumable effects with session counter
  - _Requirements: 12.1, 12.2, 12.3, 12.4_


- [ ]* 2.7 Write property test for stat effect monotonicity
  - **Property 10: Stat Effect Monotonicity**
  - **Validates: Requirements 12.6, 12.7, 12.8, 12.9, 12.10**
  - Test that increasing any stat improves or maintains gameplay outcomes
  - Verify stat increases never cause worse performance
  - _Requirements: 12.6, 12.7, 12.8, 12.9, 12.10_

### 3. Relationship System Implementation

- [x] 3.1 Implement RelationshipSystem with NPC tracking
  - Create RelationshipSystem class managing NPC relationship states
  - Store relationship points per NPC in Map<npcId, points>
  - Implement MENTOR_LEVELS and ROMANCE_LEVELS progression arrays
  - Implement addPoints(npcId, points) method
  - Implement getLevel(npcId) calculating level from points
  - Implement getLevelBenefits(npcId, level) returning gameplay benefits
  - Track daily gift counts per NPC for fatigue system
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 3.2 Implement gift system with preference and fatigue
  - Add gift preference data per NPC (loved, liked, neutral, disliked items)
  - Implement giveGift(npcId, itemId) method
  - Calculate points: baseValue(preference) × fatigueMultiplier(dailyCount)
  - BaseValue: loved=20, liked=10, neutral=5, disliked=0
  - FatigueMultiplier: 1st gift=1.0, 2nd=0.5, 3rd+=0.1
  - Update relationship points via RelationshipSystem
  - Deduct gift item from inventory
  - _Requirements: 3.5, 28.2, 28.8_

- [ ]* 3.3 Write property test for gift relationship point calculation
  - **Property 4: Gift Relationship Point Calculation**
  - **Validates: Requirements 3.5, 28.2, 28.8**
  - Test formula: points = baseValue × fatigueMultiplier
  - Verify all preference/fatigue combinations produce correct points
  - _Requirements: 3.5, 28.2, 28.8_

- [x] 3.4 Implement Mentor NPC relationship benefits
  - Implement getNormalPlayCount(npcId) based on relationship level
  - Implement getDropRateBonus(npcId) returning percentage modifier
  - Implement getUnlockedResources(npcId) returning resource ID list
  - Implement getDiminishingReturnsModifier(npcId) for level 4+ benefit
  - Tie benefits to MENTOR_LEVELS thresholds
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [ ]* 3.5 Write property test for relationship level benefits monotonicity
  - **Property 6: Relationship Level Benefits Monotonicity**
  - **Validates: Requirements 5.1, 5.2, 5.3**
  - Test that higher relationship levels provide equal or better benefits
  - Verify Normal_Play count, drop rate, and resources never decrease
  - _Requirements: 5.1, 5.2, 5.3_


- [x] 3.6 Implement Romance NPC progression with milestone tracking
  - Add Romance_Meter tracking separate from Mentor system
  - Implement milestone flags (quest completion, special items given)
  - Implement canAdvanceToRomanticInterest(npcId) checking milestones
  - Implement Partner choice logic: lock other Romance NPCs when one reaches level 9
  - Implement getPartnerLockStatus() returning locked NPC states
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10_

- [ ] 3.7 Implement Romance NPC cosmetic rewards and benefits
  - Track unlocked cosmetic outfits per Romance NPC
  - Implement getMinigameBonus(npcId) returning performance multiplier
  - Implement getUnlockedCosmetics(npcId) for relationship level
  - Implement companion presence flag for Partner level
  - Ensure benefits are smaller than Mentor NPC gameplay benefits
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

- [ ]* 3.8 Write property test for quest completion relationship increase
  - **Property 5: Quest Completion Relationship Increase**
  - **Validates: Requirements 3.6**
  - Test that completing any quest increases relationship meter
  - Verify points increase is always positive
  - _Requirements: 3.6_

### 4. Quest System Implementation

- [x] 4.1 Implement QuestSystem with quest state tracking
  - Create QuestSystem class managing active and completed quests
  - Define Quest interface: id, npcId, requirements, rewards, status
  - Implement startQuest(questId) marking quest as active
  - Implement completeQuest(questId) method
  - On completion: award rewards (items, stats, relationship points)
  - Deduct required resources from inventory if applicable
  - Update quest status and trigger relationship point increase
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 4.2 Create tutorial quest chain data
  - Define "Tool Trouble" quest: meet Bjorn, gather 2 copper ore
  - Define "Getting Started" quest: plant and harvest carrots
  - Define "Meet Your Neighbors" quest: visit Library or Fishing Dock
  - Set quest rewards: tools, relationship points, location unlocks
  - Link quests to tutorial sequence flow
  - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8, 20.9, 20.10, 20.11, 20.12, 20.13, 20.14_

- [ ] 4.3 Implement optional Quest Arc system
  - Add Quest_Arc support for multi-objective long-term quests
  - Implement Community_Center, Abandoned_Mine, Town_Festival, Ancient_Tree arcs
  - Track arc progress across multiple quest steps
  - Award significant rewards on arc completion
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_


### 5. Crafting System Implementation

- [x] 5.1 Implement CraftingSystem with recipe management
  - Create CraftingSystem class managing crafting recipes
  - Define CraftingRecipe interface: id, crafterNpcId, inputs, outputs, unlockLevel
  - Implement craftItem(recipeId) method
  - Check player has required resources via InventoryManager
  - Check NPC relationship level meets recipe unlock requirement
  - Deduct input resources, add output item to inventory
  - _Requirements: 11.1, 11.2, 11.3_

- [x] 5.2 Create crafting recipe data for Tools
  - Define Tier 1-4 tool recipes for all 6 locations (24 total)
  - Copper tools: 2 copper ore, unlock level 0
  - Iron tools: 5 iron + 3 coal, unlock level 2
  - Silver tools: 8 silver + 5 iron + 2 gems, unlock level 4
  - Gold tools: 10 gold + 8 silver + 5 gems + 1 perfect pearl, unlock level 6
  - Set stat bonuses: Tier 1 (+5), Tier 2 (+10), Tier 3 (+15), Tier 4 (+20)
  - _Requirements: 11.4, 13.1, 13.2, 13.3, 13.4, 13.5_

- [x] 5.3 Create crafting recipe data for Consumables
  - Define food recipes: Carrot Soup, Hearty Stew, Grilled Fish, Seafood Platter, Berry Tart, Truffle Risotto
  - Define potion recipes: Focus Potion, Strength Tonic, Stamina Elixir, Lucky Charm Brew, Dexterity Draught
  - Define special recipes: Master's Elixir, Fortune's Favor
  - Set stat boosts and duration (3-5 sessions)
  - Assign crafters: Rosemary (food/potions), Marina (seafood), Finn (potions)
  - _Requirements: 11.5, 11.8_

- [ ] 5.4 Create crafting recipe data for Gift Items
  - Define Tier 1 gifts: Friendship Bracelet, Pressed Flower Book, Handmade Candle, etc.
  - Define Tier 2 special gifts: Ancient Artifact Replica, Rare Book Collection, etc.
  - Define Tier 3 legendary gifts for Romance NPC Partner milestones
  - Set loved-by NPC mappings and relationship point values
  - Assign crafters: Aldous (books/lore), Celeste (art), Marina (food)
  - _Requirements: 11.6_

- [ ] 5.5 Implement tool equipping and stat application
  - Add equipped tools tracker per location in StatSystem
  - Implement equipTool(locationId, toolId) method
  - Apply tool stat bonuses to PlayerStats when equipped
  - Ensure only one tool per location can be equipped
  - Higher tier tools replace lower tier tools
  - _Requirements: 13.1, 13.2, 13.4, 13.5_


### 6. Checkpoint - Core Systems Validation

- [ ] 6.1 Checkpoint: Core systems integration test
  - Verify SaveSystem can save and load complete game state
  - Test InventoryManager add/remove operations
  - Test RelationshipSystem progression through levels
  - Test QuestSystem complete flow: start → complete → rewards
  - Test CraftingSystem: verify resource deduction and item creation
  - Ensure all systems integrate without errors
  - Ask the user if questions arise.

### 7. Performance-Based Reward System

- [x] 7.1 Implement PerformanceCalculator for reward tier mapping
  - Create PerformanceCalculator class
  - Define REWARD_TIERS array with 4 tiers (Accessibility, Adequate, Good, Excellent)
  - Define SCORE_NORMALIZATION ranges per mini-game location
  - Implement normalizeScore(rawScore, location) method
  - Implement calculateRewardTier(normalizedScore, location, playerStats) method
  - Map normalized score percentage to reward tier deterministically
  - _Requirements: 29.1, 29.2, 29.3, 29.4_

- [ ]* 7.2 Write property test for performance score tier mapping determinism
  - **Property 13: Performance Score Tier Mapping Determinism**
  - **Validates: Requirements 29.2**
  - Test that same normalized score always maps to same tier
  - Verify complete coverage of [0.0, 1.0] range
  - _Requirements: 29.2_

- [x] 7.3 Implement reward generation from tiers
  - Implement generateRewards(tier, location, luck) method
  - Use tier resource drop definitions to select resource types
  - Apply chance rolls for uncommon/rare/very_rare drops
  - Factor in player luck stat for very_rare items
  - Guarantee at least guaranteedCommon resources for Accessibility tier
  - Return array of ResourceDrop objects
  - _Requirements: 29.5, 29.6, 38.6, 42.3_

- [ ]* 7.4 Write property test for accessibility floor resource guarantee
  - **Property 15: Accessibility Floor Resource Guarantee**
  - **Validates: Requirements 38.6, 42.3**
  - Test that scores in [0%, 30%] always award at least 1 common resource
  - Verify poor performance still yields minimal progress
  - _Requirements: 38.6, 42.3_

- [ ]* 7.5 Write property test for stat increase performance improvement
  - **Property 14: Stat Increase Performance Improvement**
  - **Validates: Requirements 29.7**
  - Test that increasing stats makes target scores easier to achieve
  - Verify higher stats never make performance harder
  - _Requirements: 29.7_


### 8. Diminishing Returns System

- [x] 8.1 Implement DiminishingReturnsTracker
  - Create DiminishingReturnsTracker class
  - Track play count per location per day
  - Implement recordPlay(locationId) incrementing counter
  - Implement getDropRateModifier(locationId, npcRelationshipLevel) method
  - Calculate modifier: 100% if playCount ≤ normalPlayLimit, 50% if playCount ≤ 2×limit, 25% otherwise
  - Factor in Mentor NPC relationship level for normalPlayLimit (base 5, +2 per level)
  - Implement dailyReset() clearing all counters
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [ ]* 8.2 Write property test for diminishing returns tier application
  - **Property 7: Diminishing Returns Tier Application**
  - **Validates: Requirements 8.2, 8.3, 8.4**
  - Test exact drop rate modifiers at threshold boundaries
  - Verify 100% / 50% / 25% tiers apply correctly
  - _Requirements: 8.2, 8.3, 8.4_

### 9. Dialogue System Implementation

- [x] 9.1 Implement DialogueManager with JSON loading
  - Create DialogueManager class
  - Implement loadDialogue(npcId) fetching JSON from dialogues/npcs/{npcId}.json
  - Parse JSON into DialogueFile object with dialogueNodes map
  - Cache loaded dialogue files in Map for reuse
  - _Requirements: 26.1, 26.2, 26.3_

- [x] 9.2 Implement dialogue condition evaluation
  - Implement checkConditions(conditions) method
  - Support condition types: relationship, quest_flag, inventory, stat, time, other_npc
  - Support operators: ==, !=, >=, <=, >, <, has, not_has
  - Query game state (RelationshipSystem, QuestSystem, InventoryManager, StatSystem)
  - Return true if all conditions met, false otherwise
  - _Requirements: 26.4, 26.5_

- [ ] 9.3 Implement dialogue node selection and priority
  - Implement getFirstValidNode() method
  - Priority order: quest-urgent flags (100) > quest flags (50) > relationship level > default
  - Filter nodes by conditions, sort by priority
  - Return highest priority valid node or default node
  - _Requirements: 26.7, 26.8_

- [ ] 9.4 Implement dialogue effects execution
  - Implement applyEffects(effects) method
  - Support effect types: set_flag, modify_relationship, give_item, take_item, start_quest, unlock_feature
  - Modify game state through appropriate managers
  - Execute all effects when node/choice selected
  - _Requirements: 26.9, 26.10_

- [ ] 9.5 Implement dialogue navigation
  - Implement selectChoice(choiceIndex) method
  - Validate choice conditions before allowing selection
  - Apply choice effects, transition to nextNodeId
  - Implement advanceDialogue() for auto-advance nodes
  - Return next DialogueNode or null if conversation ends
  - _Requirements: 26.11, 26.12_


- [ ]* 9.6 Write property test for dialogue structure round-trip preservation
  - **Property 12: Dialogue Structure Round-Trip Preservation**
  - **Validates: Requirements 26.6**
  - Test: parse JSON → DialogueFile → serialize → parse produces equivalent structure
  - Verify no data loss in serialization round-trip
  - _Requirements: 26.6_

- [ ] 9.7 Create dialogue data files for NPCs
  - Create JSON dialogue files for all 6 Mentor NPCs (Bjorn, Rosemary, Aldous, Marina, Finn, Celeste)
  - Create JSON dialogue files for all 4 Romance NPCs (Alex/Alexis, Casey/Cameron, River/Riley, Morgan/Mercer)
  - Create dialogue file for Museum Curator (Professor Iris Hartwell)
  - Include greeting variants for different relationship levels
  - Add quest-related dialogue nodes
  - Add crafting menu dialogue nodes
  - Include romance progression dialogue for Romance NPCs
  - _Requirements: 25.1, 25.2, 25.3, 26.13, 26.14, 26.15_

### 10. Garden Breeding System

- [x] 10.1 Implement SeedAttributes data structure
  - Create SeedAttributes class with properties: variety, yieldMultiplier, growthTime, visualVariant, rgbTint, generation, parentIds
  - Implement store-bought seed factory: consistent attributes (yield=1.0, growth=10s)
  - Implement attribute validation: bounds checking for all properties
  - _Requirements: 2.2, 2.3, 2.4_

- [x] 10.2 Implement seed inheritance and breeding logic
  - Implement generateHarvestedSeeds(parentSeed, luck) function
  - Generate 1-3 seeds per harvest
  - Apply attribute variation: yield ±0.15, growth ±1s, RGB ±20
  - Clamp all attributes to valid ranges: yield [0.8, 1.5], growth [8, 12], RGB [0, 255]
  - Apply luck bonus: chance for +0.1 yield on one "lucky" seed
  - Increment generation counter
  - _Requirements: 2.2, 2.4, 2.5_

- [ ]* 10.3 Write property test for harvest dual output guarantee
  - **Property 2: Harvest Dual Output Guarantee**
  - **Validates: Requirements 2.2**
  - Test that harvesting mature crops produces both resources AND seeds
  - Verify never produces only resources or only seeds
  - _Requirements: 2.2_

- [ ]* 10.4 Write property test for seed attribute inheritance bounds
  - **Property 3: Seed Attribute Inheritance Bounds**
  - **Validates: Requirements 2.4**
  - Test that harvested seeds have attributes within valid ranges
  - Verify yieldMultiplier [0.8, 1.5], growthTime [8, 12], visualVariant [0, 7], RGB [0, 255]
  - _Requirements: 2.4_

- [ ] 10.5 Implement seed inventory management
  - Extend InventoryManager with seed-specific storage
  - Track seeds separately from resources with full SeedAttributes
  - Implement sort/filter: by variety, yield, generation, color
  - Implement favorite marking to prevent accidental selling
  - Implement batch sell functionality
  - _Requirements: 2.8_


### 11. Checkpoint - Data Systems Validation

- [x] 11.1 Checkpoint: Data layer integration test
  - Verify PerformanceCalculator correctly maps scores to tiers
  - Test DiminishingReturnsTracker with various play counts and relationship levels
  - Test DialogueManager loads and evaluates dialogue correctly
  - Test garden breeding system produces valid seeds
  - Verify all data systems work together
  - Ensure all tests pass, ask the user if questions arise.

### 12. Mini-Game 1: Mine (Match-3)

- [x] 12.1 Implement MineScene with Match-3 grid rendering
  - Create MineScene class extending Phaser.Scene
  - Render 8x8 tile grid with ore sprites (copper, iron, silver, gold, gems)
  - Implement tile swap input: tap tile, tap adjacent tile to swap
  - Display moves remaining counter (base 20, modified by stamina)
  - Display current score
  - _Requirements: 1.6, 18.2_

- [x] 12.2 Implement Match-3 game logic
  - Detect matches: scan grid for 3+ adjacent identical tiles (horizontal/vertical)
  - Remove matched tiles, apply gravity (tiles fall down)
  - Spawn new tiles from top to fill empty spaces
  - Calculate match score: 3-match=10pts, 4-match=30pts, 5+=100pts
  - Detect and create special tiles from 4+ matches (bomb, line clear, color clear)
  - Implement combo multiplier for sequential matches
  - Track total score and moves used
  - _Requirements: 1.6, 18.2_

- [x] 12.3 Apply player stats to Mine mini-game
  - Calculate moves: base 20 + (stamina / 10)
  - Apply strength to match score: score × (1.0 + strength / 200)
  - Apply luck to special tile spawn rate: 1% chance per luck point
  - _Requirements: 12.2, 12.5, 12.7, 12.10_

- [x] 12.4 Implement Mine session completion and rewards
  - On moves exhausted or player quits, calculate final score
  - Normalize score using PerformanceCalculator.normalizeScore('mine', rawScore)
  - Get reward tier and generate resources
  - Apply DiminishingReturnsTracker modifier
  - Add resources to InventoryManager
  - Display reward summary UI
  - Return to TownHubScene
  - _Requirements: 18.3, 8.1, 9.2_


### 13. Mini-Game 2: Garden (Planting/Harvesting)

- [x] 13.1 Implement GardenScene with plot grid rendering
  - Create GardenScene class extending Phaser.Scene
  - Render 4×4 plot grid (16 base plots, expandable with stamina)
  - Display session timer (120 seconds)
  - Render seed shop button
  - Show planted crops with growth stage sprites (seed → sprout → growing → mature)
  - _Requirements: 1.7, 2.1, 18.2_

- [x] 13.2 Implement planting and growth mechanics
  - Implement seed shop: purchase store-bought seeds with coins
  - Implement plant(plotIndex, seedId) action
  - Start growth timer for planted seed (baseGrowthTime from SeedAttributes)
  - Update sprite to show growth stages over time
  - Mark crop as harvestable when mature
  - _Requirements: 2.1, 2.3_

- [x] 13.3 Implement harvesting with dual output
  - Implement harvest(plotIndex) action on mature crops
  - Generate resource items based on crop variety and yieldMultiplier
  - Apply strength stat to yield: baseYield × (1.0 + strength / 150)
  - Generate 1-3 harvested seeds using generateHarvestedSeeds()
  - Add both resources and seeds to inventory
  - Clear plot for replanting
  - _Requirements: 2.2, 2.5, 12.7_

- [x] 13.4 Apply player stats to Garden mini-game
  - Calculate plot count: base 16 + (stamina / 10)
  - Apply strength to yield multiplier as described above
  - Apply luck to seed attribute quality in generateHarvestedSeeds()
  - _Requirements: 12.2, 12.6, 12.7, 12.10_

- [~] 13.5 Implement Garden session completion and rewards
  - On session timer expires, calculate score
  - Score = (cropsHarvested × cropQuality) + perfectTimingBonus + varietyBonus
  - Normalize score, get reward tier, generate resources
  - Apply diminishing returns modifier
  - Add resources to inventory
  - Display reward summary
  - _Requirements: 18.3, 8.1, 9.2_
  - _Note: Score calculation and PerformanceCalculator integration complete. TODO: DiminishingReturnsTracker integration and reward generation._

### 14. Mini-Game 3: Library (Word Puzzle)

- [x] 14.1 Implement LibraryScene with letter grid
  - Create LibraryScene class extending Phaser.Scene
  - Render 5×5 letter grid with random letters
  - Display timer (base 120s, modified by stamina)
  - Display found words list
  - Display current word being formed
  - _Requirements: 1.8, 18.2_

- [x] 14.2 Implement word formation and validation
  - Implement letter selection: drag or tap letters to form words
  - Track selected letters, highlight them visually
  - On submit, validate word against dictionary (curated word list JSON)
  - If valid: add to found words, award points based on length
  - If invalid: shake animation, clear selection
  - Prevent reusing same letter in one word
  - _Requirements: 1.8, 18.2_


- [~] 14.3 Apply player stats to Library mini-game
  - Calculate time limit: base 120s × (1.0 + stamina / 200)
  - At perception 50+: highlight unused letters
  - At perception 70+: show word hints (partial reveals)
  - Apply luck to rare word bonus scoring
  - _Requirements: 12.2, 12.6, 12.8, 12.10_
  - _Note: Time limit calculation complete. TODO: Perception-based features (letter highlighting, hints) and luck bonuses._

- [~] 14.4 Implement Library session completion and rewards
  - On time expires, calculate score: totalWords × avgWordLength × rarityMultiplier
  - Word length scoring: 3-letter=10pts, 4-letter=25pts, 5-letter=50pts, 6+=100pts
  - Normalize score, get reward tier, generate resources (books, recipes, lore items)
  - Apply diminishing returns modifier
  - Add resources to inventory, display summary
  - _Requirements: 18.3, 8.1, 9.2_
  - _Note: Basic scoring implemented. TODO: PerformanceCalculator integration, reward generation._

### 15. Mini-Game 4: Fishing Dock (Timing/Rhythm)

- [x] 15.1 Implement FishingDockScene with casting mechanics
  - Create FishingDockScene class extending Phaser.Scene
  - Render water with fish indicators at depths
  - Implement cast: drag to set power/angle, release to cast
  - Show fishing line in water
  - Display timer and fish caught count
  - _Requirements: 1.9, 18.2_

- [x] 15.2 Implement bite detection and reel mechanics
  - After cast, wait for bite (cooldown 2-8s, reduced by stamina)
  - On bite: trigger audio/visual cue
  - Start reel sequence: 3-8 button prompts
  - Display timing indicator moving through zones (miss, good, perfect)
  - Player must hit button when indicator in perfect zone
  - Track perfect hits vs misses
  - If too many misses: fish escapes, if successful: catch fish
  - _Requirements: 1.9, 18.2_

- [x] 15.3 Apply player stats to Fishing Dock mini-game
  - Reduce bite cooldown with stamina: fewer seconds between bites
  - Apply strength to fish size/quality multiplier
  - Apply dexterity to timing window: 0.3s base → 0.6s at 100 dexterity
  - Apply luck to rare fish spawn rate
  - _Requirements: 12.2, 12.6, 12.7, 12.9, 12.10_

- [~] 15.4 Implement Fishing Dock session completion and rewards
  - Calculate score: sum of (fish.size × fish.rarity × perfectHitMultiplier)
  - PerfectHitMultiplier: 2x if all timing hits perfect, else 1x
  - Normalize score, get reward tier, generate resources (fish, shells, pearls)
  - Apply diminishing returns modifier
  - Add resources to inventory, display summary
  - _Requirements: 18.3, 8.1, 9.2_
  - _Note: Score calculation and PerformanceCalculator integration complete. TODO: DiminishingReturnsTracker integration and reward generation._

### 16. Mini-Game 5: Forest (Memory/Concentration)

- [x] 16.1 Implement ForestScene with card grid
  - Create ForestScene class extending Phaser.Scene
  - Render 4×4 card grid (8 pairs) face-down
  - Display moves remaining counter (base 30, modified by stamina)
  - Display pairs matched counter
  - _Requirements: 1.10, 18.2_


- [x] 16.2 Implement memory matching logic
  - On card tap: flip card face-up, show resource sprite
  - Track currently revealed cards (max 2)
  - If 2 cards match: keep face-up, increment pairs matched, award streak bonus
  - If 2 cards don't match: flip back after brief delay
  - Decrement moves on each attempt
  - Track consecutive match streak for bonus scoring
  - _Requirements: 1.10, 18.2_

- [x] 16.3 Apply player stats to Forest mini-game
  - Calculate moves: base 30 + (stamina / 10)
  - Apply perception to reveal duration: 2.0s base → 3.5s at 100 perception
  - Apply luck: chance for "hint" revealing one unmatched pair after failed match
  - _Requirements: 12.2, 12.6, 12.8, 12.10_
  - _Note: Moves calculation complete. TODO: Perception reveal duration and luck hint features._

- [~] 16.4 Implement Forest session completion and rewards
  - Calculate score: (pairsMatched × 100) - (moves × 5) + streakBonus
  - StreakBonus: +50 per consecutive match without failure
  - Normalize score, get reward tier, generate resources (mushrooms, berries, herbs)
  - Apply diminishing returns modifier
  - Add resources to inventory, display summary
  - _Requirements: 18.3, 8.1, 9.2_
  - _Note: Score calculation complete. TODO: PerformanceCalculator integration, reward generation._

### 17. Mini-Game 6: Studio (Pattern Puzzle)

- [x] 17.1 Implement StudioScene with canvas and palette
  - Create StudioScene class extending Phaser.Scene
  - Render 8×8 canvas grid
  - Display target pattern semi-transparently as overlay guide
  - Render shape/color palette: 4 shapes × 6 colors
  - Display timer (90 seconds)
  - Show selected shape and color
  - _Requirements: 1.11, 18.2_

- [x] 17.2 Implement pattern placement mechanics
  - Generate random target pattern: 8-24 shapes with positions, shapes, colors
  - Implement palette selection: tap to select shape and color
  - Implement canvas placement: tap canvas to place selected shape at position
  - Allow drag to reposition placed shapes
  - Render player's placed shapes overlaying target pattern
  - _Requirements: 1.11, 18.2_

- [x] 17.3 Apply player stats to Studio mini-game
  - Apply perception to pattern clarity: reduce target transparency at 70+ perception
  - Apply dexterity to placement: enable snap-to-grid assistance
  - Apply luck to perfect placement bonus scoring
  - _Requirements: 12.2, 12.8, 12.9, 12.10_

- [~] 17.4 Implement Studio session completion and rewards
  - On time expires or player clicks "Check", compare placed shapes to target
  - Calculate accuracy: pixel distance for each shape
  - Score = (correctPlacements × accuracy) + timeBonus + perfectBonus
  - PerfectBonus: +200 if all shapes within 5px of target
  - Normalize score, get reward tier, generate resources (art supplies, pigments, canvases)
  - Apply diminishing returns modifier
  - Add resources to inventory, display summary
  - _Requirements: 18.3, 8.1, 9.2_
  - _Note: Score calculation and perfect bonus logic complete. TODO: PerformanceCalculator integration, reward generation._


### 18. Checkpoint - Mini-Games Validation

- [~] 18.1 Checkpoint: All mini-games playable and scoring correctly
  - Play each mini-game and verify mechanics work as designed
  - Verify stat modifiers apply correctly to each mini-game
  - Test reward tier calculation produces expected resources
  - Test diminishing returns reduces rewards correctly
  - Ensure all mini-games integrate with core systems
  - Ensure all tests pass, ask the user if questions arise.

### 19. Town Hub and Navigation

- [~] 19.1 Implement TownHubScene as central navigation menu
  - Create TownHubScene class extending Phaser.Scene
  - Render menu buttons for all 6 resource-gathering locations
  - Render buttons for Buildings-as-UI: PlayerHome, Museum
  - Render buttons for 6 Dig Sites (initially locked)
  - Display location status: unlocked/locked, play count today, NPC relationship icon
  - _Requirements: 1.1, 1.2, 27.1, 27.2_

- [~] 19.2 Implement location unlocking progression
  - Start with Mine and Garden unlocked (tutorial locations)
  - Unlock Library/Fishing Dock after tutorial quest completion
  - Unlock Forest and Studio based on quest progression
  - Unlock Dig Sites progressively through archaeology quests
  - Update TownHub UI to show newly unlocked locations
  - _Requirements: 20.14, 31.2_

- [~] 19.3 Implement location-to-mini-game scene transitions
  - On location button click, transition to corresponding Scene
  - Mine → MineScene, Garden → GardenScene, etc.
  - Pass player stats, equipped tools, and relationship data to mini-game scene
  - Record play in DiminishingReturnsTracker
  - _Requirements: 1.4, 1.5, 18.1, 18.2_

- [ ]* 19.4 Write property test for location-mini-game mapping consistency
  - **Property 1: Location-MiniGame Mapping Consistency**
  - **Validates: Requirements 1.4**
  - Test that each location ID always launches the same mini-game scene
  - Verify mapping is deterministic across multiple calls
  - _Requirements: 1.4_

### 20. NPC Interaction UI

- [~] 20.1 Implement DialogueScene overlay
  - Create DialogueScene class as overlay scene
  - Render dialogue box with text display
  - Render NPC character portrait
  - Display dialogue choices as buttons
  - Implement text typewriter effect (optional polish)
  - _Requirements: 25.1, 25.2_

- [~] 20.2 Integrate DialogueManager with DialogueScene
  - On NPC interaction, launch DialogueScene overlay
  - Load NPC dialogue via DialogueManager
  - Display current node text and portrait
  - Render available choices (filtered by conditions)
  - On choice selection, call DialogueManager.selectChoice()
  - Update display to show next node or close if conversation ends
  - _Requirements: 26.1, 26.11, 26.12_


- [~] 20.3 Implement GiftingScene overlay
  - Create GiftingScene class as overlay scene
  - Display player's inventory filtered to giftable items
  - Show NPC gift preferences (loved, liked, neutral icons)
  - On item selection, call RelationshipSystem.giveGift()
  - Display relationship points gained with animation
  - Update inventory and close scene
  - _Requirements: 3.5, 28.1, 28.2_

- [~] 20.4 Implement CraftingScene overlay
  - Create CraftingScene class as overlay scene
  - Load crafting recipes for current NPC
  - Filter recipes by unlock level (NPC relationship level)
  - Display recipe requirements and player's current resources
  - On craft button, call CraftingSystem.craftItem()
  - Show crafted item animation, update inventory
  - _Requirements: 11.1, 11.2, 11.3_

### 21. Buildings-as-UI: PlayerHome and Museum

- [~] 21.1 Implement PlayerHomeScene for relationship overview
  - Create PlayerHomeScene class extending Phaser.Scene
  - Display all NPC portraits with relationship level indicators
  - Show relationship progress bars (points toward next level)
  - Show active quests per NPC
  - Allow navigation to individual NPC dialogue from this screen
  - _Requirements: 27.3, 27.4_

- [~] 21.2 Implement MuseumScene for artifact collection display
  - Create MuseumScene class extending Phaser.Scene
  - Display artifact collections organized by dig site theme
  - Show completed collections with highlight/glow effect
  - Display collection bonuses (stat increases) when complete
  - Allow player to read artifact lore descriptions
  - Include Museum Curator (Professor Iris) dialogue option
  - _Requirements: 1.2, 21.4, 21.5, 21.6, 22.1, 22.2, 22.3_

### 22. Archaeology Mini-Game: Tile Arrangement Puzzle

- [~] 22.1 Implement base DigSiteScene with tile puzzle mechanics
  - Create base DigSiteScene class (extended by specific dig sites)
  - Render scrambled tile grid representing artifact fragments
  - Implement drag-and-drop or swap tiles to rearrange
  - Track tile positions and compare to target arrangement
  - Display progress indicator (percentage correct)
  - _Requirements: 1.5, 21.1, 21.2, 21.3_

- [~] 22.2 Implement puzzle completion and artifact rewards
  - On puzzle solve (all tiles correct), award artifact from dig site collection
  - Add artifact to player's collection (tracked in SaveSystem)
  - Check if collection is now complete
  - If complete, award collection bonus (permanent stat increase)
  - Display artifact discovery animation and lore text
  - _Requirements: 21.7, 21.8, 21.9, 22.4, 22.5_


- [~] 22.3 Create specific dig site scenes
  - Extend DigSiteScene to create: TownRuinsScene, OldLibraryBasementScene, ForestShrineScene, MineDepthsScene, UnderwaterTempleScene, SacredGroveScene
  - Define artifact collections per dig site (6-8 artifacts each)
  - Set collection themes and stat bonuses
  - Create tile puzzle images for each artifact
  - _Requirements: 1.3, 21.10, 21.11, 22.6_

- [~] 22.4 Apply player stats to archaeology puzzles
  - Apply perception to tile arrangement: show hints at 50+ perception
  - Apply luck to rare artifact drop chance
  - _Requirements: 12.8, 12.10, 21.12_

### 23. Tutorial Implementation

- [~] 23.1 Implement tutorial sequence flow
  - Create tutorial overlay system for first-time guidance
  - Implement Step 1: Arrival scene with narrative text
  - Implement Step 2: Broken tools discovery in Garden
  - Implement Step 3: Meeting Bjorn at Mine with dialogue
  - Implement Step 4: First Mine mini-game with tutorial overlays
  - Implement Step 5: Crafting Copper Hoe with Bjorn
  - Implement Step 6: Garden unlocked with planting tutorial
  - Track tutorial progress in SaveSystem to prevent repetition
  - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8, 20.9, 20.10, 20.11, 20.12, 20.13, 20.14_

- [~] 23.2 Implement tutorial quest chain
  - Create "Tool Trouble" quest: meet Bjorn, gather copper
  - Create "Getting Started" quest: plant and harvest in Garden
  - Create "Meet Your Neighbors" quest: visit Library or Fishing Dock
  - Link quests to tutorial steps with rewards and unlocks
  - _Requirements: 20.1 through 20.14_

### 24. Gender Preference System

- [~] 24.1 Implement gender preference selection at game start
  - Create character setup scene during new game flow
  - Display gender preference options: "Interested in: Men / Women / Everyone"
  - Store selection in SaveSystem
  - _Requirements: 4.1, 4.2_

- [~] 24.2 Implement Romance NPC adaptation
  - Define name variants per Romance NPC (Alex/Alexis, Casey/Cameron, River/Riley, Morgan/Mercer)
  - Define pronoun sets (he/him, she/her, they/them) per variant
  - Load appropriate character portraits per gender preference
  - Apply adaptation when loading Romance NPC data
  - Keep Mentor NPCs fixed (no adaptation)
  - _Requirements: 4.3, 4.4, 4.5, 4.6_

### 25. Mobile Platform Integration

- [~] 25.1 Configure Capacitor for iOS and Android deployment
  - Install Capacitor CLI and dependencies
  - Configure capacitor.config.ts with app ID and platform settings
  - Add iOS and Android platforms
  - Configure app icons and splash screens
  - _Requirements: 16.1_


- [~] 25.2 Implement touch controls for all mini-games
  - Ensure all mini-games support touch input (tap, drag, swipe)
  - Add touch feedback: visual highlights on touch
  - Implement touch-friendly button sizes (min 44×44 CSS pixels)
  - Test touch input on Mine, Garden, Library, Fishing Dock, Forest, Studio
  - _Requirements: 16.2_

- [~] 25.3 Implement responsive UI scaling
  - Configure Phaser game scaling: RESIZE or FIT mode
  - Test UI on various screen sizes and aspect ratios
  - Ensure UI elements remain accessible on small and large screens
  - Support portrait and landscape orientations where applicable
  - _Requirements: 16.3_

- [~] 25.4 Implement mobile lifecycle event handling
  - Listen for app pause event (backgrounded)
  - Trigger SaveSystem.save() on pause (< 2 second target)
  - Listen for app resume event (foregrounded)
  - Restore game state and resume gameplay
  - _Requirements: 16.4, 16.5_

### 26. UI Polish and Accessibility

- [~] 26.1 Implement InventoryScene for resource management
  - Create InventoryScene as overlay or dedicated scene
  - Display all resources organized by category
  - Display seeds separately with sort/filter options
  - Show resource quantities and item descriptions
  - _Requirements: 9.3_

- [~] 26.2 Implement StatsScene for stat display
  - Create StatsScene showing all 5 player stats
  - Display stat values and effects (what each stat does)
  - Show active consumable effects and remaining duration
  - Show equipped tools per location
  - _Requirements: 12.1, 12.2_

- [~] 26.3 Implement PauseScene overlay
  - Create PauseScene as overlay on any scene
  - Display pause menu: Resume, Inventory, Stats, Save, Quit to Menu
  - Implement scene navigation from pause menu
  - _Requirements: General usability_

- [~] 26.4 Implement colorblind mode accessibility setting
  - Add colorblind mode toggle in settings
  - Apply colorblind-friendly palette adjustments to mini-game visuals
  - Test with Match-3 ore colors, pattern puzzle colors, memory card colors
  - _Requirements: Accessibility best practices_

### 27. Checkpoint - Full Game Integration

- [~] 27.1 Checkpoint: Complete game loop validation
  - Play through full tutorial sequence
  - Test all 6 mini-games with stats and rewards
  - Test NPC interactions: dialogue, gifting, crafting
  - Test relationship progression and benefits
  - Test quest completion and rewards
  - Test archaeology puzzles and collection bonuses
  - Test save/load preserves all game state
  - Verify mobile build runs on iOS and Android
  - Ensure all tests pass, ask the user if questions arise.


### 28. Final Polish and Optimization

- [~] 28.1 Optimize asset loading and performance
  - Implement texture atlases for sprite sheets
  - Lazy-load assets for scenes not immediately needed
  - Profile performance on mid-range mobile devices
  - Target 60fps, optimize where needed
  - _Requirements: Performance target specifications_

- [~] 28.2 Add audio and sound effects
  - Add background music per scene (town hub, mini-games, etc.)
  - Add sound effects for interactions (button clicks, resource collection, matches, etc.)
  - Implement audio settings: volume control, mute toggle
  - _Requirements: Polish and player experience_

- [~] 28.3 Add particle effects and visual polish
  - Add particle effects for resource collection
  - Add match explosions in Match-3
  - Add sparkles for successful actions (crafting, quest completion)
  - Add screen transitions and fade effects
  - _Requirements: Polish and player experience_

- [~] 28.4 Implement daily reset scheduler
  - Add daily reset timer tracking in SaveSystem
  - Reset DiminishingReturnsTracker play counts at midnight
  - Reset gift fatigue counters at midnight
  - Display "New Day" notification on first play after reset
  - _Requirements: 8.5_

### 29. Final Validation and Testing

- [~] 29.1 Comprehensive integration testing
  - Test complete 15-20 hour gameplay loop
  - Verify all 6 Mentor NPCs can reach level 6
  - Verify at least one Romance NPC can reach Partner level
  - Test all crafting recipes unlock and function correctly
  - Test all quest arcs complete correctly
  - Test all archaeology collections award bonuses
  - _Requirements: All requirements_

- [~] 29.2 Performance and memory testing on mobile
  - Profile memory usage, ensure < 200MB on mobile
  - Test save/load times, ensure < 2 seconds
  - Test app backgrounding and resuming
  - Test on various iOS and Android devices
  - _Requirements: 16.5, Performance specifications_

- [~] 29.3 Accessibility and usability testing
  - Test colorblind mode on all mini-games
  - Test touch controls for responsiveness
  - Verify all UI text is readable on small screens
  - Test with different player skill levels (accessibility floor)
  - _Requirements: Accessibility requirements_

- [~] 29.4 Final bug fixes and polish
  - Address any bugs found during testing
  - Final balance adjustments to mini-game difficulty
  - Final tuning of relationship progression pacing
  - Final review of dialogue and narrative content
  - _Requirements: Quality assurance_


## Notes

- Tasks marked with `*` are optional property-based test tasks and can be skipped for faster MVP
- Each task explicitly references specific requirements for full traceability
- Property tests validate universal correctness properties defined in the design document
- Checkpoints ensure incremental validation and provide opportunities to address issues early
- The implementation builds incrementally: infrastructure → core systems → mini-games → integration → polish
- All core gameplay systems are implemented before mini-games to enable proper integration
- Tutorial implementation comes after mini-games are functional to ensure smooth first-time experience
- Mobile platform integration is tested throughout but finalized near the end
- Final validation includes comprehensive testing across all systems and platforms

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": ["1.1", "1.2"]
    },
    {
      "id": 1,
      "tasks": ["1.3", "1.4"]
    },
    {
      "id": 2,
      "tasks": ["2.1", "2.3", "2.6", "3.1", "4.1", "5.1", "7.1", "8.1", "9.1", "10.1"]
    },
    {
      "id": 3,
      "tasks": ["2.2", "2.4", "2.5", "2.7", "3.2", "3.4", "3.6", "4.2", "5.2", "5.3", "7.2", "7.3", "8.2", "9.2", "10.2"]
    },
    {
      "id": 4,
      "tasks": ["3.3", "3.5", "3.7", "3.8", "4.3", "5.4", "5.5", "7.4", "7.5", "9.3", "9.4", "10.3", "10.4", "10.5"]
    },
    {
      "id": 5,
      "tasks": ["6.1", "9.5", "9.6", "9.7"]
    },
    {
      "id": 6,
      "tasks": ["11.1", "12.1", "13.1", "14.1", "15.1", "16.1", "17.1"]
    },
    {
      "id": 7,
      "tasks": ["12.2", "13.2", "14.2", "15.2", "16.2", "17.2"]
    },
    {
      "id": 8,
      "tasks": ["12.3", "13.3", "14.3", "15.3", "16.3", "17.3"]
    },
    {
      "id": 9,
      "tasks": ["12.4", "13.4", "14.4", "15.4", "16.4", "17.4"]
    },
    {
      "id": 10,
      "tasks": ["13.5", "18.1"]
    },
    {
      "id": 11,
      "tasks": ["19.1", "19.2"]
    },
    {
      "id": 12,
      "tasks": ["19.3", "19.4", "20.1"]
    },
    {
      "id": 13,
      "tasks": ["20.2", "20.3", "20.4", "21.1", "22.1"]
    },
    {
      "id": 14,
      "tasks": ["21.2", "22.2", "22.4"]
    },
    {
      "id": 15,
      "tasks": ["22.3", "24.1"]
    },
    {
      "id": 16,
      "tasks": ["23.1", "23.2", "24.2"]
    },
    {
      "id": 17,
      "tasks": ["25.1", "25.2", "25.3"]
    },
    {
      "id": 18,
      "tasks": ["25.4", "26.1", "26.2", "26.3", "26.4"]
    },
    {
      "id": 19,
      "tasks": ["27.1"]
    },
    {
      "id": 20,
      "tasks": ["28.1", "28.2", "28.3", "28.4"]
    },
    {
      "id": 21,
      "tasks": ["29.1", "29.2", "29.3"]
    },
    {
      "id": 22,
      "tasks": ["29.4"]
    }
  ]
}
```

