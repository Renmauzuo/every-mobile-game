/**
 * Unit tests for LocationUnlockSystem
 * 
 * Tests location unlock progression logic:
 * - Mine always unlocked
 * - Garden unlocks after tutorial_tool_trouble quest
 * - Library/Fishing Dock unlock after tutorial_getting_started
 * - Forest/Studio unlock after tutorial chain completion
 * - Locked locations show correct requirement descriptions
 */

import { describe, it, expect } from 'vitest';
import { LocationUnlockSystem } from './LocationUnlockSystem';
import type { SaveData } from '../types';

function createBaseSaveData(overrides: Partial<SaveData> = {}): SaveData {
  return {
    version: '1.0.0',
    timestamp: Date.now(),
    playerName: 'TestPlayer',
    genderPreference: 'everyone',
    playTime: 0,
    stats: { strength: 10, intelligence: 10, speed: 10, luck: 10, charisma: 10 },
    inventory: { items: [] },
    npcs: [],
    quests: [],
    artifacts: [],
    collections: [],
    seeds: [],
    equippedTools: {},
    activeConsumables: [],
    gameFlags: {},
    giftFatigue: {},
    tutorialCompleted: false,
    lastDailyReset: Date.now(),
    relationshipPoints: [],
    romanceMilestones: [],
    partnerId: null,
    dailyGiftCounts: [],
    unlockedLocations: ['mine'],
    diminishingReturns: {
      playCountsByLocation: [],
      lastResetTimestamp: Date.now(),
    },
    ...overrides,
  };
}

