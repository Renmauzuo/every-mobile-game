/**
 * Tests for AssetOptimizer utility
 * Task 28.1: Optimize asset loading and performance
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  AssetOptimizer,
  AssetPriority,
  AssetLoadStatus,
  TEXTURE_ATLASES,
  SCENE_ASSETS,
} from './AssetOptimizer';

describe('AssetOptimizer', () => {
  let optimizer: AssetOptimizer;

  beforeEach(() => {
    optimizer = new AssetOptimizer();
  });

  describe('Texture Atlas Definitions', () => {
    it('defines atlases for all critical game areas', () => {
      expect(TEXTURE_ATLASES.length).toBeGreaterThan(0);
      const keys = TEXTURE_ATLASES.map((a) => a.key);
      expect(keys).toContain('atlas-ui');
      expect(keys).toContain('atlas-mine');
      expect(keys).toContain('atlas-garden');
      expect(keys).toContain('atlas-npcs');
    });

    it('each atlas has a valid priority', () => {
      for (const atlas of TEXTURE_ATLASES) {
        expect(Object.values(AssetPriority)).toContain(atlas.priority);
      }
    });

    it('each atlas has at least one frame and one scene', () => {
      for (const atlas of TEXTURE_ATLASES) {
        expect(atlas.frames.length).toBeGreaterThan(0);
        expect(atlas.scenes.length).toBeGreaterThan(0);
      }
    });

    it('critical atlases include UI elements', () => {
      const critical = TEXTURE_ATLASES.filter((a) => a.priority === AssetPriority.CRITICAL);
      expect(critical.length).toBeGreaterThan(0);
      expect(critical.some((a) => a.key === 'atlas-ui')).toBe(true);
    });
  });

  describe('Scene Asset Mapping', () => {
    it('defines assets for mini-game scenes', () => {
      expect(SCENE_ASSETS['MineScene']).toBeDefined();
      expect(SCENE_ASSETS['GardenScene']).toBeDefined();
      expect(SCENE_ASSETS['FishingDockScene']).toBeDefined();
      expect(SCENE_ASSETS['ForestScene']).toBeDefined();
      expect(SCENE_ASSETS['StudioScene']).toBeDefined();
    });

    it('each scene asset has valid properties', () => {
      for (const [, assets] of Object.entries(SCENE_ASSETS)) {
        for (const asset of assets) {
          expect(asset.key).toBeTruthy();
          expect(asset.type).toBeTruthy();
          expect(asset.estimatedSizeKB).toBeGreaterThan(0);
          expect(Object.values(AssetPriority)).toContain(asset.priority);
        }
      }
    });
  });

  describe('getAssetsForScene', () => {
    it('returns assets for a known scene', () => {
      const assets = optimizer.getAssetsForScene('MineScene');
      expect(assets.length).toBeGreaterThan(0);
      expect(assets[0].scene).toBe('MineScene');
    });

    it('returns empty array for unknown scene', () => {
      const assets = optimizer.getAssetsForScene('NonExistentScene');
      expect(assets).toEqual([]);
    });

    it('excludes already-loaded assets', () => {
      const assets = optimizer.getAssetsForScene('MineScene');
      expect(assets.length).toBe(1);

      // Mark the asset as loaded
      optimizer.markAssetLoaded(assets[0].key, assets[0].estimatedSizeKB);

      // Should now return empty since asset is loaded
      const assetsAfter = optimizer.getAssetsForScene('MineScene');
      expect(assetsAfter.length).toBe(0);
    });
  });

  describe('getCriticalAssets', () => {
    it('returns only critical-priority atlases', () => {
      const critical = optimizer.getCriticalAssets();
      for (const atlas of critical) {
        expect(atlas.priority).toBe(AssetPriority.CRITICAL);
      }
    });
  });

  describe('getHighPriorityAssets', () => {
    it('returns only high-priority atlases', () => {
      const high = optimizer.getHighPriorityAssets();
      for (const atlas of high) {
        expect(atlas.priority).toBe(AssetPriority.HIGH);
      }
    });
  });

  describe('Asset Loading State Management', () => {
    it('markAssetLoaded tracks memory usage', () => {
      expect(optimizer.getMemoryUsageKB()).toBe(0);
      optimizer.markAssetLoaded('test-asset', 100);
      expect(optimizer.getMemoryUsageKB()).toBe(100);
    });

    it('markAssetLoaded does not double-count', () => {
      optimizer.markAssetLoaded('test-asset', 100);
      optimizer.markAssetLoaded('test-asset', 100);
      expect(optimizer.getMemoryUsageKB()).toBe(100);
    });

    it('markAssetLoading sets correct status', () => {
      optimizer.markAssetLoading('test-asset', 50);
      expect(optimizer.getAssetStatus('test-asset')).toBe(AssetLoadStatus.LOADING);
    });

    it('markAssetFailed sets correct status', () => {
      optimizer.markAssetLoading('test-asset', 50);
      optimizer.markAssetFailed('test-asset');
      expect(optimizer.getAssetStatus('test-asset')).toBe(AssetLoadStatus.FAILED);
    });

    it('getAssetStatus returns NOT_LOADED for unknown assets', () => {
      expect(optimizer.getAssetStatus('unknown')).toBe(AssetLoadStatus.NOT_LOADED);
    });
  });

  describe('Memory Budget', () => {
    it('starts within memory budget', () => {
      expect(optimizer.isWithinMemoryBudget()).toBe(true);
    });

    it('reports budget of 200MB (204800 KB)', () => {
      expect(optimizer.getMemoryBudgetKB()).toBe(200 * 1024);
    });

    it('detects when over budget', () => {
      // Load assets exceeding 200MB
      optimizer.markAssetLoaded('huge-asset', 200 * 1024 + 1);
      expect(optimizer.isWithinMemoryBudget()).toBe(false);
    });
  });

  describe('unloadAsset', () => {
    it('reclaims memory when asset is unloaded', () => {
      optimizer.markAssetLoaded('asset-a', 100);
      optimizer.markAssetLoaded('asset-b', 200);
      expect(optimizer.getMemoryUsageKB()).toBe(300);

      optimizer.unloadAsset('asset-a');
      expect(optimizer.getMemoryUsageKB()).toBe(200);
      expect(optimizer.getAssetStatus('asset-a')).toBe(AssetLoadStatus.NOT_LOADED);
    });

    it('does nothing for assets not loaded', () => {
      optimizer.unloadAsset('nonexistent');
      expect(optimizer.getMemoryUsageKB()).toBe(0);
    });
  });

  describe('getLoadingSummary', () => {
    it('returns correct counts', () => {
      optimizer.markAssetLoaded('a', 10);
      optimizer.markAssetLoaded('b', 20);
      optimizer.markAssetLoading('c', 30);
      optimizer.markAssetFailed('d');

      const summary = optimizer.getLoadingSummary();
      expect(summary.loaded).toBe(2);
      expect(summary.loading).toBe(1);
      expect(summary.failed).toBe(1);
    });
  });

  describe('getAtlasDefinition', () => {
    it('returns atlas by key', () => {
      const atlas = optimizer.getAtlasDefinition('atlas-ui');
      expect(atlas).toBeDefined();
      expect(atlas!.key).toBe('atlas-ui');
    });

    it('returns undefined for unknown key', () => {
      expect(optimizer.getAtlasDefinition('nope')).toBeUndefined();
    });
  });

  describe('suggestUnloadCandidates', () => {
    it('suggests assets not used by active scenes', () => {
      optimizer.markAssetLoaded('atlas-mine', 96);
      optimizer.markAssetLoaded('atlas-garden', 96);

      // MineScene is active, so atlas-mine should NOT be suggested
      const candidates = optimizer.suggestUnloadCandidates(['MineScene']);
      expect(candidates).toContain('atlas-garden');
      expect(candidates).not.toContain('atlas-mine');
    });

    it('returns empty when all loaded assets are in active scenes', () => {
      optimizer.markAssetLoaded('atlas-mine', 96);
      const candidates = optimizer.suggestUnloadCandidates(['MineScene']);
      expect(candidates).not.toContain('atlas-mine');
    });
  });
});
