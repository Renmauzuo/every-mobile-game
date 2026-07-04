/**
 * ColorblindMode - Accessibility system for colorblind-friendly palettes
 * 
 * Provides alternative color palettes for mini-game visuals when enabled.
 * Supports three common types of color vision deficiency:
 * - Deuteranopia (red-green, most common)
 * - Protanopia (red-green)
 * - Tritanopia (blue-yellow)
 * 
 * The system uses a universal palette optimized for all types by default,
 * following Wong (2011) colorblind-safe palette principles.
 * 
 * Requirements: Accessibility best practices
 * Task: 26.4
 */

/**
 * Colorblind mode options
 * - 'off': Standard colors (default)
 * - 'deuteranopia': Optimized for red-green color blindness (most common)
 * - 'protanopia': Optimized for red-green color blindness (red-weak)
 * - 'tritanopia': Optimized for blue-yellow color blindness
 */
export type ColorblindModeType = 'off' | 'deuteranopia' | 'protanopia' | 'tritanopia';

/**
 * A named color with its hex value for use in mini-games
 */
export interface ColorEntry {
  name: string;
  hex: number;
}

/**
 * Palette definitions for each mini-game context
 */
export interface MiniGamePalette {
  mine: {
    dirt: ColorEntry[];
    ore: { common: ColorEntry; rare: ColorEntry }[];
  };
  forest: ColorEntry[];
  studio: ColorEntry[];
}

// ============================================================================
// Standard (default) palettes - these are what the mini-games use normally
// ============================================================================

const STANDARD_MINE_DIRT: ColorEntry[] = [
  { name: 'Dirt', hex: 0x8b4513 },
  { name: 'Stone', hex: 0x696969 },
  { name: 'Coal', hex: 0x2f2f2f },
  { name: 'Clay', hex: 0xd2b48c },
  { name: 'Red Clay', hex: 0xa0522d },
  { name: 'Obsidian', hex: 0x1c1c1c },
];

const STANDARD_MINE_ORE = [
  { common: { name: 'Copper', hex: 0xb87333 }, rare: { name: 'Silver', hex: 0xc0c0c0 } },
  { common: { name: 'Iron', hex: 0x708090 }, rare: { name: 'Gold', hex: 0xffd700 } },
  { common: { name: 'Adamantium', hex: 0x5a6c7d }, rare: { name: 'Orichalcum', hex: 0xdaa520 } },
];

const STANDARD_FOREST: ColorEntry[] = [
  { name: 'Brown Mushroom', hex: 0x8b4513 },
  { name: 'Red Mushroom', hex: 0xff4444 },
  { name: 'Blueberry', hex: 0x4169e1 },
  { name: 'Raspberry', hex: 0xdc143c },
  { name: 'Green Herb', hex: 0x228b22 },
  { name: 'Purple Herb', hex: 0x9370db },
  { name: 'Truffle', hex: 0x654321 },
  { name: 'Golden Berry', hex: 0xffd700 },
];

const STANDARD_STUDIO: ColorEntry[] = [
  { name: 'red', hex: 0xff0000 },
  { name: 'blue', hex: 0x0000ff },
  { name: 'green', hex: 0x00ff00 },
  { name: 'yellow', hex: 0xffff00 },
  { name: 'purple', hex: 0x9900ff },
  { name: 'orange', hex: 0xff6600 },
];

// ============================================================================
// Colorblind-friendly palettes
// Based on Wong (2011) and Okabe & Ito color universal design principles.
// Uses high-contrast, perceptually distinct colors that are distinguishable
// across all common forms of color vision deficiency.
// ============================================================================

/**
 * Deuteranopia palette: avoids red-green confusion.
 * Uses blue, orange, yellow, and distinct values of brightness.
 */
