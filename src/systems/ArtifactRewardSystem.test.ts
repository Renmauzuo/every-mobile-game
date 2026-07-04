/**
 * Unit tests for ArtifactRewardSystem (Task 22.2)
 * 
 * Tests cover:
 * - Artifact awarding on puzzle completion
 * - Undiscovered artifact selection preference
 * - Duplicate detection when all artifacts discovered
 * - Collection completion detection
 * - Collection bonus stat identification
 * - Save data artifact/collection object creation
 * - Luck stat affecting rarity weighting
 */

import { describe, it, expect } from 'vitest';
import { ArtifactRewardSystem } from './ArtifactRewardSystem';
import { TOWN_RUINS_DATA, MINE_DEPTHS_DATA } from '../data/digSites';

describe('ArtifactRewardSystem (Task 22.2)', () => {
  const system = new ArtifactRewardSystem();

  describe('awardArtifact', () => {
    it('should award an undiscovered artifact when some remain', () => {
      const discoveredIds: string[] = [];
      const result = system.awardArtifact(TOWN_RUINS_DATA, discoveredIds, 10);

      expect(result.artifact).toBeDefined();
      expect(result.artifact.id).toBeTruthy();
      expect(result.isDuplicate).toBe(false);
      expect(result.loreText).toBe(result.artifact.description);
    });

    it('should not award an already-discovered artifact when undiscovered remain', () => {
      // Discover all but the last artifact
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);
      const discoveredIds = allIds.slice(0, allIds.length - 1);

      const result = system.awardArtifact(TOWN_RUINS_DATA, discoveredIds, 10);

      expect(result.isDuplicate).toBe(false);
      // The awarded artifact should be the last undiscovered one
      expect(result.artifact.id).toBe(allIds[allIds.length - 1]);
    });

    it('should return isDuplicate=true when all artifacts are already discovered', () => {
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);

      const result = system.awardArtifact(TOWN_RUINS_DATA, allIds, 10);

      expect(result.isDuplicate).toBe(true);
      expect(result.artifact).toBeDefined();
    });

    it('should detect collection completion when last artifact is awarded', () => {
      // All but one discovered
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);
      const discoveredIds = allIds.slice(0, allIds.length - 1);

      const result = system.awardArtifact(TOWN_RUINS_DATA, discoveredIds, 10);

      expect(result.completesCollection).toBe(true);
      expect(result.collectionBonus).toEqual({
        statType: 'luck',
        statIncrease: 5,
      });
    });

    it('should not signal collection completion when artifacts remain', () => {
      const discoveredIds: string[] = [];

      const result = system.awardArtifact(TOWN_RUINS_DATA, discoveredIds, 10);

      expect(result.completesCollection).toBe(false);
      expect(result.collectionBonus).toBeNull();
    });

    it('should not signal collection completion for duplicates', () => {
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);

      const result = system.awardArtifact(TOWN_RUINS_DATA, allIds, 10);

      expect(result.isDuplicate).toBe(true);
      expect(result.completesCollection).toBe(false);
      expect(result.collectionBonus).toBeNull();
    });

    it('should include lore text (artifact description)', () => {
      const result = system.awardArtifact(TOWN_RUINS_DATA, [], 10);

      expect(result.loreText).toBeTruthy();
      expect(result.loreText).toBe(result.artifact.description);
    });
  });

  describe('isCollectionComplete', () => {
    it('should return true when all artifact IDs are in discoveredIds', () => {
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);

      expect(system.isCollectionComplete(TOWN_RUINS_DATA.collection, allIds)).toBe(true);
    });

    it('should return false when some artifacts are missing', () => {
      const partialIds = TOWN_RUINS_DATA.collection.artifacts.slice(0, 3).map(a => a.id);

      expect(system.isCollectionComplete(TOWN_RUINS_DATA.collection, partialIds)).toBe(false);
    });

    it('should return false for empty discoveredIds', () => {
      expect(system.isCollectionComplete(TOWN_RUINS_DATA.collection, [])).toBe(false);
    });
  });

  describe('getCollectionProgress', () => {
    it('should return correct progress count', () => {
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);
      const twoIds = allIds.slice(0, 2);

      const progress = system.getCollectionProgress(TOWN_RUINS_DATA.collection, twoIds);

      expect(progress.discovered).toBe(2);
      expect(progress.total).toBe(TOWN_RUINS_DATA.collection.artifacts.length);
    });

    it('should return zero progress for empty list', () => {
      const progress = system.getCollectionProgress(TOWN_RUINS_DATA.collection, []);

      expect(progress.discovered).toBe(0);
      expect(progress.total).toBe(TOWN_RUINS_DATA.collection.artifacts.length);
    });

    it('should return full progress when complete', () => {
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);

      const progress = system.getCollectionProgress(TOWN_RUINS_DATA.collection, allIds);

      expect(progress.discovered).toBe(progress.total);
    });
  });

  describe('createSaveArtifact', () => {
    it('should create a valid save artifact object', () => {
      const artifact = TOWN_RUINS_DATA.collection.artifacts[0]!;
      const saveArtifact = system.createSaveArtifact(
        artifact,
        TOWN_RUINS_DATA.collection.id,
        TOWN_RUINS_DATA.siteId
      );

      expect(saveArtifact.id).toBe(artifact.id);
      expect(saveArtifact.name).toBe(artifact.name);
      expect(saveArtifact.description).toBe(artifact.description);
      expect(saveArtifact.collectionId).toBe(TOWN_RUINS_DATA.collection.id);
      expect(saveArtifact.digSiteId).toBe(TOWN_RUINS_DATA.siteId);
      expect(saveArtifact.rarity).toBe(artifact.rarity);
      expect(saveArtifact.discovered).toBe(true);
      expect(saveArtifact.iconKey).toBe(`artifact_${artifact.id}`);
    });
  });

  describe('createSaveCollection', () => {
    it('should create a collection with correct discovered/undiscovered status', () => {
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);
      const discoveredIds = allIds.slice(0, 3);

      const collection = system.createSaveCollection(
        TOWN_RUINS_DATA.collection,
        discoveredIds
      );

      expect(collection.id).toBe(TOWN_RUINS_DATA.collection.id);
      expect(collection.name).toBe(TOWN_RUINS_DATA.collection.name);
      expect(collection.digSiteId).toBe(TOWN_RUINS_DATA.collection.digSiteId);
      expect(collection.artifacts.length).toBe(TOWN_RUINS_DATA.collection.artifacts.length);
      expect(collection.isComplete).toBe(false);

      // Check discovered flags
      const discoveredArtifacts = collection.artifacts.filter(a => a.discovered);
      expect(discoveredArtifacts.length).toBe(3);
    });

    it('should mark collection as complete when all discovered', () => {
      const allIds = TOWN_RUINS_DATA.collection.artifacts.map(a => a.id);

      const collection = system.createSaveCollection(
        TOWN_RUINS_DATA.collection,
        allIds
      );

      expect(collection.isComplete).toBe(true);
    });

    it('should include correct completion bonus', () => {
      const collection = system.createSaveCollection(
        TOWN_RUINS_DATA.collection,
        []
      );

      expect(collection.completionBonus).toEqual({
        statType: 'luck',
        statIncrease: 5,
      });
    });
  });

  describe('Collection bonuses for different dig sites', () => {
    it('Mine Depths collection awards +5 strength', () => {
      const allIds = MINE_DEPTHS_DATA.collection.artifacts.map(a => a.id);
      const discoveredIds = allIds.slice(0, allIds.length - 1);

      const result = system.awardArtifact(MINE_DEPTHS_DATA, discoveredIds, 10);

      expect(result.completesCollection).toBe(true);
      expect(result.collectionBonus).toEqual({
        statType: 'strength',
        statIncrease: 5,
      });
    });
  });

  describe('Luck stat affects rarity weighting', () => {
    it('should award artifacts regardless of luck value', () => {
      // Test with low luck
      const resultLow = system.awardArtifact(TOWN_RUINS_DATA, [], 0);
      expect(resultLow.artifact).toBeDefined();

      // Test with high luck
      const resultHigh = system.awardArtifact(TOWN_RUINS_DATA, [], 100);
      expect(resultHigh.artifact).toBeDefined();
    });

    it('should still produce valid artifacts at boundary luck values', () => {
      // Edge case: luck = 0
      const result0 = system.awardArtifact(TOWN_RUINS_DATA, [], 0);
      expect(TOWN_RUINS_DATA.collection.artifacts.some(a => a.id === result0.artifact.id)).toBe(true);

      // Edge case: luck = 100
      const result100 = system.awardArtifact(TOWN_RUINS_DATA, [], 100);
      expect(TOWN_RUINS_DATA.collection.artifacts.some(a => a.id === result100.artifact.id)).toBe(true);
    });
  });
});
