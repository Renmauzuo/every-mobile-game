# Utils Directory

This directory contains utility functions and helper classes used throughout the game.

## Utility Modules

### constants.ts
Game-wide constants:
- Scene keys
- Asset keys
- Animation keys
- Color palettes
- Z-index layers
- Default values

### mathUtils.ts
Mathematical helper functions:
- Random number generation with seeding
- Interpolation (lerp, easing functions)
- Clamping and rounding
- Percentage calculations
- Distance and angle calculations

### formatUtils.ts
Data formatting utilities:
- Number formatting (1000 → 1k)
- Time formatting (seconds → HH:MM:SS)
- Date formatting
- Text truncation
- Pluralization helpers

### validationUtils.ts
Input validation:
- Stat range validation (0-100)
- Resource quantity validation
- Save data validation
- Configuration validation

### colorUtils.ts
Color manipulation:
- Hex to RGB conversion
- Color interpolation
- Color brightness adjustment
- Palette generation

### debugUtils.ts
Development helpers:
- Debug logging with categories
- Performance profiling
- State inspection
- Test data generation

### storageUtils.ts
LocalStorage helpers:
- Safe get/set with error handling
- JSON serialization/deserialization
- Storage quota checking
- Data compression (if needed)

## Utility Function Patterns

Utility functions should be:
- Pure functions when possible (no side effects)
- Well-documented with JSDoc comments
- Type-safe with proper TypeScript types
- Tested with unit tests (when implementing testing)

Example:
```typescript
/**
 * Clamps a number between min and max values
 * @param value - The number to clamp
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns The clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
```