const DEUTERANOPIA_MINE_DIRT: ColorEntry[] = [
  { name: 'Dirt', hex: 0xcc6600 },    // Orange-brown
  { name: 'Stone', hex: 0x555555 },    // Medium gray
  { name: 'Coal', hex: 0x222222 },     // Dark
  { name: 'Clay', hex: 0xddbb77 },    // Tan/wheat
  { name: 'Red Clay', hex: 0x884400 }, // Dark orange
  { name: 'Obsidian', hex: 0x111111 }, // Near-black
];

const DEUTERANOPIA_MINE_ORE = [
  { common: { name: 'Copper', hex: 0xe69f00 }, rare: { name: 'Silver', hex: 0xcccccc } },
  { common: { name: 'Iron', hex: 0x56b4e9 }, rare: { name: 'Gold', hex: 0xf0e442 } },
  { common: { name: 'Adamantium', hex: 0x0072b2 }, rare: { name: 'Orichalcum', hex: 0xd55e00 } },
];

const DEUTERANOPIA_FOREST: ColorEntry[] = [
  { name: 'Brown Mushroom', hex: 0xcc6600 },   // Orange-brown
  { name: 'Red Mushroom', hex: 0xd55e00 },     // Vermillion (distinct from green)
  { name: 'Blueberry', hex: 0x0072b2 },        // Blue
  { name: 'Raspberry', hex: 0xe69f00 },         // Orange
  { name: 'Green Herb', hex: 0x56b4e9 },       // Sky blue (replaces green)
  { name: 'Purple Herb', hex: 0x9966cc },      // Blue-purple
  { name: 'Truffle', hex: 0x664400 },          // Dark brown
  { name: 'Golden Berry', hex: 0xf0e442 },     // Yellow
];

const DEUTERANOPIA_STUDIO: ColorEntry[] = [
  { name: 'red', hex: 0xd55e00 },      // Vermillion (replaces red)
  { name: 'blue', hex: 0x0072b2 },     // Blue
  { name: 'green', hex: 0x56b4e9 },    // Sky blue (replaces green)
  { name: 'yellow', hex: 0xf0e442 },   // Yellow
  { name: 'purple', hex: 0xcc79a7 },   // Reddish purple
  { name: 'orange', hex: 0xe69f00 },   // Orange
];

/**
 * Protanopia palette: similar to deuteranopia but adjusted for red-weak vision.
 * Avoids reds entirely, uses more blues and yellows.
 */
const PROTANOPIA_MINE_DIRT: ColorEntry[] = [
  { name: 'Dirt', hex: 0xbb7700 },    // Warm brown
  { name: 'Stone', hex: 0x666666 },    // Gray
  { name: 'Coal', hex: 0x1a1a1a },     // Very dark
  { name: 'Clay', hex: 0xddcc88 },    // Light tan
  { name: 'Red Clay', hex: 0x996600 }, // Dark amber
  { name: 'Obsidian', hex: 0x0a0a0a }, // Near-black
];

const PROTANOPIA_MINE_ORE = [
  { common: { name: 'Copper', hex: 0xddaa00 }, rare: { name: 'Silver', hex: 0xbbbbbb } },
  { common: { name: 'Iron', hex: 0x4488cc }, rare: { name: 'Gold', hex: 0xeedd00 } },
  { common: { name: 'Adamantium', hex: 0x005599 }, rare: { name: 'Orichalcum', hex: 0xcc7700 } },
];

const PROTANOPIA_FOREST: ColorEntry[] = [
  { name: 'Brown Mushroom', hex: 0xbb7700 },   // Amber
  { name: 'Red Mushroom', hex: 0xcc7700 },     // Dark orange (replaces red)
  { name: 'Blueberry', hex: 0x005599 },        // Deep blue
  { name: 'Raspberry', hex: 0xddaa00 },         // Amber-yellow
  { name: 'Green Herb', hex: 0x4488cc },       // Steel blue (replaces green)
  { name: 'Purple Herb', hex: 0x7744aa },      // Blue-violet
  { name: 'Truffle', hex: 0x553300 },          // Dark brown
  { name: 'Golden Berry', hex: 0xeedd00 },     // Bright yellow
];

