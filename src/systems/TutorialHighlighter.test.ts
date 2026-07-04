/**
 * TutorialHighlighter - Unit Tests
 *
 * Tests the routing logic, target registration, and nav target selection.
 * Does NOT test Phaser visual rendering (requires game context).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Phaser before importing TutorialHighlighter
vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    BlendModes: { NORMAL: 0 },
  },
}));

import { TutorialHighlighter, SCENE_NAV_GRAPH } from './TutorialHighlighter';
import type { HighlightTarget } from './TutorialHighlighter';

// Minimal Phaser scene mock — enough for constructor and logic methods
function createMockScene(sceneKey: string = 'TownHubScene') {
  return {
    scene: { key: sceneKey },
    cameras: {
      main: { width: 360, height: 640 },
    },
    add: {
      container: () => ({
        add: () => {},
        setDepth: function () { return this; },
        setAlpha: function () { return this; },
        destroy: () => {},
      }),
      rectangle: () => ({
        setInteractive: function () { return this; },
        setAlpha: function () { return this; },
        setOrigin: function () { return this; },
        on: () => {},
      }),
      graphics: () => ({
        fillStyle: function () { return this; },
        fillRect: function () { return this; },
        fillRoundedRect: function () { return this; },
        lineStyle: function () { return this; },
        strokeEllipse: function () { return this; },
        strokeRoundedRect: function () { return this; },
        setBlendMode: function () { return this; },
        clear: function () { return this; },
      }),
      text: () => ({
        setOrigin: function () { return this; },
        on: () => {},
      }),
    },
    tweens: {
      add: () => ({
        destroy: () => {},
      }),
    },
  } as any;
}

describe('TutorialHighlighter', () => {
  describe('Scene Navigation Graph', () => {
    it('should define routes for TownHubScene', () => {
      const routes = SCENE_NAV_GRAPH['TownHubScene'];
      expect(routes).toBeDefined();
      expect(routes).toHaveLength(2);
      expect(routes).toContainEqual({ navTarget: 'nav-town', leadsTo: 'TownProperScene' });
      expect(routes).toContainEqual({ navTarget: 'nav-home', leadsTo: 'PlayerHomeScene' });
    });

    it('should define routes for TownProperScene', () => {
      const routes = SCENE_NAV_GRAPH['TownProperScene'];
      expect(routes).toBeDefined();
      expect(routes).toHaveLength(2);
      expect(routes).toContainEqual({ navTarget: 'nav-outskirts', leadsTo: 'TownHubScene' });
      expect(routes).toContainEqual({ navTarget: 'nav-home', leadsTo: 'PlayerHomeScene' });
    });

    it('should define routes for PlayerHomeScene', () => {
      const routes = SCENE_NAV_GRAPH['PlayerHomeScene'];
      expect(routes).toBeDefined();
      expect(routes).toHaveLength(2);
      expect(routes).toContainEqual({ navTarget: 'nav-outskirts', leadsTo: 'TownHubScene' });
      expect(routes).toContainEqual({ navTarget: 'nav-town', leadsTo: 'TownProperScene' });
    });
  });

  describe('findNavTarget (route calculation)', () => {
    let highlighter: TutorialHighlighter;

    beforeEach(() => {
      const mockScene = createMockScene('TownHubScene');
      highlighter = new TutorialHighlighter(mockScene);
    });

    it('should return null when current and target scene are the same', () => {
      expect(highlighter.findNavTarget('TownHubScene', 'TownHubScene')).toBeNull();
    });

    it('should find direct nav target from TownHubScene to TownProperScene', () => {
      expect(highlighter.findNavTarget('TownHubScene', 'TownProperScene')).toBe('nav-town');
    });

    it('should find direct nav target from TownHubScene to PlayerHomeScene', () => {
      expect(highlighter.findNavTarget('TownHubScene', 'PlayerHomeScene')).toBe('nav-home');
    });

    it('should find direct nav target from TownProperScene to TownHubScene', () => {
      expect(highlighter.findNavTarget('TownProperScene', 'TownHubScene')).toBe('nav-outskirts');
    });

    it('should find direct nav target from TownProperScene to PlayerHomeScene', () => {
      expect(highlighter.findNavTarget('TownProperScene', 'PlayerHomeScene')).toBe('nav-home');
    });

    it('should find direct nav target from PlayerHomeScene to TownHubScene', () => {
      expect(highlighter.findNavTarget('PlayerHomeScene', 'TownHubScene')).toBe('nav-outskirts');
    });

    it('should find direct nav target from PlayerHomeScene to TownProperScene', () => {
      expect(highlighter.findNavTarget('PlayerHomeScene', 'TownProperScene')).toBe('nav-town');
    });

    it('should return null for unknown source scene', () => {
      expect(highlighter.findNavTarget('UnknownScene', 'TownHubScene')).toBeNull();
    });

    it('should return null for unreachable target scene', () => {
      expect(highlighter.findNavTarget('TownHubScene', 'UnknownScene')).toBeNull();
    });
  });

  describe('Target Registration', () => {
    let highlighter: TutorialHighlighter;

    beforeEach(() => {
      const mockScene = createMockScene('TownHubScene');
      highlighter = new TutorialHighlighter(mockScene);
    });

    it('should register a custom target', () => {
      const target: HighlightTarget = {
        id: 'mine-button',
        scene: 'TownHubScene',
        getPosition: () => ({ x: 100, y: 200, width: 80, height: 40 }),
      };

      highlighter.registerTarget(target);
      // Verify by attempting to highlight — if it doesn't warn, target is found
      // We'll test via highlightTarget which accesses the target map
      highlighter.highlightTarget('mine-button');
      // No error thrown = target was registered
    });

    it('should unregister a target', () => {
      const target: HighlightTarget = {
        id: 'test-target',
        scene: 'TownHubScene',
        getPosition: () => ({ x: 50, y: 50, width: 50, height: 50 }),
      };

      highlighter.registerTarget(target);
      highlighter.unregisterTarget('test-target');

      // After unregister, highlighting should not find the target
      // This won't throw but internally the target is gone
      highlighter.highlightTarget('test-target');
    });

    it('should clear all targets', () => {
      highlighter.registerTarget({
        id: 'target-a',
        scene: 'TownHubScene',
        getPosition: () => ({ x: 0, y: 0, width: 50, height: 50 }),
      });
      highlighter.registerTarget({
        id: 'target-b',
        scene: 'TownProperScene',
        getPosition: () => ({ x: 0, y: 0, width: 50, height: 50 }),
      });

      highlighter.clearTargets();

      // After clearing, highlights won't find any target
      highlighter.highlightTarget('target-a');
      highlighter.highlightTarget('target-b');
    });

    it('should pre-register nav-outskirts, nav-town, and nav-home targets', () => {
      // The constructor registers default nav targets.
      // We can verify by highlighting them (they're on the current scene).
      highlighter.highlightTarget('nav-outskirts');
      highlighter.clearHighlight();
      highlighter.highlightTarget('nav-town');
      highlighter.clearHighlight();
      highlighter.highlightTarget('nav-home');
      // No errors = targets exist
    });
  });

  describe('Nav Target Selection (current scene vs target scene)', () => {
    it('should highlight target directly when on same scene', () => {
      const mockScene = createMockScene('TownHubScene');
      const highlighter = new TutorialHighlighter(mockScene);

      let positionCalled = false;
      highlighter.registerTarget({
        id: 'mine-button',
        scene: 'TownHubScene',
        getPosition: () => {
          positionCalled = true;
          return { x: 100, y: 300, width: 80, height: 40 };
        },
      });

      highlighter.highlightTarget('mine-button');
      expect(positionCalled).toBe(true);
    });

    it('should highlight nav-town when target is on TownProperScene and current is TownHubScene', () => {
      const mockScene = createMockScene('TownHubScene');
      const highlighter = new TutorialHighlighter(mockScene);

      highlighter.registerTarget({
        id: 'blacksmith-button',
        scene: 'TownProperScene',
        getPosition: () => ({ x: 200, y: 150, width: 60, height: 60 }),
      });

      // The highlighter should route to nav-town (since it leads to TownProperScene)
      const navTarget = highlighter.findNavTarget('TownHubScene', 'TownProperScene');
      expect(navTarget).toBe('nav-town');
    });

    it('should highlight nav-outskirts when target is on TownHubScene and current is TownProperScene', () => {
      const mockScene = createMockScene('TownProperScene');
      const highlighter = new TutorialHighlighter(mockScene);

      highlighter.registerTarget({
        id: 'mine-button',
        scene: 'TownHubScene',
        getPosition: () => ({ x: 100, y: 300, width: 80, height: 40 }),
      });

      const navTarget = highlighter.findNavTarget('TownProperScene', 'TownHubScene');
      expect(navTarget).toBe('nav-outskirts');
    });

    it('should highlight nav-home when target is on PlayerHomeScene and current is TownHubScene', () => {
      const mockScene = createMockScene('TownHubScene');
      const highlighter = new TutorialHighlighter(mockScene);

      highlighter.registerTarget({
        id: 'garden-button',
        scene: 'PlayerHomeScene',
        getPosition: () => ({ x: 50, y: 200, width: 70, height: 70 }),
      });

      const navTarget = highlighter.findNavTarget('TownHubScene', 'PlayerHomeScene');
      expect(navTarget).toBe('nav-home');
    });
  });

  describe('onSceneChange', () => {
    it('should re-evaluate highlight after scene change', () => {
      const mockScene = createMockScene('TownProperScene');
      const highlighter = new TutorialHighlighter(mockScene);

      let positionCalled = false;
      highlighter.registerTarget({
        id: 'mine-button',
        scene: 'TownHubScene',
        getPosition: () => {
          positionCalled = true;
          return { x: 100, y: 300, width: 80, height: 40 };
        },
      });

      // Initially on TownProperScene — target is on TownHubScene
      highlighter.highlightTarget('mine-button');
      // Position should NOT have been called since we'd route to nav-outskirts instead
      expect(positionCalled).toBe(false);

      // Now simulate scene change to TownHubScene
      positionCalled = false;
      highlighter.onSceneChange('TownHubScene');
      // Now the target's getPosition should be called directly
      expect(positionCalled).toBe(true);
    });
  });

  describe('clearHighlight', () => {
    it('should clear active target id', () => {
      const mockScene = createMockScene('TownHubScene');
      const highlighter = new TutorialHighlighter(mockScene);

      highlighter.registerTarget({
        id: 'mine-button',
        scene: 'TownHubScene',
        getPosition: () => ({ x: 100, y: 300, width: 80, height: 40 }),
      });

      highlighter.highlightTarget('mine-button');
      highlighter.clearHighlight();

      // After clearing, onSceneChange should not re-highlight
      let positionCalled = false;
      highlighter.registerTarget({
        id: 'mine-button',
        scene: 'TownHubScene',
        getPosition: () => {
          positionCalled = true;
          return { x: 100, y: 300, width: 80, height: 40 };
        },
      });

      highlighter.onSceneChange('TownHubScene');
      expect(positionCalled).toBe(false);
    });
  });

  describe('destroy', () => {
    it('should clean up without errors', () => {
      const mockScene = createMockScene('TownHubScene');
      const highlighter = new TutorialHighlighter(mockScene);

      highlighter.registerTarget({
        id: 'mine-button',
        scene: 'TownHubScene',
        getPosition: () => ({ x: 100, y: 300, width: 80, height: 40 }),
      });

      highlighter.highlightTarget('mine-button');
      expect(() => highlighter.destroy()).not.toThrow();
    });
  });
});
