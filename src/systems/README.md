# Systems Directory

This directory contains core game systems that manage game state and logic.

## Core Systems

### NPCManager
Manages all NPCs in the game, including:
- Mentor NPCs (6 total, one per resource location)
- Romance NPCs (4 total, gender-adaptive)
- Museum Curator
- NPC state and availability

### RelationshipSystem
Handles NPC relationship mechanics:
- Relationship meters (0-100)
- Romance meters for Romance NPCs
- Relationship level progression
- Heart event triggers
- Gifting mechanics and preferences

### QuestSystem
Manages quest lifecycle:
- Quest availability based on NPC relationships
- Quest requirements (resources, actions)
- Quest completion tracking
- Quest rewards (resources, tools, stat increases)

### InventoryManager
Tracks player resources and items:
- Unlimited inventory capacity
- Resource quantities
- Item organization by category
- Resource addition/removal
- Prevents negative quantities

### StatSystem
Manages player stats:
- Five core stats: Stamina, Strength, Perception, Dexterity, Luck
- Stat ranges (0-100)
- Stat increases from quests, consumables, tools, collections
- Stat effect calculations for mini-games

### CraftingSystem
Handles crafting mechanics:
- Recipe management
- Resource requirement checking
- Crafting execution with Mentor NPCs
- Item creation and inventory updates

### DialogueManager
Manages NPC dialogue system:
- JSON-based dialogue data loading and caching
- Condition evaluation for dialogue branching
  - Relationship level checks
  - Quest flag checks
  - Inventory item checks
  - Player stat checks
  - Cross-NPC relationship checks
- Support for 8 operators: ==, !=, >=, <=, >, <, has, not_has
- Dialogue node selection based on priority
- Character portrait display coordination

**Task 9.2 Implementation:**
The `checkConditions()` method evaluates all dialogue conditions using AND logic. It queries game state through dependency injection (StatSystem, InventoryManager, RelationshipProvider, QuestProvider) to determine if dialogue nodes or choices should be available to the player.

### SaveSystem
Handles game persistence:
- LocalStorage save/load
- JSON serialization of game state
- Auto-save on background/visibility change
- Save data versioning

### ArchaeologySystem
Manages dig site mechanics:
- Artifact discovery
- Collection completion tracking
- Collection bonuses
- Dig site progression

### GardenBreedingSystem
Handles garden breeding mechanics:
- Seed attribute tracking
- Plant breeding combinations
- Trait inheritance
- Rare plant discovery

### PerformanceCalculator
Calculates mini-game performance:
- Stat-based bonuses
- Tool modifiers
- Consumable effects
- Score and reward calculations

### DiminishingReturnsTracker
Manages daily play count tracking and drop rate modifiers:
- Tracks play counts per location per day
- Calculates drop rate modifiers (100%, 50%, or 25%)
- Integrates with Mentor NPC relationship levels
- Daily reset functionality
- Base 5 plays at Stranger level, scaling up to 15 plays at Respected Elder level
- Prevents excessive grinding while allowing continued play

**Task 8.1 Implementation:**
The system tracks play counts for each location and applies diminishing returns modifiers based on the player's relationship level with the associated Mentor NPC. Play counts within the normal play limit receive 100% drop rate, exceeding the limit reduces to 50%, and significantly exceeding reduces to 25%.

## System Architecture Pattern

Systems follow a singleton pattern and are accessed via static methods or through the game's data manager:

```typescript
export class SystemName {
  private static instance: SystemName;

  private constructor() {
    // Initialize system
  }

  public static getInstance(): SystemName {
    if (!SystemName.instance) {
      SystemName.instance = new SystemName();
    }
    return SystemName.instance;
  }

  // System methods
}
```

Systems communicate with scenes via events and shared game data.
