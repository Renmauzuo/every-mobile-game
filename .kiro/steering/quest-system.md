---
inclusion: fileMatch
fileMatchPattern: "**/systems/Quest*.ts,**/systems/IntroQuest*.ts,**/systems/GameEventBus.ts,**/ui/QuestHUD.ts,**/data/quests/**"
---

# Quest & Event System Architecture

## Event-Driven Design

The game uses a **GameEventBus** (`src/systems/GameEventBus.ts`) as the central decoupling layer between gameplay systems and quest/achievement tracking.

### Key Events

| Event | Payload | Emitted By |
|-------|---------|------------|
| `item.acquired` | `{ itemId, quantity, source? }` | `InventoryManager.addItem()` |
| `item.removed` | `{ itemId, quantity, reason? }` | `InventoryManager.removeItem()` |
| `location.visited` | `{ locationId, sceneKey }` | `SceneTransitionManager` (both transition methods) |
| `npc.talked` | `{ npcId }` | Dialogue scenes (emit manually) |
| `action.performed` | `{ actionId, data? }` | Any system with custom actions |
| `quest.started` | `{ questId }` | `IntroQuestManager` |
| `quest.completed` | `{ questId }` | `IntroQuestManager.markCompleted()` |
| `craft.completed` | `{ recipeId, outputItemId, quantity }` | Crafting system (emit manually) |

### Adding New Events

Add the event type to `GameEvents` interface in `GameEventBus.ts`, then emit from the appropriate system.

## Quest Tracking (QuestTracker)

`src/systems/QuestTracker.ts` listens to GameEventBus and automatically tracks progress for active quests.

### Standard Requirement Types (handled automatically)

- **`resource`**: Increments when `item.acquired` fires with matching `resourceId`
- **`action`**: Completes when `location.visited` matches (supports OR-style like `visit_library_or_fishing_dock`) or `action.performed` matches exactly
- **`relationship`**: Must be updated manually via `setProgress()` (relationship system doesn't emit events yet)

### Custom/Unique Steps

For non-standard quest steps, either:
1. Emit `action.performed` with a unique `actionId` that matches the requirement's `actionId`
2. Call `questTracker.setProgress(questId, requirementIndex, currentValue)` directly

### Save/Load

- `questTracker.exportProgress()` → `Record<string, number[]>` (quest ID → array of current counts)
- `questTracker.importProgress(data)` → restores progress after `trackQuest()` is called for each quest

## Intro Quest Chain (IntroQuestManager)

`src/systems/IntroQuestManager.ts` manages the Tool Trouble → Getting Started → Meet Neighbors chain.

### Key Principle: Decoupled from Tutorial

The tutorial overlay (`TutorialSystem`) is **purely cosmetic guidance**. The intro quests activate and progress regardless of whether the tutorial is shown or skipped. This means:

- New game → `IntroQuestManager` activates "Tool Trouble" immediately
- Skip tutorial → quests still active, just no overlay guiding you
- Tutorial and quests can coexist but neither depends on the other

### Quest Chaining

When a quest completes, `IntroQuestManager` checks `TUTORIAL_QUEST_PROGRESSION` in `tutorialQuests.ts` and activates the next quest in the chain.

## Quest HUD (QuestHUD)

`src/ui/QuestHUD.ts` renders below the day/time display (top-left, starting at Y=60).

- Shows "Active Quests:" header
- Lists each tracked quest title + per-requirement progress
- Updates via `questHUD.update(trackedQuests)` callback from IntroQuestManager
- Currently integrated in `TownHubScene.create()`

### Expanding to Other Scenes

To show the QuestHUD on another scene, instantiate it in that scene's `create()` method and wire it to the same IntroQuestManager (or a shared quest tracker singleton).

## InventoryManager (Singleton)

`src/managers/InventoryManager.ts` is a **singleton** that persists across scene transitions.

### Usage

```typescript
// Get the shared instance (all scenes use this)
const inventory = InventoryManager.getInstance();

// Add/remove items — automatically emits GameEventBus events
inventory.addItem('ore_copper', 2, 'mine');
inventory.removeItem('ore_copper', 2, 'crafting');

// Load from save data (call once when starting/loading a game)
inventory.loadFromSaveData(saveData.inventory.items);

// Sync back to save data before saving
saveData.inventory.items = inventory.toSaveData();

// Reset for new game or testing
InventoryManager.resetInstance();
```

### Key Rules

1. **Never create `new InventoryManager()` in production code** — always use `getInstance()`
2. **Never manipulate `saveData.inventory.items` directly** — always go through the singleton
3. Call `loadFromSaveData()` once at game start / load, not on every scene transition
4. Call `toSaveData()` when saving to persist the current state
5. Events (`item.acquired`, `item.removed`) fire automatically from `addItem`/`removeItem`

## Adding a New Quest

1. Define the `Quest` object in the appropriate data file under `src/data/quests/`
2. Register it with `QuestSystem.addQuest()`
3. Track it with `QuestTracker.trackQuest(quest, currentInventory)`
4. If it should chain from another quest, add to `TUTORIAL_QUEST_PROGRESSION` (or a new progression map)
5. The QuestTracker handles progress automatically for resource/action requirements
