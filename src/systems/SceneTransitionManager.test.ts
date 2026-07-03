/**
 * Unit tests for SceneTransitionManager
 * 
 * Task 19.3: Implement location-to-mini-game scene transitions
 * 
 * Tests the transition logic including:
 * - Correct location ID mapping from scene keys
 * - Mini-game scene identification
 * - Diminishing returns recording on mini-game entry
 * - Proper data assembly for mini-game init
 * - NPC relationship level lookup from save data
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Phaser before importing SceneTransitionManager
vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Cameras: {
      Scene2D: {
        Events: {
          FADE_OUT_COMPLETE: 'camerafadeoutcomplete',
          FADE_IN_COMPLETE: 'camerafadeincomplete',
        },
      },
    },
  },
}));

import { SceneTransitionManager } from './SceneTransitionManager';
import { DiminishingReturnsTracker } from './DiminishingReturnsTracker';
import { SaveSystem } from './SaveSystem';
import { SCENE_KEYS } from '../utils/constants';
import type { SaveData } from '../types';

// Create a minimal mock of Phaser.Scene for testing
function createMockScene() {
  return {
    cameras: {
      main: {
        fadeOut: vi.fn((_duration: number, _r: number, _g: number, _b: number) => {}),
        fadeIn: vi.fn((_duration: number, _r: number, _g: number, _b: number) => {}),
        once: vi.fn((_event: string, callback: () => void) => {
          // Immediately invoke the callback to simulate instant fade
          callback();
        }),
      },
    },
    scene: {
      start: vi.fn(),
      get: vi.fn(() => true),
    },
  } as any;
}

function createMockSaveData(overrides: Partial<SaveData> = {}): SaveData {
  return {
    version: '1.0.0',
    timestamp: Date.now(),
    playerName: 'TestPlayer',
    genderPreference: 'everyone',
    playTime: 100,
    stats: { strength: 25, intelligence: 30, speed: 20, luck: 15, charisma: 10 },
    inventory: { items: [] },
    npcs: [
      { id: 'bjorn', name: 'Bjorn', type: 'mentor', gender: 'male', age: '50s', personality: 'gruff', location: 'mine', relationshipLevel: 3, relationshipPoints: 500, isRomanceable: false, maxRelationshipCap: 6, giftPreferences: { loved: [], liked: [], neutral: [], disliked: [] }, questsAvailable: [], portraitKey: '', dialogueKey: '' },
      { id: 'rosemary', name: 'Rosemary', type: 'mentor', gender: 'female', age: '60s', personality: 'wise', location: 'garden', relationshipLevel: 2, relationshipPoints: 300, isRomanceable: false, maxRelationshipCap: 6, giftPreferences: { loved: [], liked: [], neutral: [], disliked: [] }, questsAvailable: [], portraitKey: '', dialogueKey: '' },
    ],
    quests: [],
    artifacts: [],
    collections: [],
    seeds: [],
    equippedTools: { mine: 'copper_pickaxe', garden: 'copper_hoe' },
    activeConsumables: [],
    gameFlags: {},
    giftFatigue: {},
    tutorialCompleted: true,
    lastDailyReset: Date.now(),
    relationshipPoints: [],
    romanceMilestones: [],
    partnerId: null,
    dailyGiftCounts: [],
    diminishingReturns: {
      playCountsByLocation: [['mine', 2]],
      lastResetTimestamp: Date.now(),
    },
    ...overrides,
  } as SaveData;
}

describe('SceneTransitionManager', () => {
  let mockScene: any;
  let diminishingReturns: DiminishingReturnsTracker;
  let saveSystem: SaveSystem;
  let manager: SceneTransitionManager;

  beforeEach(() => {
    mockScene = createMockScene();
    diminishingReturns = new DiminishingReturnsTracker();
    saveSystem = new SaveSystem();
    manager = new SceneTransitionManager(mockScene, diminishingReturns, saveSystem);
  });

  describe('isMiniGameScene', () => {
    it('should identify all resource-gathering scenes as mini-game scenes', () => {
      expect(manager.isMiniGameScene(SCENE_KEYS.MINE)).toBe(true);
      expect(manager.isMiniGameScene(SCENE_KEYS.GARDEN)).toBe(true);
      expect(manager.isMiniGameScene(SCENE_KEYS.LIBRARY)).toBe(true);
      expect(manager.isMiniGameScene(SCENE_KEYS.FISHING_DOCK)).toBe(true);
      expect(manager.isMiniGameScene(SCENE_KEYS.FOREST)).toBe(true);
      expect(manager.isMiniGameScene(SCENE_KEYS.STUDIO)).toBe(true);
    });

    it('should NOT identify non-mini-game scenes as mini-game scenes', () => {
      expect(manager.isMiniGameScene(SCENE_KEYS.TOWN_HUB)).toBe(false);
      expect(manager.isMiniGameScene(SCENE_KEYS.PLAYER_HOME)).toBe(false);
      expect(manager.isMiniGameScene(SCENE_KEYS.MUSEUM)).toBe(false);
      expect(manager.isMiniGameScene(SCENE_KEYS.PAUSE)).toBe(false);
      expect(manager.isMiniGameScene(SCENE_KEYS.INVENTORY)).toBe(false);
    });
  });

  describe('getLocationId', () => {
    it('should map scene keys to correct location IDs', () => {
      expect(manager.getLocationId(SCENE_KEYS.MINE)).toBe('mine');
      expect(manager.getLocationId(SCENE_KEYS.GARDEN)).toBe('garden');
      expect(manager.getLocationId(SCENE_KEYS.LIBRARY)).toBe('library');
      expect(manager.getLocationId(SCENE_KEYS.FISHING_DOCK)).toBe('fishing_dock');
      expect(manager.getLocationId(SCENE_KEYS.FOREST)).toBe('forest');
      expect(manager.getLocationId(SCENE_KEYS.STUDIO)).toBe('studio');
    });
  });

  describe('getNpcRelationshipLevel', () => {
    it('should return the correct NPC relationship level from save data', () => {
      const saveData = createMockSaveData();
      
      expect(manager.getNpcRelationshipLevel(saveData, 'mine')).toBe(3);
      expect(manager.getNpcRelationshipLevel(saveData, 'garden')).toBe(2);
    });

    it('should return 0 for unknown locations', () => {
      const saveData = createMockSaveData();
      
      expect(manager.getNpcRelationshipLevel(saveData, 'unknown')).toBe(0);
    });

    it('should return 0 when save data is undefined', () => {
      expect(manager.getNpcRelationshipLevel(undefined, 'mine')).toBe(0);
    });

    it('should return 0 when save data has no NPCs', () => {
      const saveData = createMockSaveData({ npcs: [] });
      
      expect(manager.getNpcRelationshipLevel(saveData, 'mine')).toBe(0);
    });
  });

  describe('transitionToMiniGame', () => {
    it('should record play in DiminishingReturnsTracker', () => {
      const saveData = createMockSaveData();
      const spy = vi.spyOn(diminishingReturns, 'recordPlay');
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      
      expect(spy).toHaveBeenCalledWith('mine');
    });

    it('should pass player stats to the target scene', () => {
      const saveData = createMockSaveData();
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[0]).toBe(SCENE_KEYS.MINE);
      expect(startCall[1].playerStats).toEqual(saveData.stats);
    });

    it('should pass equipped tool ID for the location', () => {
      const saveData = createMockSaveData();
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[1].equippedToolId).toBe('copper_pickaxe');
    });

    it('should pass diminishing returns modifier', () => {
      const saveData = createMockSaveData();
      // Load tracker with existing plays (mine = 2)
      diminishingReturns.importData(saveData.diminishingReturns);
      
      // After recording one more play (total 3), with Bjorn at level 3 (limit = 9)
      // Should still be 100%
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[1].diminishingReturnsModifier).toBe(100);
    });

    it('should pass reduced modifier when play count exceeds normal limit', () => {
      // Set up tracker with high play count (10 plays at mine)
      for (let i = 0; i < 10; i++) {
        diminishingReturns.recordPlay('mine');
      }
      const saveData = createMockSaveData();
      // Bjorn at level 3: normal play limit = 9
      // After 10 existing + 1 recorded by transition = 11 total
      // 11 > 9 (limit) but 11 <= 18 (2×limit), so should be 50%
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[1].diminishingReturnsModifier).toBe(50);
    });

    it('should not allow double transitions', () => {
      const saveData = createMockSaveData();
      
      // Prevent the callback from firing so isTransitioning stays true
      mockScene.cameras.main.once = vi.fn(); // Don't invoke callback
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      manager.transitionToMiniGame(SCENE_KEYS.GARDEN, saveData);
      
      // Only one fadeOut should be called
      expect(mockScene.cameras.main.fadeOut).toHaveBeenCalledTimes(1);
    });

    it('should update diminishing returns state in save data', () => {
      const saveData = createMockSaveData();
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      
      // The save data should have updated diminishing returns
      expect(saveData.diminishingReturns).toBeDefined();
      // Should contain the mine play count
      const mineEntry = saveData.diminishingReturns.playCountsByLocation.find(
        ([id]) => id === 'mine'
      );
      expect(mineEntry).toBeDefined();
    });

    it('should pass location ID in init data', () => {
      const saveData = createMockSaveData();
      
      manager.transitionToMiniGame(SCENE_KEYS.GARDEN, saveData);
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[1].locationId).toBe('garden');
    });

    it('should pass save data reference in init data', () => {
      const saveData = createMockSaveData();
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, saveData);
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[1].saveData).toBe(saveData);
    });
  });

  describe('transitionToScene (non-mini-game)', () => {
    it('should start the target scene with provided data', () => {
      manager.transitionToScene(SCENE_KEYS.PLAYER_HOME, { saveData: {} });
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[0]).toBe(SCENE_KEYS.PLAYER_HOME);
      expect(startCall[1]).toEqual({ saveData: {} });
    });

    it('should NOT record play in DiminishingReturnsTracker', () => {
      const spy = vi.spyOn(diminishingReturns, 'recordPlay');
      
      manager.transitionToScene(SCENE_KEYS.PLAYER_HOME, {});
      
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('handleReturnToHub', () => {
    it('should save game state via SaveSystem', async () => {
      const saveData = createMockSaveData();
      const saveSpy = vi.spyOn(saveSystem, 'save').mockResolvedValue(undefined);
      
      await manager.handleReturnToHub(
        { locationId: 'mine', score: 1000, rewards: [], sessionDuration: 60 },
        saveData
      );
      
      expect(saveSpy).toHaveBeenCalledWith(saveData);
    });

    it('should transition to TownHubScene with save data', async () => {
      const saveData = createMockSaveData();
      vi.spyOn(saveSystem, 'save').mockResolvedValue(undefined);
      
      await manager.handleReturnToHub(
        { locationId: 'mine', score: 1000, rewards: [], sessionDuration: 60 },
        saveData
      );
      
      const startCall = mockScene.scene.start.mock.calls[0];
      expect(startCall[0]).toBe(SCENE_KEYS.TOWN_HUB);
      expect(startCall[1]).toEqual({ saveData });
    });

    it('should still transition even if save fails', async () => {
      const saveData = createMockSaveData();
      vi.spyOn(saveSystem, 'save').mockRejectedValue(new Error('Save failed'));
      
      await manager.handleReturnToHub(
        { locationId: 'mine', score: 1000, rewards: [], sessionDuration: 60 },
        saveData
      );
      
      // Should still transition despite save failure
      expect(mockScene.scene.start).toHaveBeenCalled();
    });
  });

  describe('fadeIn (static)', () => {
    it('should call fadeIn on the scene camera', () => {
      const scene = createMockScene();
      
      SceneTransitionManager.fadeIn(scene);
      
      expect(scene.cameras.main.fadeIn).toHaveBeenCalledWith(400, 0, 0, 0);
    });
  });

  describe('getIsTransitioning', () => {
    it('should return false initially', () => {
      expect(manager.getIsTransitioning()).toBe(false);
    });

    it('should return true during a transition that has not completed', () => {
      // Don't auto-invoke the callback
      mockScene.cameras.main.once = vi.fn();
      
      manager.transitionToMiniGame(SCENE_KEYS.MINE, createMockSaveData());
      
      expect(manager.getIsTransitioning()).toBe(true);
    });

    it('should return false after transition completes', () => {
      manager.transitionToMiniGame(SCENE_KEYS.MINE, createMockSaveData());
      
      // The mock once callback fires immediately, so transition should be complete
      expect(manager.getIsTransitioning()).toBe(false);
    });
  });
});
