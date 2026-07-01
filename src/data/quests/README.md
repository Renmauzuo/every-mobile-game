# Quest Data

This directory contains quest data definitions for the Cozy Town Life Sim game.

## Overview

Quests are defined as data objects that conform to the `Quest` interface. Each quest includes:

- **id**: Unique identifier
- **title**: Display name
- **description**: Quest objective text
- **npcId**: NPC who offers the quest
- **status**: Initial state ('locked', 'available', 'active', 'completed')
- **requirements**: Array of conditions to complete the quest
- **rewards**: Array of rewards granted on completion
- **unlocksAt**: Relationship level required to access the quest

## Tutorial Quest Chain

The tutorial quest chain introduces players to core gameplay mechanics:

### 1. Tool Trouble
**NPC**: Bjorn (Blacksmith)  
**Goal**: Gather 2 copper ore from the Mine  
**Unlocks**: Garden location  
**Teaches**: Resource gathering, crafting system, relationship system

**Requirements**:
- 2x Copper Ore

**Rewards**:
- Copper Pickaxe (tool)
- +50 relationship points with Bjorn
- +2 Strength

### 2. Getting Started
**NPC**: Rosemary (Botanist)  
**Goal**: Plant and harvest 3 carrots  
**Unlocks**: Library and Fishing Dock locations  
**Teaches**: Garden mechanics, planting/harvesting

**Requirements**:
- 3x Carrot

**Rewards**:
- 5x Carrot Seeds
- 3x Lettuce Seeds
- +50 relationship points with Rosemary
- +3 Stamina

### 3. Meet Your Neighbors
**NPC**: Rosemary (Botanist)  
**Goal**: Visit the Library OR Fishing Dock  
**Unlocks**: Town Ruins (archaeology), Forest and Studio locations  
**Teaches**: Town exploration, location variety

**Requirements**:
- Visit Library (action) OR Visit Fishing Dock (action)

**Rewards**:
- Town Map Fragment (quest item)
- 100 Coins
- +30 relationship points with Rosemary
- +3 Perception

## Quest Progression System

### Location Unlocks

Locations unlock as quests are completed:

```
Game Start → Mine (available immediately)
    ↓
Tool Trouble Complete → Garden
    ↓
Getting Started Complete → Library, Fishing Dock
    ↓
Meet Neighbors Complete → Town Ruins (archaeology)
    ↓
Tutorial Complete → Forest, Studio
```

### Helper Functions

The module provides utility functions for quest management:

#### `isTutorialComplete(completedQuests: string[]): boolean`
Checks if all tutorial quests have been completed.

```typescript
if (isTutorialComplete(player.completedQuests)) {
  // Unlock advanced features
}
```

#### `getNextTutorialQuest(completedQuests: string[]): Quest | null`
Returns the next available tutorial quest, or null if tutorial is complete.

```typescript
const nextQuest = getNextTutorialQuest(player.completedQuests);
if (nextQuest) {
  // Show quest to player
}
```

#### `getUnlockedLocations(completedQuests: string[]): string[]`
Returns array of location IDs that should be accessible based on quest progress.

```typescript
const locations = getUnlockedLocations(player.completedQuests);
// Use to filter TownHub location buttons
```

## Quest Requirement Types

### Resource Requirements
```typescript
{
  type: 'resource',
  resourceId: 'copper_ore',
  quantity: 2
}
```

### Action Requirements
```typescript
{
  type: 'action',
  actionId: 'visit_library'
}
```

### Relationship Requirements
```typescript
{
  type: 'relationship',
  npcId: 'bjorn_blacksmith',
  relationshipLevel: 2
}
```

### Collection Requirements
```typescript
{
  type: 'collection',
  collectionId: 'town_ruins_artifacts'
}
```

## Quest Reward Types

### Resource Rewards
```typescript
{
  type: 'resource',
  resourceId: 'carrot_seeds',
  quantity: 5
}
```

### Tool Rewards
```typescript
{
  type: 'tool',
  toolId: 'copper_pickaxe',
  quantity: 1
}
```

### Stat Rewards
```typescript
{
  type: 'stat',
  statType: 'strength',
  statIncrease: 2
}
```

### Relationship Rewards
```typescript
{
  type: 'relationship',
  npcId: 'bjorn_blacksmith',
  relationshipIncrease: 50
}
```

## Integration with QuestSystem

The QuestSystem (when implemented) should:

1. Load quest data from this module
2. Track quest status (locked → available → active → completed)
3. Check requirements against game state
4. Award rewards when quests complete
5. Update quest status based on progression map
6. Trigger location unlocks via TownHubScene

Example usage:
```typescript
import { TUTORIAL_QUEST_CHAIN, getNextTutorialQuest } from './data/quests';

// In QuestSystem initialization
this.quests = TUTORIAL_QUEST_CHAIN;

// When player completes requirements
if (this.checkRequirements(questId)) {
  this.completeQuest(questId);
  this.unlockNextQuests(questId);
}

// In UI
const nextQuest = getNextTutorialQuest(this.completedQuests);
if (nextQuest) {
  this.showQuestPrompt(nextQuest);
}
```

## Future Expansion

Additional quest files to be added:

- `mentorQuests.ts` - Relationship quests for each Mentor NPC
- `romanceQuests.ts` - Romance progression quests
- `questArcs.ts` - Long-term quest chains (Community Center, Ancient Tree, etc.)
- `sideQuests.ts` - Optional standalone quests

## Testing

Tests are provided in `tutorialQuests.test.ts` to validate:
- Quest data structure correctness
- Progression logic
- Location unlock sequences
- Helper function behavior
- Reward and requirement validation

Run tests with:
```bash
npm test -- tutorialQuests.test.ts
```
