/**
 * Tests for ColorblindMode accessibility system
 * Task: 26.4
 * 
 * Validates:
 * - Toggle between modes works correctly
 * - All palettes provide the correct number of entries
 * - Each mode produces distinct colors from 'off' mode
 * - Palettes for different modes are self-consistent (no duplicate hex values within a palette)
 * - Mine ore, forest resource, and studio color palettes are available for all modes
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  ColorblindMode,
  ColorblindModeType,
  MINE_DIRT_PALETTES,
  MINE_ORE_PALETTES,
  FOREST_PALETTES,
  STUDIO_PALETTES,
} from './ColorblindMode';

describe('ColorblindMode', () => {
  beforeEach(() => {
    ColorblindMode.resetInstance();
  });

  describe('singleton management', () => {
    it('should return the same instance on multiple calls', () => {
      const instance1 = ColorblindMode.getInstance();
      const instance2 = ColorblindMode.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should create a new instance after reset', () => {
      const instance1 = ColorblindMode.getInstance();
      instance1.setMode('deuteranopia');
      ColorblindMode.resetInstance();
      const instance2 = ColorblindMode.getInstance();
      expect(instance2.getMode()).toBe('off');
    });
  });

  describe('mode setting and getting', () => {
    it('should default to off', () => {
      const cbm = ColorblindMode.getInstance();
      expect(cbm.getMode()).toBe('off');
    });

    it('should set and get deuteranopia mode', () => {
      const cbm = ColorblindMode.getInstance();
      cbm.setMode('deuteranopia');
      expect(cbm.getMode()).toBe('deuteranopia');
    });

    it('should set and get protanopia mode', () => {
      const cbm = ColorblindMode.getInstance();
      cbm.setMode('protanopia');
      expect(cbm.getMode()).toBe('protanopia');
    });

    it('should set and get tritanopia mode', () => {
      const cbm = ColorblindMode.getInstance();
      cbm.setMode('tritanopia');
      expect(cbm.getMode()).toBe('tritanopia');
    });

    it('should report isEnabled correctly', () => {
      const cbm = ColorblindMode.getInstance();
      expect(cbm.isEnabled()).toBe(false);

      cbm.setMode('deuteranopia');
      expect(cbm.isEnabled()).toBe(true);

      cbm.setMode('off');
      expect(cbm.isEnabled()).toBe(false);
    });
  });

  describe('available modes', () => {
    it('should return all 4 mode options', () => {
      const modes = ColorblindMode.getAvailableModes();
      expect(modes).toHaveLength(4);
      expect(modes.map(m => m.value)).toEqual(['off', 'deuteranopia', 'protanopia', 'tritanopia']);
    });

    it('should have labels and descriptions for all modes', () => {
      const modes = ColorblindMode.getAvailableModes();
      for (const mode of modes) {
        expect(mode.label).toBeTruthy();
        expect(mode.description).toBeTruthy();
      }
    });
  });

  describe('mine dirt palettes', () => {
    const modes: ColorblindModeType[] = ['off', 'deuteranopia', 'protanopia', 'tritanopia'];

    it('should have 6 dirt types for all modes', () => {
      const cbm = ColorblindMode.getInstance();
      for (const mode of modes) {
        cbm.setMode(mode);
        expect(cbm.getMineDirtPalette()).toHaveLength(6);
      }
    });

    it('should have unique hex values within each palette', () => {
      for (const mode of modes) {
        const palette = MINE_DIRT_PALETTES[mode];
        const hexValues = palette.map(p => p.hex);
        const uniqueHexValues = new Set(hexValues);
        expect(uniqueHexValues.size).toBe(hexValues.length);
      }
    });

    it('colorblind palettes should differ from standard palette', () => {
      const standard = MINE_DIRT_PALETTES['off'];
      for (const mode of ['deuteranopia', 'protanopia', 'tritanopia'] as ColorblindModeType[]) {
        const cbPalette = MINE_DIRT_PALETTES[mode];
        // At least some colors should be different
        const differentCount = cbPalette.filter(
          (entry, i) => entry.hex !== standard[i].hex
        ).length;
        expect(differentCount).toBeGreaterThan(0);
      }
    });
  });

  describe('mine ore palettes', () => {
    const modes: ColorblindModeType[] = ['off', 'deuteranopia', 'protanopia', 'tritanopia'];

    it('should have 3 ore tier entries for all modes', () => {
      const cbm = ColorblindMode.getInstance();
      for (const mode of modes) {
        cbm.setMode(mode);
        expect(cbm.getMineOrePalette()).toHaveLength(3);
      }
    });

    it('each ore tier should have common and rare entries', () => {
      for (const mode of modes) {
        const palette = MINE_ORE_PALETTES[mode];
        for (const tier of palette) {
          expect(tier.common).toBeDefined();
          expect(tier.common.name).toBeTruthy();
          expect(typeof tier.common.hex).toBe('number');
          expect(tier.rare).toBeDefined();
          expect(tier.rare.name).toBeTruthy();
          expect(typeof tier.rare.hex).toBe('number');
        }
      }
    });

    it('common and rare ores should have different colors within each tier', () => {
      for (const mode of modes) {
        const palette = MINE_ORE_PALETTES[mode];
        for (const tier of palette) {
          expect(tier.common.hex).not.toBe(tier.rare.hex);
        }
      }
    });
  });

  describe('forest palettes (memory card colors)', () => {
    const modes: ColorblindModeType[] = ['off', 'deuteranopia', 'protanopia', 'tritanopia'];

    it('should have 8 resource entries for all modes', () => {
      const cbm = ColorblindMode.getInstance();
      for (const mode of modes) {
        cbm.setMode(mode);
        expect(cbm.getForestPalette()).toHaveLength(8);
      }
    });

    it('should have unique hex values within each palette', () => {
      for (const mode of modes) {
        const palette = FOREST_PALETTES[mode];
        const hexValues = palette.map(p => p.hex);
        const uniqueHexValues = new Set(hexValues);
        expect(uniqueHexValues.size).toBe(hexValues.length);
      }
    });

    it('colorblind palettes should differ from standard palette', () => {
      const standard = FOREST_PALETTES['off'];
      for (const mode of ['deuteranopia', 'protanopia', 'tritanopia'] as ColorblindModeType[]) {
        const cbPalette = FOREST_PALETTES[mode];
        const differentCount = cbPalette.filter(
          (entry, i) => entry.hex !== standard[i].hex
        ).length;
        expect(differentCount).toBeGreaterThan(0);
      }
    });

    it('getForestColorByIndex returns correct color', () => {
      const cbm = ColorblindMode.getInstance();
      cbm.setMode('deuteranopia');
      const palette = FOREST_PALETTES['deuteranopia'];
      expect(cbm.getForestColorByIndex(0)).toBe(palette[0].hex);
      expect(cbm.getForestColorByIndex(7)).toBe(palette[7].hex);
    });

    it('getForestColorByIndex returns undefined for out-of-range index', () => {
      const cbm = ColorblindMode.getInstance();
      expect(cbm.getForestColorByIndex(-1)).toBeUndefined();
      expect(cbm.getForestColorByIndex(99)).toBeUndefined();
    });
  });

  describe('studio palettes (pattern puzzle colors)', () => {
    const modes: ColorblindModeType[] = ['off', 'deuteranopia', 'protanopia', 'tritanopia'];

    it('should have 6 color entries for all modes', () => {
      const cbm = ColorblindMode.getInstance();
      for (const mode of modes) {
        cbm.setMode(mode);
        expect(cbm.getStudioPalette()).toHaveLength(6);
      }
    });

    it('should have unique hex values within each palette', () => {
      for (const mode of modes) {
        const palette = STUDIO_PALETTES[mode];
        const hexValues = palette.map(p => p.hex);
        const uniqueHexValues = new Set(hexValues);
        expect(uniqueHexValues.size).toBe(hexValues.length);
      }
    });

    it('colorblind palettes should differ from standard palette', () => {
      const standard = STUDIO_PALETTES['off'];
      for (const mode of ['deuteranopia', 'protanopia', 'tritanopia'] as ColorblindModeType[]) {
        const cbPalette = STUDIO_PALETTES[mode];
        const differentCount = cbPalette.filter(
          (entry, i) => entry.hex !== standard[i].hex
        ).length;
        expect(differentCount).toBeGreaterThan(0);
      }
    });

    it('should preserve color names across modes', () => {
      const standardNames = STUDIO_PALETTES['off'].map(c => c.name);
      for (const mode of ['deuteranopia', 'protanopia', 'tritanopia'] as ColorblindModeType[]) {
        const cbNames = STUDIO_PALETTES[mode].map(c => c.name);
        expect(cbNames).toEqual(standardNames);
      }
    });

    it('getStudioColorByName returns correct hex', () => {
      const cbm = ColorblindMode.getInstance();
      cbm.setMode('deuteranopia');
      expect(cbm.getStudioColorByName('red')).toBe(0xd55e00);
      expect(cbm.getStudioColorByName('blue')).toBe(0x0072b2);
    });

    it('getStudioColorByName returns undefined for unknown name', () => {
      const cbm = ColorblindMode.getInstance();
      expect(cbm.getStudioColorByName('nonexistent')).toBeUndefined();
    });
  });

  describe('palette consistency across mini-games', () => {
    it('all palettes have valid hex values (0x000000 to 0xFFFFFF)', () => {
      const modes: ColorblindModeType[] = ['off', 'deuteranopia', 'protanopia', 'tritanopia'];
      
      for (const mode of modes) {
        // Mine dirt
        for (const entry of MINE_DIRT_PALETTES[mode]) {
          expect(entry.hex).toBeGreaterThanOrEqual(0x000000);
          expect(entry.hex).toBeLessThanOrEqual(0xffffff);
        }
        // Mine ore
        for (const tier of MINE_ORE_PALETTES[mode]) {
          expect(tier.common.hex).toBeGreaterThanOrEqual(0x000000);
          expect(tier.common.hex).toBeLessThanOrEqual(0xffffff);
          expect(tier.rare.hex).toBeGreaterThanOrEqual(0x000000);
          expect(tier.rare.hex).toBeLessThanOrEqual(0xffffff);
        }
        // Forest
        for (const entry of FOREST_PALETTES[mode]) {
          expect(entry.hex).toBeGreaterThanOrEqual(0x000000);
          expect(entry.hex).toBeLessThanOrEqual(0xffffff);
        }
        // Studio
        for (const entry of STUDIO_PALETTES[mode]) {
          expect(entry.hex).toBeGreaterThanOrEqual(0x000000);
          expect(entry.hex).toBeLessThanOrEqual(0xffffff);
        }
      }
    });
  });
});
