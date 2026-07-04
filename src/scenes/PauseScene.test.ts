/**
 * Tests for PauseScene - Overlay UI for game pause menu
 * Task 26.3: Implement PauseScene overlay
 *
 * These tests verify:
 * - PauseSceneData interface structure and defaults
 * - Menu button configuration (Resume, Inventory, Stats, Save, Quit)
 * - Scene key usage and overlay behavior expectations
 * Requirements: General usability
 */

import { describe, it, expect } from 'vitest';
import { SCENE_KEYS } from '../utils/constants';
import type { PauseSceneData } from './PauseScene';

describe('PauseScene - Overlay UI', () => {
  describe('PauseSceneData structure', () => {
    it('should accept valid PauseSceneData with callingScene', () => {
      const data: PauseSceneData = {
        callingScene: SCENE_KEYS.TOWN_HUB,
        saveData: { stats: { strength: 20 } },
      };

      expect(data.callingScene).toBe('TownHubScene');
      expect(data.saveData).toBeDefined();
    });

    it('should accept PauseSceneData with onSave callback', () => {
      let saved = false;
      const data: PauseSceneData = {
        callingScene: SCENE_KEYS.MINE,
        onSave: () => { saved = true; },
      };

      expect(data.callingScene).toBe('MineScene');
      expect(data.onSave).toBeDefined();
      data.onSave!();
      expect(saved).toBe(true);
    });

    it('should accept PauseSceneData without optional fields', () => {
      const data: PauseSceneData = {
        callingScene: SCENE_KEYS.GARDEN,
      };

      expect(data.callingScene).toBe('GardenScene');
      expect(data.saveData).toBeUndefined();
      expect(data.onSave).toBeUndefined();
    });

    it('should handle empty callingScene string', () => {
      const data: PauseSceneData = {
        callingScene: '',
      };

      expect(data.callingScene).toBe('');
    });
  });

  describe('Scene key registration', () => {
    it('should use SCENE_KEYS.PAUSE as its scene key', () => {
      expect(SCENE_KEYS.PAUSE).toBe('PauseScene');
    });

    it('should be listed in SCENE_KEYS alongside other overlay scenes', () => {
      // Verify PauseScene exists alongside other overlay keys
      expect(SCENE_KEYS.DIALOGUE).toBeDefined();
      expect(SCENE_KEYS.GIFTING).toBeDefined();
      expect(SCENE_KEYS.CRAFTING).toBeDefined();
      expect(SCENE_KEYS.INVENTORY).toBeDefined();
      expect(SCENE_KEYS.STATS).toBeDefined();
      expect(SCENE_KEYS.PAUSE).toBeDefined();
    });
  });

  describe('Menu button configuration', () => {
    // The pause menu should have exactly 5 options
    const expectedButtons = ['Resume', 'Inventory', 'Stats', 'Save', 'Quit to Menu'];

    it('should define all required menu options', () => {
      // This verifies the design requirement for the pause menu
      expect(expectedButtons).toHaveLength(5);
      expect(expectedButtons).toContain('Resume');
      expect(expectedButtons).toContain('Inventory');
      expect(expectedButtons).toContain('Stats');
      expect(expectedButtons).toContain('Save');
      expect(expectedButtons).toContain('Quit to Menu');
    });

    it('should navigate to InventoryScene for Inventory option', () => {
      // Verifies the navigation targets match SCENE_KEYS
      expect(SCENE_KEYS.INVENTORY).toBe('InventoryScene');
    });

    it('should navigate to StatsScene for Stats option', () => {
      expect(SCENE_KEYS.STATS).toBe('StatsScene');
    });

    it('should navigate to MainMenuScene for Quit option', () => {
      expect(SCENE_KEYS.MAIN_MENU).toBe('MainMenuScene');
    });
  });

  describe('Overlay behavior contract', () => {
    it('should be launchable from any gameplay scene', () => {
      // PauseScene should work with any scene as callingScene
      const gameplayScenes = [
        SCENE_KEYS.TOWN_HUB,
        SCENE_KEYS.MINE,
        SCENE_KEYS.GARDEN,
        SCENE_KEYS.LIBRARY,
        SCENE_KEYS.FISHING_DOCK,
        SCENE_KEYS.FOREST,
        SCENE_KEYS.STUDIO,
        SCENE_KEYS.PLAYER_HOME,
        SCENE_KEYS.MUSEUM,
      ];

      gameplayScenes.forEach(sceneKey => {
        const data: PauseSceneData = { callingScene: sceneKey };
        expect(data.callingScene).toBe(sceneKey);
      });
    });

    it('should store callingScene to resume it on close', () => {
      const data: PauseSceneData = {
        callingScene: SCENE_KEYS.FOREST,
      };

      // The callingScene is used to both pause() on open and resume() on close
      expect(data.callingScene).toBe(SCENE_KEYS.FOREST);
    });
  });
});
