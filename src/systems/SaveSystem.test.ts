/**
 * SaveSystem Unit Tests
 * 
 * Tests cover:
 * - Save and load operations
 * - Corrupted save handling
 * - Versioning and migration
 * - Auto-save functionality
 * - Backup system
 * - Round-trip preservation property
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SaveSystem } from './SaveSystem';
import { SaveData } from '../types';

// Mock localStorage
class LocalStorageMock {
  private store: Map<string, string> = new Map();

  getItem(key: string): string | null {
    return this.store.get(key) || null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

// Helper function to create valid test save data
function createTestSaveData(overrides?: Partial<SaveData>): SaveData {
  return {
    version: '1.0.0',
    timestamp: Date.now(),
    playerName: 'TestPlayer',
    genderPreference: 'everyone',
    playTime: 0,
    stats: {
      stamina: 10,
      strength: 10,
      perception: 10,
      dexterity: 10,
      luck: 10,
    },
    inventory: {
      items: [],
    },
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
    ...overrides,
  };
}

describe('SaveSystem', () => {
  let saveSystem: SaveSystem;
  let localStorageMock: LocalStorageMock;

  beforeEach(() => {
    // Setup mock localStorage
    localStorageMock = new LocalStorageMock();
    global.localStorage = localStorageMock as any;
    
    // Create fresh SaveSystem instance
    saveSystem = new SaveSystem();
  });

  afterEach(() => {
    // Clear localStorage after each test
    localStorageMock.clear();
  });

  describe('save()', () => {
    it('should save data to localStorage', async () => {
      const testData = createTestSaveData();
      
      await saveSystem.save(testData);
      
      const saved = localStorage.getItem('gameState');
      expect(saved).not.toBeNull();
      
      const parsed = JSON.parse(saved!);
      expect(parsed.playerName).toBe('TestPlayer');
      expect(parsed.version).toBe('1.0.0');
    });

    it('should set timestamp when saving', async () => {
      const testData = createTestSaveData({ timestamp: 0 });
      const beforeSave = Date.now();
      
      await saveSystem.save(testData);
      
      const saved = localStorage.getItem('gameState');
      const parsed = JSON.parse(saved!);
      
      expect(parsed.timestamp).toBeGreaterThanOrEqual(beforeSave);
      expect(parsed.timestamp).toBeLessThanOrEqual(Date.now());
    });

    it('should create backup before overwriting existing save', async () => {
      // Save first version
      const firstData = createTestSaveData({ playerName: 'FirstSave' });
      await saveSystem.save(firstData);
      
      // Save second version
      const secondData = createTestSaveData({ playerName: 'SecondSave' });
      await saveSystem.save(secondData);
      
      // Check backup exists and contains first save
      const backup = localStorage.getItem('gameState_backup');
      expect(backup).not.toBeNull();
      
      const parsedBackup = JSON.parse(backup!);
      expect(parsedBackup.playerName).toBe('FirstSave');
    });

    it('should handle save errors gracefully', async () => {
      // Mock localStorage.setItem to throw error
      vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });

      const testData = createTestSaveData();
      
      await expect(saveSystem.save(testData)).rejects.toThrow('Failed to save game');
    });
  });

  describe('load()', () => {
    it('should load saved data from localStorage', async () => {
      const testData = createTestSaveData({ playerName: 'LoadTest' });
      await saveSystem.save(testData);
      
      const loaded = await saveSystem.load();
      
      expect(loaded).not.toBeNull();
      expect(loaded!.playerName).toBe('LoadTest');
      expect(loaded!.stats.stamina).toBe(20);
    });

    it('should return null when no save exists', async () => {
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should handle corrupted JSON gracefully', async () => {
      // Store invalid JSON
      localStorage.setItem('gameState', '{invalid json}');
      
      const loaded = await saveSystem.load();
      
      // Should return null (no backup exists either)
      expect(loaded).toBeNull();
    });

    it('should validate save data structure', async () => {
      // Store data with missing required fields
      const invalidData = {
        version: '1.0.0',
        // Missing stats, inventory, etc.
      };
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should recover from backup when primary save is corrupted', async () => {
      // Create valid backup
      const backupData = createTestSaveData({ playerName: 'BackupSave' });
      localStorage.setItem('gameState_backup', JSON.stringify(backupData));
      
      // Create corrupted primary save
      localStorage.setItem('gameState', '{corrupted}');
      
      const notificationCallback = vi.fn();
      saveSystem.setNotificationCallback(notificationCallback);
      
      const loaded = await saveSystem.load();
      
      expect(loaded).not.toBeNull();
      expect(loaded!.playerName).toBe('BackupSave');
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.stringContaining('backup')
      );
    });

    it('should notify user when all saves are corrupted', async () => {
      localStorage.setItem('gameState', '{corrupted}');
      localStorage.setItem('gameState_backup', '{also corrupted}');
      
      const notificationCallback = vi.fn();
      saveSystem.setNotificationCallback(notificationCallback);
      
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.stringContaining('Starting fresh game')
      );
    });
  });

  describe('Validation', () => {
    it('should accept valid save data', async () => {
      const validData = createTestSaveData();
      await saveSystem.save(validData);
      
      const loaded = await saveSystem.load();
      expect(loaded).not.toBeNull();
    });

    it('should reject data without version', async () => {
      const invalidData: any = createTestSaveData();
      delete invalidData.version;
      
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should reject data without timestamp', async () => {
      const invalidData: any = createTestSaveData();
      delete invalidData.timestamp;
      
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should reject data without stats', async () => {
      const invalidData: any = createTestSaveData();
      delete invalidData.stats;
      
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should reject data with incomplete stats', async () => {
      const invalidData: any = createTestSaveData();
      delete invalidData.stats.luck;
      
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should reject data without inventory', async () => {
      const invalidData: any = createTestSaveData();
      delete invalidData.inventory;
      
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should reject data with non-array npcs', async () => {
      const invalidData: any = createTestSaveData();
      invalidData.npcs = 'not an array';
      
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });

    it('should reject data with non-object equippedTools', async () => {
      const invalidData: any = createTestSaveData();
      invalidData.equippedTools = 'not an object';
      
      localStorage.setItem('gameState', JSON.stringify(invalidData));
      const loaded = await saveSystem.load();
      
      expect(loaded).toBeNull();
    });
  });

  describe('createNewSave()', () => {
    it('should create new save with player name and preference', () => {
      const newSave = saveSystem.createNewSave('Alice', 'women');
      
      expect(newSave.playerName).toBe('Alice');
      expect(newSave.genderPreference).toBe('women');
      expect(newSave.version).toBe('1.0.0');
    });

    it('should initialize with default stats', () => {
      const newSave = saveSystem.createNewSave('Bob', 'men');
      
      expect(newSave.stats.stamina).toBe(20);
      expect(newSave.stats.strength).toBe(20);
      expect(newSave.stats.perception).toBe(20);
      expect(newSave.stats.dexterity).toBe(20);
      expect(newSave.stats.luck).toBe(20);
    });

    it('should initialize with empty collections', () => {
      const newSave = saveSystem.createNewSave('Charlie', 'everyone');
      
      expect(newSave.inventory.items).toEqual([]);
      expect(newSave.npcs).toEqual([]);
      expect(newSave.quests).toEqual([]);
      expect(newSave.artifacts).toEqual([]);
      expect(newSave.seeds).toEqual([]);
    });

    it('should set tutorial as not completed', () => {
      const newSave = saveSystem.createNewSave('Diana', 'everyone');
      
      expect(newSave.tutorialCompleted).toBe(false);
    });
  });

  describe('Auto-save', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should queue save and execute on timer', async () => {
      const testData = createTestSaveData({ playerName: 'AutoSaveTest' });
      
      saveSystem.startAutoSave(1000); // 1 second interval
      saveSystem.queueSave(testData);
      
      // No save yet
      expect(localStorage.getItem('gameState')).toBeNull();
      
      // Advance timer
      await vi.advanceTimersByTimeAsync(1000);
      
      // Save should now exist
      const saved = localStorage.getItem('gameState');
      expect(saved).not.toBeNull();
      
      const parsed = JSON.parse(saved!);
      expect(parsed.playerName).toBe('AutoSaveTest');
    });

    it('should clear pending save after execution', async () => {
      const testData = createTestSaveData();
      
      saveSystem.startAutoSave(1000);
      saveSystem.queueSave(testData);
      
      await vi.advanceTimersByTimeAsync(1000);
      
      // Queue another save
      const testData2 = createTestSaveData({ playerName: 'Second' });
      saveSystem.queueSave(testData2);
      
      await vi.advanceTimersByTimeAsync(1000);
      
      const saved = localStorage.getItem('gameState');
      const parsed = JSON.parse(saved!);
      expect(parsed.playerName).toBe('Second');
    });

    it('should stop auto-save timer', async () => {
      saveSystem.startAutoSave(1000);
      saveSystem.stopAutoSave();
      
      const testData = createTestSaveData();
      saveSystem.queueSave(testData);
      
      await vi.advanceTimersByTimeAsync(2000);
      
      // No save should happen
      expect(localStorage.getItem('gameState')).toBeNull();
    });

    it('should use default interval of 2 seconds', async () => {
      const testData = createTestSaveData({ playerName: 'DefaultInterval' });
      
      saveSystem.startAutoSave(); // No interval specified
      saveSystem.queueSave(testData);
      
      // Wait 1.5 seconds - no save yet
      await vi.advanceTimersByTimeAsync(1500);
      expect(localStorage.getItem('gameState')).toBeNull();
      
      // Wait another 0.5 seconds - save should execute
      await vi.advanceTimersByTimeAsync(500);
      const saved = localStorage.getItem('gameState');
      expect(saved).not.toBeNull();
    });
  });

  describe('saveImmediately()', () => {
    it('should save immediately without queueing', async () => {
      const testData = createTestSaveData({ playerName: 'ImmediateSave' });
      
      await saveSystem.saveImmediately(testData);
      
      const saved = localStorage.getItem('gameState');
      expect(saved).not.toBeNull();
      
      const parsed = JSON.parse(saved!);
      expect(parsed.playerName).toBe('ImmediateSave');
    });

    it('should clear any pending queued save', async () => {
      const queuedData = createTestSaveData({ playerName: 'Queued' });
      const immediateData = createTestSaveData({ playerName: 'Immediate' });
      
      saveSystem.queueSave(queuedData);
      await saveSystem.saveImmediately(immediateData);
      
      const saved = localStorage.getItem('gameState');
      const parsed = JSON.parse(saved!);
      expect(parsed.playerName).toBe('Immediate');
    });
  });

  describe('Utility methods', () => {
    it('hasSave() should return false when no save exists', () => {
      expect(saveSystem.hasSave()).toBe(false);
    });

    it('hasSave() should return true when save exists', async () => {
      const testData = createTestSaveData();
      await saveSystem.save(testData);
      
      expect(saveSystem.hasSave()).toBe(true);
    });

    it('deleteSave() should remove all save data', async () => {
      const testData = createTestSaveData();
      await saveSystem.save(testData);
      
      // Create backup too
      await saveSystem.save(createTestSaveData({ playerName: 'Backup' }));
      
      saveSystem.deleteSave();
      
      expect(localStorage.getItem('gameState')).toBeNull();
      expect(localStorage.getItem('gameState_backup')).toBeNull();
    });
  });

  describe('Export/Import', () => {
    it('should export save data as JSON string', async () => {
      const testData = createTestSaveData({ playerName: 'ExportTest' });
      await saveSystem.save(testData);
      
      const exported = await saveSystem.exportSave();
      
      expect(exported).not.toBeNull();
      const parsed = JSON.parse(exported!);
      expect(parsed.playerName).toBe('ExportTest');
    });

    it('should return null when exporting with no save', async () => {
      const exported = await saveSystem.exportSave();
      
      expect(exported).toBeNull();
    });

    it('should import valid save data', async () => {
      const testData = createTestSaveData({ playerName: 'ImportTest' });
      const json = JSON.stringify(testData);
      
      const result = await saveSystem.importSave(json);
      
      expect(result).toBe(true);
      
      const loaded = await saveSystem.load();
      expect(loaded!.playerName).toBe('ImportTest');
    });

    it('should reject invalid JSON during import', async () => {
      const notificationCallback = vi.fn();
      saveSystem.setNotificationCallback(notificationCallback);
      
      const result = await saveSystem.importSave('{invalid json}');
      
      expect(result).toBe(false);
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.stringContaining('Failed to import')
      );
    });

    it('should reject invalid save data structure during import', async () => {
      const invalidData = { version: '1.0.0' }; // Missing required fields
      const notificationCallback = vi.fn();
      saveSystem.setNotificationCallback(notificationCallback);
      
      const result = await saveSystem.importSave(JSON.stringify(invalidData));
      
      expect(result).toBe(false);
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.stringContaining('Invalid save data format')
      );
    });
  });

  describe('Round-trip preservation (Requirement 17.7)', () => {
    it('should preserve data through save-load-save cycle', async () => {
      const originalData = createTestSaveData({
        playerName: 'RoundTrip',
        playTime: 12345,
        stats: {
          stamina: 50,
          strength: 60,
          perception: 70,
          dexterity: 80,
          luck: 90,
        },
        tutorialCompleted: true,
      });

      // First save
      await saveSystem.save(originalData);
      const firstSave = localStorage.getItem('gameState')!;
      
      // Load
      const loaded = await saveSystem.load();
      
      // Second save
      await saveSystem.save(loaded!);
      const secondSave = localStorage.getItem('gameState')!;
      
      // Parse both saves
      const firstParsed = JSON.parse(firstSave);
      const secondParsed = JSON.parse(secondSave);
      
      // Remove timestamps (they will differ)
      delete firstParsed.timestamp;
      delete secondParsed.timestamp;
      
      // Data should be equivalent
      expect(secondParsed).toEqual(firstParsed);
    });

    it('should preserve complex nested structures', async () => {
      const complexData = createTestSaveData({
        inventory: {
          items: [
            ['item1', { id: 'item1', name: 'Ore', category: 'ore', description: 'test', quantity: 5, iconKey: 'ore', rarity: 'common' }],
            ['item2', { id: 'item2', name: 'Gem', category: 'ore', description: 'test', quantity: 2, iconKey: 'gem', rarity: 'rare' }],
          ] as any,
        },
        equippedTools: {
          mine: 'copper_pickaxe',
          garden: 'copper_hoe',
        },
        gameFlags: {
          tutorialStep1: true,
          tutorialStep2: false,
          locationUnlocked_mine: true,
        },
      });

      await saveSystem.save(complexData);
      const loaded = await saveSystem.load();
      
      expect(loaded!.inventory.items).toEqual(complexData.inventory.items);
      expect(loaded!.equippedTools).toEqual(complexData.equippedTools);
      expect(loaded!.gameFlags).toEqual(complexData.gameFlags);
    });
  });

  describe('Versioning and Migration', () => {
    it('should handle current version without migration', async () => {
      const testData = createTestSaveData();
      await saveSystem.save(testData);
      
      const loaded = await saveSystem.load();
      
      expect(loaded!.version).toBe('1.0.0');
    });

    it('should update version number when saving', async () => {
      const testData = createTestSaveData({ version: '0.9.0' });
      
      await saveSystem.save(testData);
      
      const saved = localStorage.getItem('gameState');
      const parsed = JSON.parse(saved!);
      expect(parsed.version).toBe('1.0.0');
    });
  });

  describe('Property-Based Tests', () => {
    describe('Property 11: Save State Round-Trip Preservation', () => {
      // Import fast-check dynamically for property-based testing
      const fc = require('fast-check');

      /**
       * **Validates: Requirements 17.7**
       * 
       * Property: For all valid SaveData objects, serialize → deserialize → serialize
       * should produce equivalent JSON output (round-trip preservation).
       * 
       * This ensures that no data is lost or corrupted during the save/load cycle,
       * which is critical for game state persistence.
       */
      it('should preserve all fields through serialize-deserialize-serialize cycle', async () => {
        await fc.assert(
          fc.asyncProperty(
            // Generator for arbitrary SaveData objects
            fc.record({
              version: fc.constant('1.0.0'),
              timestamp: fc.integer({ min: 0, max: Date.now() }),
              playerName: fc.string({ minLength: 1, maxLength: 30 }),
              genderPreference: fc.constantFrom('men', 'women', 'everyone'),
              playTime: fc.integer({ min: 0, max: 100000 }),
              stats: fc.record({
                stamina: fc.integer({ min: 0, max: 100 }),
                strength: fc.integer({ min: 0, max: 100 }),
                perception: fc.integer({ min: 0, max: 100 }),
                dexterity: fc.integer({ min: 0, max: 100 }),
                luck: fc.integer({ min: 0, max: 100 }),
              }),
              inventory: fc.record({
                items: fc.array(
                  fc.tuple(
                    fc.string({ minLength: 1, maxLength: 20 }),
                    fc.record({
                      id: fc.string({ minLength: 1, maxLength: 20 }),
                      name: fc.string({ minLength: 1, maxLength: 30 }),
                      category: fc.constantFrom('ore', 'plant', 'book', 'fish', 'forage', 'art', 'artifact', 'tool', 'consumable', 'gift'),
                      description: fc.string({ maxLength: 100 }),
                      quantity: fc.integer({ min: 1, max: 9999 }),
                      iconKey: fc.string({ minLength: 1, maxLength: 20 }),
                      rarity: fc.constantFrom('common', 'uncommon', 'rare', 'very_rare'),
                    })
                  ),
                  { maxLength: 10 }
                ),
              }),
              npcs: fc.array(
                fc.record({
                  id: fc.string({ minLength: 1, maxLength: 20 }),
                  name: fc.string({ minLength: 1, maxLength: 30 }),
                  type: fc.constantFrom('mentor', 'romance', 'curator'),
                  gender: fc.constantFrom('male', 'female', 'nonbinary'),
                  age: fc.string({ minLength: 1, maxLength: 20 }),
                  personality: fc.string({ maxLength: 50 }),
                  location: fc.string({ minLength: 1, maxLength: 20 }),
                  relationshipLevel: fc.integer({ min: 0, max: 10 }),
                  relationshipPoints: fc.integer({ min: 0, max: 5000 }),
                  isRomanceable: fc.boolean(),
                  maxRelationshipCap: fc.integer({ min: 6, max: 10 }),
                  giftPreferences: fc.record({
                    loved: fc.array(fc.string({ maxLength: 20 }), { maxLength: 5 }),
                    liked: fc.array(fc.string({ maxLength: 20 }), { maxLength: 5 }),
                    neutral: fc.array(fc.string({ maxLength: 20 }), { maxLength: 5 }),
                    disliked: fc.array(fc.string({ maxLength: 20 }), { maxLength: 5 }),
                  }),
                  questsAvailable: fc.array(fc.string({ maxLength: 20 }), { maxLength: 5 }),
                  craftingSpecialization: fc.option(fc.string({ maxLength: 30 })),
                  portraitKey: fc.string({ minLength: 1, maxLength: 20 }),
                  dialogueKey: fc.string({ minLength: 1, maxLength: 20 }),
                }),
                { maxLength: 10 }
              ),
              quests: fc.array(
                fc.record({
                  id: fc.string({ minLength: 1, maxLength: 20 }),
                  title: fc.string({ minLength: 1, maxLength: 50 }),
                  description: fc.string({ maxLength: 200 }),
                  npcId: fc.string({ minLength: 1, maxLength: 20 }),
                  status: fc.constantFrom('locked', 'available', 'active', 'completed'),
                  requirements: fc.array(fc.constant({}), { maxLength: 3 }),
                  rewards: fc.array(fc.constant({}), { maxLength: 3 }),
                  unlocksAt: fc.record({
                    relationshipLevel: fc.integer({ min: 0, max: 10 }),
                  }),
                }),
                { maxLength: 10 }
              ),
              artifacts: fc.array(fc.constant({}), { maxLength: 20 }),
              collections: fc.array(fc.constant({}), { maxLength: 10 }),
              seeds: fc.array(fc.constant({}), { maxLength: 20 }),
              equippedTools: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 20 }),
                fc.string({ minLength: 1, maxLength: 20 }),
                { maxKeys: 6 }
              ),
              activeConsumables: fc.array(
                fc.record({
                  consumableId: fc.string({ minLength: 1, maxLength: 20 }),
                  sessionsRemaining: fc.integer({ min: 1, max: 10 }),
                }),
                { maxLength: 5 }
              ),
              gameFlags: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 30 }),
                fc.boolean(),
                { maxKeys: 20 }
              ),
              giftFatigue: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 20 }),
                fc.dictionary(
                  fc.string({ minLength: 1, maxLength: 20 }),
                  fc.integer({ min: 0, max: 10 }),
                  { maxKeys: 5 }
                ),
                { maxKeys: 10 }
              ),
              tutorialCompleted: fc.boolean(),
              lastDailyReset: fc.integer({ min: 0, max: Date.now() }),
            }),
            async (saveData) => {
              // First serialization (save)
              await saveSystem.save(saveData);
              const firstJson = localStorage.getItem('gameState')!;
              
              // Deserialization (load)
              const loaded = await saveSystem.load();
              expect(loaded).not.toBeNull();
              
              // Second serialization (save again)
              await saveSystem.save(loaded!);
              const secondJson = localStorage.getItem('gameState')!;
              
              // Parse both JSON strings
              const firstParsed = JSON.parse(firstJson);
              const secondParsed = JSON.parse(secondJson);
              
              // Timestamps may differ slightly, so we normalize them
              const firstTimestamp = firstParsed.timestamp;
              const secondTimestamp = secondParsed.timestamp;
              
              // Allow timestamp to be within 100ms (accounts for processing time)
              expect(Math.abs(firstTimestamp - secondTimestamp)).toBeLessThanOrEqual(100);
              
              // Remove timestamps for deep equality check
              delete firstParsed.timestamp;
              delete secondParsed.timestamp;
              
              // All other fields must be exactly equal
              expect(secondParsed).toEqual(firstParsed);
            }
          ),
          { 
            numRuns: 100, // Run 100 random test cases
            verbose: true,
          }
        );
      });

      it('should preserve complex nested structures through round-trip', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.record({
              version: fc.constant('1.0.0'),
              timestamp: fc.integer({ min: 0, max: Date.now() }),
              playerName: fc.string({ minLength: 1, maxLength: 30 }),
              genderPreference: fc.constantFrom('men', 'women', 'everyone'),
              playTime: fc.integer({ min: 0, max: 100000 }),
              stats: fc.record({
                stamina: fc.integer({ min: 0, max: 100 }),
                strength: fc.integer({ min: 0, max: 100 }),
                perception: fc.integer({ min: 0, max: 100 }),
                dexterity: fc.integer({ min: 0, max: 100 }),
                luck: fc.integer({ min: 0, max: 100 }),
              }),
              inventory: fc.record({
                items: fc.array(
                  fc.tuple(
                    fc.string({ minLength: 1, maxLength: 20 }),
                    fc.record({
                      id: fc.string({ minLength: 1, maxLength: 20 }),
                      name: fc.string({ minLength: 1, maxLength: 30 }),
                      category: fc.constantFrom('ore', 'plant', 'book', 'fish', 'forage', 'art'),
                      description: fc.string({ maxLength: 100 }),
                      quantity: fc.integer({ min: 1, max: 9999 }),
                      iconKey: fc.string({ minLength: 1, maxLength: 20 }),
                      rarity: fc.constantFrom('common', 'uncommon', 'rare', 'very_rare'),
                    })
                  ),
                  { minLength: 5, maxLength: 20 } // Ensure non-empty inventory
                ),
              }),
              npcs: fc.array(fc.constant({}), { maxLength: 5 }),
              quests: fc.array(fc.constant({}), { maxLength: 5 }),
              artifacts: fc.array(fc.constant({}), { maxLength: 10 }),
              collections: fc.array(fc.constant({}), { maxLength: 5 }),
              seeds: fc.array(fc.constant({}), { maxLength: 10 }),
              equippedTools: fc.dictionary(
                fc.constantFrom('mine', 'garden', 'library', 'fishing_dock', 'forest', 'studio'),
                fc.string({ minLength: 1, maxLength: 20 }),
                { minKeys: 3, maxKeys: 6 } // Ensure some tools are equipped
              ),
              activeConsumables: fc.array(
                fc.record({
                  consumableId: fc.string({ minLength: 1, maxLength: 20 }),
                  sessionsRemaining: fc.integer({ min: 1, max: 10 }),
                }),
                { minLength: 1, maxLength: 3 }
              ),
              gameFlags: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 30 }),
                fc.boolean(),
                { minKeys: 5, maxKeys: 15 }
              ),
              giftFatigue: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 20 }),
                fc.dictionary(
                  fc.string({ minLength: 1, maxLength: 20 }),
                  fc.integer({ min: 0, max: 10 }),
                  { minKeys: 1, maxKeys: 3 }
                ),
                { minKeys: 2, maxKeys: 6 }
              ),
              tutorialCompleted: fc.boolean(),
              lastDailyReset: fc.integer({ min: 0, max: Date.now() }),
            }),
            async (saveData) => {
              // Save → Load → Save cycle
              await saveSystem.save(saveData);
              const loaded = await saveSystem.load();
              expect(loaded).not.toBeNull();
              
              // Verify inventory items preserved
              expect(loaded!.inventory.items.length).toBe(saveData.inventory.items.length);
              
              // Verify equipped tools preserved
              expect(Object.keys(loaded!.equippedTools).length).toBeGreaterThanOrEqual(3);
              
              // Verify game flags preserved
              expect(Object.keys(loaded!.gameFlags).length).toBeGreaterThanOrEqual(5);
              
              // Verify gift fatigue preserved
              expect(Object.keys(loaded!.giftFatigue).length).toBeGreaterThanOrEqual(2);
              
              // Second save
              await saveSystem.save(loaded!);
              const secondLoaded = await saveSystem.load();
              
              // Deep equality check (excluding timestamps)
              expect(secondLoaded!.inventory).toEqual(loaded!.inventory);
              expect(secondLoaded!.equippedTools).toEqual(loaded!.equippedTools);
              expect(secondLoaded!.gameFlags).toEqual(loaded!.gameFlags);
              expect(secondLoaded!.giftFatigue).toEqual(loaded!.giftFatigue);
              expect(secondLoaded!.activeConsumables).toEqual(loaded!.activeConsumables);
            }
          ),
          { 
            numRuns: 50,
            verbose: true,
          }
        );
      });
    });
  });
});
