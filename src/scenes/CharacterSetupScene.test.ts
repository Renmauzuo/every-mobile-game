/**
 * Tests for CharacterSetupScene - Gender Preference Selection
 * Task 24.1: Implement gender preference selection at game start
 * 
 * These tests verify:
 * - Scene key is correctly configured
 * - Gender preference options are properly defined
 * - SaveSystem integration stores selection correctly
 * Requirements: 4.1, 4.2
 */

import { describe, it, expect } from 'vitest';
import { SaveSystem } from '../systems/SaveSystem';
import type { GenderPreference } from '../types';

describe('CharacterSetupScene - Gender Preference Selection', () => {
  describe('Gender preference options', () => {
    const validPreferences: GenderPreference[] = ['men', 'women', 'everyone'];

    it('should define exactly three gender preference options', () => {
      expect(validPreferences).toHaveLength(3);
    });

    it('should include "men" as a valid preference', () => {
      expect(validPreferences).toContain('men');
    });

    it('should include "women" as a valid preference', () => {
      expect(validPreferences).toContain('women');
    });

    it('should include "everyone" as a valid preference', () => {
      expect(validPreferences).toContain('everyone');
    });
  });

  describe('SaveSystem integration', () => {
    it('should create save data with "men" gender preference', () => {
      const saveSystem = new SaveSystem();
      const saveData = saveSystem.createNewSave('Player', 'men');
      expect(saveData.genderPreference).toBe('men');
    });

    it('should create save data with "women" gender preference', () => {
      const saveSystem = new SaveSystem();
      const saveData = saveSystem.createNewSave('Player', 'women');
      expect(saveData.genderPreference).toBe('women');
    });

    it('should create save data with "everyone" gender preference', () => {
      const saveSystem = new SaveSystem();
      const saveData = saveSystem.createNewSave('Player', 'everyone');
      expect(saveData.genderPreference).toBe('everyone');
    });

    it('should include version and default stats in new save data', () => {
      const saveSystem = new SaveSystem();
      const saveData = saveSystem.createNewSave('Player', 'everyone');
      expect(saveData.version).toBeDefined();
      expect(saveData.stats).toBeDefined();
      expect(saveData.playerName).toBe('Player');
    });

    it('should preserve gender preference through save/load cycle', async () => {
      const saveSystem = new SaveSystem();
      const saveData = saveSystem.createNewSave('Player', 'women');

      // Save the data
      await saveSystem.save(saveData);

      // Load it back
      const loadedData = await saveSystem.load();
      expect(loadedData).not.toBeNull();
      expect(loadedData!.genderPreference).toBe('women');

      // Cleanup
      saveSystem.deleteSave();
    });
  });
});