const PROTANOPIA_STUDIO: ColorEntry[] = [
  { name: 'red', hex: 0xcc7700 },      // Dark orange (replaces red)
  { name: 'blue', hex: 0x005599 },     // Deep blue
  { name: 'green', hex: 0x4488cc },    // Steel blue (replaces green)
  { name: 'yellow', hex: 0xeedd00 },   // Bright yellow
  { name: 'purple', hex: 0xbb66dd },   // Lilac
  { name: 'orange', hex: 0xddaa00 },   // Amber
];

/**
 * Tritanopia palette: avoids blue-yellow confusion.
 * Uses reds, magentas, and distinct brightnesses.
 */
const TRITANOPIA_MINE_DIRT: ColorEntry[] = [
  { name: 'Dirt', hex: 0x994400 },    // Rust brown
  { name: 'Stone', hex: 0x777777 },    // Gray
  { name: 'Coal', hex: 0x222222 },     // Dark
  { name: 'Clay', hex: 0xddaa88 },    // Salmon tan
  { name: 'Red Clay', hex: 0xbb3300 }, // Brick red
  { name: 'Obsidian', hex: 0x0f0f0f }, // Near-black
];

const TRITANOPIA_MINE_ORE = [
  { common: { name: 'Copper', hex: 0xcc4400 }, rare: { name: 'Silver', hex: 0xaaaaaa } },
  { common: { name: 'Iron', hex: 0x882255 }, rare: { name: 'Gold', hex: 0xff6688 } },
  { common: { name: 'Adamantium', hex: 0x661133 }, rare: { name: 'Orichalcum', hex: 0xee4411 } },
];

const TRITANOPIA_FOREST: ColorEntry[] = [
  { name: 'Brown Mushroom', hex: 0x994400 },   // Rust
  { name: 'Red Mushroom', hex: 0xee2200 },     // Vivid red
  { name: 'Blueberry', hex: 0x882255 },        // Magenta (replaces blue)
  { name: 'Raspberry', hex: 0xcc0044 },         // Crimson
  { name: 'Green Herb', hex: 0x44aa77 },       // Teal (replaces pure green)
  { name: 'Purple Herb', hex: 0xdd3377 },      // Pink-magenta
  { name: 'Truffle', hex: 0x553311 },          // Dark brown
  { name: 'Golden Berry', hex: 0xff6688 },     // Warm pink (replaces yellow)
];

const TRITANOPIA_STUDIO: ColorEntry[] = [
  { name: 'red', hex: 0xee2200 },      // Vivid red
  { name: 'blue', hex: 0x882255 },     // Magenta (replaces blue)
  { name: 'green', hex: 0x44aa77 },    // Teal
  { name: 'yellow', hex: 0xff6688 },   // Warm pink (replaces yellow)
  { name: 'purple', hex: 0xdd3377 },   // Deep pink
  { name: 'orange', hex: 0xcc4400 },   // Burnt orange
];

// ============================================================================
// Palette lookup maps
// ============================================================================

const MINE_DIRT_PALETTES: Record<ColorblindModeType, ColorEntry[]> = {
  off: STANDARD_MINE_DIRT,
  deuteranopia: DEUTERANOPIA_MINE_DIRT,
  protanopia: PROTANOPIA_MINE_DIRT,
  tritanopia: TRITANOPIA_MINE_DIRT,
};

const MINE_ORE_PALETTES: Record<ColorblindModeType, { common: ColorEntry; rare: ColorEntry }[]> = {
  off: STANDARD_MINE_ORE,
  deuteranopia: DEUTERANOPIA_MINE_ORE,
  protanopia: PROTANOPIA_MINE_ORE,
  tritanopia: TRITANOPIA_MINE_ORE,
};

const FOREST_PALETTES: Record<ColorblindModeType, ColorEntry[]> = {
  off: STANDARD_FOREST,
  deuteranopia: DEUTERANOPIA_FOREST,
  protanopia: PROTANOPIA_FOREST,
  tritanopia: TRITANOPIA_FOREST,
};

