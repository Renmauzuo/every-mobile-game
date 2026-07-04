/**
 * Tests for MobileLifecycleManager
 *
 * Requirements covered:
 * - 16.4: Handle mobile platform lifecycle events (pause, resume, background)
 * - 16.5: Save current Save_State within 2 seconds when backgrounded
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MobileLifecycleManager } from './MobileLifecycleManager';

// Mock @capacitor/app so tests run in Node/jsdom
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: vi.fn().mockResolvedValue({ remove: vi.fn() }),
  },
}));

function createMockGame() {
  const listeners: Record<string, Function[]> = {};
  return {
    events: {
      on(event: string, fn: Function, _ctx?: any) {
        if (!listeners[event]) listeners[event] = [];
        listeners[event].push(fn);
      },
      off(event: string, fn: Function, _ctx?: any) {
        if (listeners[event]) {
          listeners[event] = listeners[event].filter((f) => f !== fn);
        }
      },
      emit(event: string, ...args: any[]) {
        (listeners[event] || []).forEach((fn) => fn(...args));
      },
    },
    scene: {
      getScenes(activeOnly: boolean) {
        // Return mock scenes based on request
        if (activeOnly) {
          return [
            { scene: { isActive: () => true, pause: vi.fn(), isPaused: () => false, resume: vi.fn() } },
          ];
        }
        return [
          { scene: { isActive: () => false, isPaused: () => true, pause: vi.fn(), resume: vi.fn() } },
        ];
      },
    },
    __listeners: listeners,
  } as any;
}

function createMockSaveSystem() {
  return {
    save: vi.fn().mockResolvedValue(undefined),
    saveImmediately: vi.fn().mockResolvedValue(undefined),
    load: vi.fn().mockResolvedValue(null),
  } as any;
}

describe('MobileLifecycleManager', () => {
  let game: ReturnType<typeof createMockGame>;
  let saveSystem: ReturnType<typeof createMockSaveSystem>;
  let getSaveData: () => any;
  let getSaveDataMock: ReturnType<typeof vi.fn>;
  let onResume: () => void;
  let onResumeMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    game = createMockGame();
    saveSystem = createMockSaveSystem();
    getSaveDataMock = vi.fn().mockReturnValue({ version: '1.0.0', timestamp: Date.now(), stats: {} });
    getSaveData = getSaveDataMock as () => any;
    onResumeMock = vi.fn();
    onResume = onResumeMock as () => void;
  });

  it('should trigger saveImmediately on game-background event', () => {
    new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    game.events.emit('game-background');

    expect(getSaveData).toHaveBeenCalledTimes(1);
    expect(saveSystem.saveImmediately).toHaveBeenCalledTimes(1);
  });

  it('should invoke onResume callback on game-foreground event after pause', () => {
    new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    // Must pause first
    game.events.emit('game-background');
    game.events.emit('game-foreground');

    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it('should not invoke onResume if not paused', () => {
    new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    // Foreground without prior background — should be no-op
    game.events.emit('game-foreground');

    expect(onResume).not.toHaveBeenCalled();
  });

  it('should deduplicate multiple pause events', () => {
    new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    game.events.emit('game-background');
    game.events.emit('game-background');
    game.events.emit('game-background');

    expect(saveSystem.saveImmediately).toHaveBeenCalledTimes(1);
  });

  it('should not save if getSaveData returns null', () => {
    getSaveDataMock.mockReturnValue(null);

    new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    game.events.emit('game-background');

    expect(saveSystem.saveImmediately).not.toHaveBeenCalled();
  });

  it('should report isPaused correctly', () => {
    const manager = new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    expect(manager.getIsPaused()).toBe(false);

    game.events.emit('game-background');
    expect(manager.getIsPaused()).toBe(true);

    game.events.emit('game-foreground');
    expect(manager.getIsPaused()).toBe(false);
  });

  it('should clean up listeners on destroy', () => {
    const manager = new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    manager.destroy();

    // After destroy, events should not trigger save
    game.events.emit('game-background');
    expect(saveSystem.saveImmediately).not.toHaveBeenCalled();
  });

  it('should pass save data to saveImmediately', () => {
    const mockState = { version: '1.0.0', timestamp: 12345, stats: { luck: 50 } };
    getSaveDataMock.mockReturnValue(mockState);

    new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      onResume,
    });

    game.events.emit('game-background');

    expect(saveSystem.saveImmediately).toHaveBeenCalledWith(mockState);
  });

  it('should work without onResume callback', () => {
    const manager = new MobileLifecycleManager({
      game,
      saveSystem,
      getSaveData,
      // No onResume provided
    });

    game.events.emit('game-background');
    // Should not throw
    game.events.emit('game-foreground');

    expect(manager.getIsPaused()).toBe(false);
  });
});
