# Managers Directory

This directory contains manager classes that coordinate between systems and provide utilities.

## Manager Classes

### AssetManager
Manages game asset loading and caching:
- Asset preloading coordination
- Asset path resolution
- Loading progress tracking
- Asset unloading for memory management

### AudioManager
Handles audio playback:
- Background music management
- Sound effect playback
- Volume control
- Audio muting/unmuting
- Mobile audio context handling

### InputManager
Coordinates input handling:
- Touch input normalization
- Gesture detection (tap, swipe, pinch)
- Input mode switching (touch/mouse/keyboard)
- Virtual button management

### SceneTransitionManager
Manages scene transitions:
- Transition effects (fade, slide, etc.)
- Scene data passing
- Loading screen coordination
- Scene cleanup

### UIManager
Coordinates UI elements across scenes:
- UI component creation helpers
- Consistent styling
- Toast notifications
- Modal dialogs
- Responsive layout utilities

### GameStateManager
Coordinates overall game state:
- Game session management
- Global game flags
- Tutorial state tracking
- Achievement/milestone tracking
- Debug mode utilities

## Manager vs System

**Systems** handle core game logic and state (NPCs, quests, inventory, etc.)
**Managers** provide utilities and coordinate between systems and scenes

Managers typically don't store game state data themselves but facilitate operations across systems.
