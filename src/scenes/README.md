# Scenes Directory

This directory contains all Phaser game scenes for Cozy Town Life Sim.

## Scene Categories

### Core Game Scenes
- `BootScene.ts` - Initial loading and asset preload
- `MainMenuScene.ts` - Title screen, new game/continue
- `TownHubScene.ts` - Menu-based navigation to all locations
- `PlayerHomeScene.ts` - Relationship overview UI
- `MuseumScene.ts` - Artifact collection display

### Location Scenes (Resource Gathering)
- `MineScene.ts` - Match-3 mini-game + Blacksmith NPC
- `GardenScene.ts` - Planting/harvesting + breeding mechanics
- `LibraryScene.ts` - Word puzzle mini-game
- `FishingDockScene.ts` - Timing/rhythm mini-game
- `ForestScene.ts` - Memory/concentration mini-game
- `StudioScene.ts` - Pattern puzzle mini-game

### Dig Site Scenes (Archaeology)
- `TownRuinsScene.ts` - Starter dig site + Archaeologist NPC
- `OldLibraryBasementScene.ts`
- `ForestShrineScene.ts`
- `MineDepthsScene.ts`
- `UnderwaterTempleScene.ts`
- `SacredGroveScene.ts`

### UI Overlay Scenes
- `DialogueScene.ts` - NPC conversations with portraits
- `GiftingScene.ts` - Gift selection interface
- `CraftingScene.ts` - Crafting interface with Mentor NPCs
- `InventoryScene.ts` - Resource and item management
- `StatsScene.ts` - Player stat display and explanation
- `PauseScene.ts` - Pause menu

## Scene Lifecycle

Each Phaser scene has the following lifecycle methods:
- `init(data)` - Receives data passed from other scenes
- `preload()` - Load assets needed for this scene
- `create()` - Initialize game objects and systems
- `update(time, delta)` - Called every frame

## Scene Communication

Scenes communicate via:
- `this.scene.start(key, data)` - Stop current, start new scene with data
- `this.scene.launch(key, data)` - Start scene in parallel (for overlays)
- `this.scene.sleep(key)` - Pause a scene
- `this.scene.wake(key)` - Resume a paused scene
- `this.scene.stop(key)` - Stop and remove a scene
- Events via `this.game.events` or `this.scene.get(key).events`
