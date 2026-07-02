# FishingDockScene - Bite Detection and Reel Mechanics

## Task 15.2 Implementation

This document describes the bite detection and reel mechanics implementation for the Fishing Dock mini-game.

## Features Implemented

### 1. Bite Detection
- **Bite Cooldown**: Random delay between 2-8 seconds after casting
- **Stamina Effect**: Higher stamina reduces bite cooldown
  - Low stamina (10): ~1.9-7.8s cooldown
  - High stamina (100): ~1.0-6.0s cooldown
- **Visual Cue**: Bobber dips sharply when bite occurs
- **Audio Cue**: Flashing red text "BITE! Press SPACE to start reeling!"

### 2. Reel Sequence
- **Button Prompts**: 3-8 timing prompts per catch (randomized)
- **Timing Indicator**: Moving white bar across horizontal timing zones
- **Three Zones**:
  - **Perfect Zone** (center, 60px, green): Awards perfect hit
  - **Good Zone** (left/right of perfect, 80px each, orange): Awards good hit
  - **Miss Zone** (far left/right, red): Awards miss

### 3. Timing Window
- **Base Duration**: 1500ms for indicator to cross the bar
- **Dexterity Effect**: Higher dexterity slows indicator speed
  - Low dexterity (10): 2175ms (harder)
  - High dexterity (100): 1500ms (easier)
- **Player Input**: Press SPACE or ENTER (or tap/click) when indicator in zone

### 4. Success/Failure Conditions
- **Perfect Catch**: All timing hits are perfect (2x multiplier on fish value)
- **Normal Catch**: Mix of perfect/good/miss hits, but less than 3 misses
- **Fish Escapes**: 3 or more misses causes fish to escape

### 5. Tracking
- **Perfect Hits**: Counted and displayed during reel sequence
- **Misses**: Counted with maximum of 3 before fish escapes
- **Prompt Progress**: "Reel X/Y" displayed during sequence

## Game Flow

1. **Cast Line**: Player drags to aim and power cast
2. **Wait for Bite**: Random delay (2-8s, reduced by stamina)
3. **Bite Occurs**: Visual/audio cue alerts player
4. **Start Reel**: Player presses SPACE to begin reel sequence
5. **Timing Prompts**: Player must hit button when indicator in zones
   - Perfect zone = perfect hit
   - Good zone = good hit (no benefit, just not a miss)
   - Miss zone or no input = miss
6. **Complete Sequence**: 
   - If less than 3 misses: Fish caught (perfect if all hits perfect)
   - If 3+ misses: Fish escapes
7. **Repeat**: Return to casting state

## Requirements Validated

- ✅ **1.9**: Fishing Dock uses Timing/Rhythm mechanics
- ✅ **18.2**: Session-based gameplay with timer
- ✅ **12.2, 12.6, 12.7, 12.9**: Player stats affect performance
  - Stamina: Reduces bite cooldown
  - Strength: Affects fish size/quality
  - Dexterity: Slows timing indicator
  - Luck: Affects rare fish spawn

## Testing

Unit tests verify:
- Bite cooldown calculation with stamina effects
- Reel sequence prompt count (3-8)
- Maximum misses before fish escape (3)
- Timing zone detection (perfect, good, miss)
- Dexterity stat effects on timing window
- Perfect catch determination (all hits perfect)

Run tests: `npm test -- FishingDockScene.test.ts`

## Visual Design

The timing UI uses color-coded zones:
- **Red** (miss zones): Dark red (#8b0000)
- **Orange** (good zones): Orange (#ffa500)
- **Green** (perfect zone): Bright green (#00ff00)
- **White** (indicator): Moving white bar

Feedback text appears after each hit:
- "PERFECT!" in green
- "Good" in orange
- "Miss!" in red

## Player Experience

The reel mechanics create tension and require skill:
1. Player must watch the moving indicator
2. Timing must be precise to hit perfect zone
3. Missing too many times loses the fish
4. Perfect catches reward skill with 2x value
5. Higher dexterity makes timing easier (longer window)
6. More fishing attempts per session with higher stamina

This creates a skill-based mini-game within the fishing experience.
