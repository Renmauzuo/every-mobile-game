import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { LocationUnlockSystem } from './LocationUnlockSystem';

/**
 * Property test for location-mini-game mapping consistency
 * **Validates: Requirements 19.4**
 *
 * Each location ID always launches the same mini-game scene.
 * The mapping is deterministic across multiple calls.
 */

// All known location IDs in the system
const ALL_LOCATION_IDS = ['mine', 'garden', 'library', 'fishing_dock', 'forest', 'studio'];

const locationIdArb = fc.constantFrom(...ALL_LOCATION_IDS);

describe('LocationUnlockSystem - Property-Based Tests', () => {
  describe('Property: Location-Mini-Game Mapping Consistency', () => {
    /**
     * **Validates: Requirements 19.4**
     * Each location ID always maps to the same mini-game scene key.
     * The mapping is deterministic - calling it multiple times with the
     * same location ID always returns the same result.
     */
    it('locationIdToSceneKey is deterministic across multiple calls', () => {
      fc.assert(
        fc.property(locationIdArb, fc.integer({ min: 2, max: 20 }), (locationId, callCount) => {
          const results: (string | undefined)[] = [];

          for (let i = 0; i < callCount; i++) {
            results.push(LocationUnlockSystem.locationIdToSceneKey(locationId));
          }

          // All results should be identical
          const firstResult = results[0];
          for (const result of results) {
            expect(result).toBe(firstResult);
          }
        }),
        { numRuns: 300 }
      );
    });

    it('sceneKeyToLocationId is deterministic across multiple calls', () => {
      const allSceneKeys = ['MineScene', 'GardenScene', 'LibraryScene', 'FishingDockScene', 'ForestScene', 'StudioScene'];
      const sceneKeyArb = fc.constantFrom(...allSceneKeys);

      fc.assert(
        fc.property(sceneKeyArb, fc.integer({ min: 2, max: 20 }), (sceneKey, callCount) => {
          const results: (string | undefined)[] = [];

          for (let i = 0; i < callCount; i++) {
            results.push(LocationUnlockSystem.sceneKeyToLocationId(sceneKey));
          }

          // All results should be identical
          const firstResult = results[0];
          for (const result of results) {
            expect(result).toBe(firstResult);
          }
        }),
        { numRuns: 300 }
      );
    });

    it('locationIdToSceneKey and sceneKeyToLocationId are inverses of each other', () => {
      fc.assert(
        fc.property(locationIdArb, (locationId) => {
          const sceneKey = LocationUnlockSystem.locationIdToSceneKey(locationId);

          // sceneKey must exist (all known locations have a scene)
          expect(sceneKey).toBeDefined();

          // Mapping back should return the original location ID
          const roundTrippedId = LocationUnlockSystem.sceneKeyToLocationId(sceneKey!);
          expect(roundTrippedId).toBe(locationId);
        }),
        { numRuns: 300 }
      );
    });

    it('every location ID maps to a unique scene key (no collisions)', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ALL_LOCATION_IDS),
          fc.constantFrom(...ALL_LOCATION_IDS),
          (locA, locB) => {
            fc.pre(locA !== locB); // Only test distinct pairs

            const sceneA = LocationUnlockSystem.locationIdToSceneKey(locA);
            const sceneB = LocationUnlockSystem.locationIdToSceneKey(locB);

            // Different locations must map to different scenes
            expect(sceneA).not.toBe(sceneB);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('all location IDs produce a defined scene key', () => {
      fc.assert(
        fc.property(locationIdArb, (locationId) => {
          const sceneKey = LocationUnlockSystem.locationIdToSceneKey(locationId);
          expect(sceneKey).toBeDefined();
          expect(typeof sceneKey).toBe('string');
          expect(sceneKey!.length).toBeGreaterThan(0);
        }),
        { numRuns: 100 }
      );
    });
  });
});