const STUDIO_PALETTES: Record<ColorblindModeType, ColorEntry[]> = {
  off: STANDARD_STUDIO,
  deuteranopia: DEUTERANOPIA_STUDIO,
  protanopia: PROTANOPIA_STUDIO,
  tritanopia: TRITANOPIA_STUDIO,
};

// ============================================================================
// ColorblindMode class
// ============================================================================

/**
 * Manages colorblind mode state and provides palette access for mini-games.
 * 
 * Usage:
 *   const cbm = ColorblindMode.getInstance();
 *   cbm.setMode('deuteranopia');
 *   const palette = cbm.getForestPalette();
 */
export class ColorblindMode {
  private static instance: ColorblindMode | null = null;
  private mode: ColorblindModeType = 'off';

  private constructor() {}

  /**
   * Get the singleton instance of ColorblindMode
   */
  static getInstance(): ColorblindMode {
    if (!ColorblindMode.instance) {
      ColorblindMode.instance = new ColorblindMode();
    }
    return ColorblindMode.instance;
  }

  /**
   * Reset the singleton (for testing purposes)
   */
  static resetInstance(): void {
    ColorblindMode.instance = null;
  }

  /**
   * Set the current colorblind mode
   */
  setMode(mode: ColorblindModeType): void {
    this.mode = mode;
  }

  /**
   * Get the current colorblind mode
   */
  getMode(): ColorblindModeType {
    return this.mode;
  }

  /**
   * Check if colorblind mode is enabled (any mode other than 'off')
   */
  isEnabled(): boolean {
    return this.mode !== 'off';
  }

  /**
   * Get the mine dirt palette for the current mode
   */
  getMineDirtPalette(): ColorEntry[] {
    return MINE_DIRT_PALETTES[this.mode];
  }

  /**
   * Get the mine ore palette for the current mode
   */
  getMineOrePalette(): { common: ColorEntry; rare: ColorEntry }[] {
    return MINE_ORE_PALETTES[this.mode];
  }

  /**
   * Get the forest resource palette for the current mode
   */
  getForestPalette(): ColorEntry[] {
    return FOREST_PALETTES[this.mode];
  }

  /**
   * Get the studio color palette for the current mode
   */
  getStudioPalette(): ColorEntry[] {
    return STUDIO_PALETTES[this.mode];
  }

  /**
   * Get all available colorblind mode options (for settings UI)
   */
  static getAvailableModes(): { value: ColorblindModeType; label: string; description: string }[] {
    return [
      { value: 'off', label: 'Off', description: 'Standard colors' },
      { value: 'deuteranopia', label: 'Deuteranopia', description: 'Red-green (most common)' },
      { value: 'protanopia', label: 'Protanopia', description: 'Red-green (red-weak)' },
      { value: 'tritanopia', label: 'Tritanopia', description: 'Blue-yellow' },
    ];
  }

  /**
   * Get a specific color by name from the studio palette.
   * Useful for scenes that reference colors by name.
   */
  getStudioColorByName(name: string): number | undefined {
    const palette = STUDIO_PALETTES[this.mode];
    const entry = palette.find(c => c.name === name);
    return entry?.hex;
  }

  /**
   * Get a specific color by index from the forest palette.
   * Useful for memory card resource lookups.
   */
  getForestColorByIndex(index: number): number | undefined {
    const palette = FOREST_PALETTES[this.mode];
    if (index >= 0 && index < palette.length) {
      return palette[index]?.hex;
    }
    return undefined;
  }
}

// Export palette constants for direct access in tests
export {
  STANDARD_MINE_DIRT,
  STANDARD_MINE_ORE,
  STANDARD_FOREST,
  STANDARD_STUDIO,
  MINE_DIRT_PALETTES,
  MINE_ORE_PALETTES,
  FOREST_PALETTES,
  STUDIO_PALETTES,
};