describe('LocationUnlockSystem', () => {
  describe('getUnlockedLocationIds', () => {
    it('returns only mine when no save data exists', () => {
      const result = LocationUnlockSystem.getUnlockedLocationIds(undefined);
      expect(result).toEqual(['mine']);
    });

    it('returns only mine for a brand new save', () => {
      const saveData = createBaseSaveData();
      const result = LocationUnlockSystem.getUnlockedLocationIds(saveData);
      expect(result).toContain('mine');
      expect(result).not.toContain('garden');
      expect(result).not.toContain('library');
    });

    it('unlocks garden after completing tutorial_tool_trouble', () => {
      const saveData = createBaseSaveData({
        quests: [
          { id: 'tutorial_tool_trouble', title: '', description: '', npcId: 'bjorn', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
        ],
      });
      const result = LocationUnlockSystem.getUnlockedLocationIds(saveData);
      expect(result).toContain('mine');
      expect(result).toContain('garden');
    });

    it('unlocks library and fishing_dock after completing tutorial_getting_started', () => {
      const saveData = createBaseSaveData({
        quests: [
          { id: 'tutorial_tool_trouble', title: '', description: '', npcId: 'bjorn', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
          { id: 'tutorial_getting_started', title: '', description: '', npcId: 'rosemary', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
        ],
      });
      const result = LocationUnlockSystem.getUnlockedLocationIds(saveData);
      expect(result).toContain('mine');
      expect(result).toContain('garden');
      expect(result).toContain('library');
      expect(result).toContain('fishing_dock');
    });

    it('unlocks forest and studio after completing all tutorial quests', () => {
      const saveData = createBaseSaveData({
        quests: [
          { id: 'tutorial_tool_trouble', title: '', description: '', npcId: 'bjorn', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
          { id: 'tutorial_getting_started', title: '', description: '', npcId: 'rosemary', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
          { id: 'tutorial_meet_neighbors', title: '', description: '', npcId: 'rosemary', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
        ],
      });
      const result = LocationUnlockSystem.getUnlockedLocationIds(saveData);
      expect(result).toContain('mine');
      expect(result).toContain('garden');
      expect(result).toContain('library');
      expect(result).toContain('fishing_dock');
      expect(result).toContain('forest');
      expect(result).toContain('studio');
    });

    it('respects persisted unlockedLocations even without matching quests', () => {
      const saveData = createBaseSaveData({
        unlockedLocations: ['mine', 'garden', 'library'],
        quests: [],
      });
      const result = LocationUnlockSystem.getUnlockedLocationIds(saveData);
      expect(result).toContain('mine');
      expect(result).toContain('garden');
      expect(result).toContain('library');
    });

    it('handles missing unlockedLocations field gracefully (defaults to mine)', () => {
      const saveData = createBaseSaveData();
      // Simulate old save data without the field
      delete (saveData as any).unlockedLocations;
      const result = LocationUnlockSystem.getUnlockedLocationIds(saveData);
      expect(result).toContain('mine');
    });
  });

  describe('isLocationUnlocked', () => {
    it('mine is always unlocked', () => {
      expect(LocationUnlockSystem.isLocationUnlocked('mine', undefined)).toBe(true);
      expect(LocationUnlockSystem.isLocationUnlocked('mine', createBaseSaveData())).toBe(true);
    });

    it('garden is locked for new players', () => {
      const saveData = createBaseSaveData();
      expect(LocationUnlockSystem.isLocationUnlocked('garden', saveData)).toBe(false);
    });

    it('garden is unlocked after quest completion', () => {
      const saveData = createBaseSaveData({
        quests: [
          { id: 'tutorial_tool_trouble', title: '', description: '', npcId: 'bjorn', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
        ],
      });
      expect(LocationUnlockSystem.isLocationUnlocked('garden', saveData)).toBe(true);
    });
  });

  describe('isSceneUnlocked', () => {
    it('MineScene is always unlocked', () => {
      expect(LocationUnlockSystem.isSceneUnlocked('MineScene', createBaseSaveData())).toBe(true);
    });

    it('GardenScene is locked for new players', () => {
      expect(LocationUnlockSystem.isSceneUnlocked('GardenScene', createBaseSaveData())).toBe(false);
    });

    it('unknown scene keys are treated as unlocked', () => {
      expect(LocationUnlockSystem.isSceneUnlocked('SomeUnknownScene', createBaseSaveData())).toBe(true);
    });
  });

  describe('getUnlockRequirement', () => {
    it('returns null for mine (always unlocked)', () => {
      expect(LocationUnlockSystem.getUnlockRequirement('mine')).toBeNull();
    });

    it('returns requirement for garden', () => {
      const req = LocationUnlockSystem.getUnlockRequirement('garden');
      expect(req).not.toBeNull();
      expect(req!.description).toContain('Tool Trouble');
      expect(req!.questId).toBe('tutorial_tool_trouble');
    });

    it('returns requirement for library', () => {
      const req = LocationUnlockSystem.getUnlockRequirement('library');
      expect(req).not.toBeNull();
      expect(req!.description).toContain('Getting Started');
    });

    it('returns requirement for forest', () => {
      const req = LocationUnlockSystem.getUnlockRequirement('forest');
      expect(req).not.toBeNull();
      expect(req!.description).toContain('tutorial quests');
    });
  });

  describe('unlockLocation', () => {
    it('adds a new location to the unlocked list', () => {
      const saveData = createBaseSaveData({ unlockedLocations: ['mine'] });
      LocationUnlockSystem.unlockLocation('garden', saveData);
      expect(saveData.unlockedLocations).toContain('garden');
    });

    it('does not duplicate already-unlocked locations', () => {
      const saveData = createBaseSaveData({ unlockedLocations: ['mine', 'garden'] });
      LocationUnlockSystem.unlockLocation('garden', saveData);
      expect(saveData.unlockedLocations.filter(l => l === 'garden')).toHaveLength(1);
    });

    it('initializes unlockedLocations if undefined', () => {
      const saveData = createBaseSaveData();
      delete (saveData as any).unlockedLocations;
      LocationUnlockSystem.unlockLocation('garden', saveData);
      expect(saveData.unlockedLocations).toContain('mine');
      expect(saveData.unlockedLocations).toContain('garden');
    });
  });

  describe('syncUnlockedLocations', () => {
    it('syncs save data with quest-based unlocks', () => {
      const saveData = createBaseSaveData({
        unlockedLocations: ['mine'],
        quests: [
          { id: 'tutorial_tool_trouble', title: '', description: '', npcId: 'bjorn', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
          { id: 'tutorial_getting_started', title: '', description: '', npcId: 'rosemary', status: 'completed', requirements: [], rewards: [], unlocksAt: { relationshipLevel: 0 } },
        ],
      });
      LocationUnlockSystem.syncUnlockedLocations(saveData);
      expect(saveData.unlockedLocations).toContain('garden');
      expect(saveData.unlockedLocations).toContain('library');
      expect(saveData.unlockedLocations).toContain('fishing_dock');
    });
  });

  describe('sceneKeyToLocationId', () => {
    it('maps known scene keys correctly', () => {
      expect(LocationUnlockSystem.sceneKeyToLocationId('MineScene')).toBe('mine');
      expect(LocationUnlockSystem.sceneKeyToLocationId('GardenScene')).toBe('garden');
      expect(LocationUnlockSystem.sceneKeyToLocationId('LibraryScene')).toBe('library');
      expect(LocationUnlockSystem.sceneKeyToLocationId('FishingDockScene')).toBe('fishing_dock');
      expect(LocationUnlockSystem.sceneKeyToLocationId('ForestScene')).toBe('forest');
      expect(LocationUnlockSystem.sceneKeyToLocationId('StudioScene')).toBe('studio');
    });

    it('returns undefined for unknown scene keys', () => {
      expect(LocationUnlockSystem.sceneKeyToLocationId('UnknownScene')).toBeUndefined();
    });
  });
});
